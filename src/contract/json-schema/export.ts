import { z } from 'zod';
import { blockSchema } from '../blocks/index.ts';
import { entrySchema, momentsFileSchema, ticketsFileSchema } from '../entries/index.ts';
import { RULES, type RuleDefinition } from '../rules/catalogue.ts';

/** A JSON Schema document, as Zod writes it. */
export type JsonSchema = Record<string, unknown>;

/** A contract check that sits on a schema but that JSON Schema cannot express. */
export interface UnexpressedCheck {
  /** Which exported schema it is in (`entry`, `block`, ...). */
  readonly schema: string;
  /** Where in that schema, as a JSON pointer such as `/oneOf/3`. Empty for the root. */
  readonly at: string;
  readonly rule: string;
}

export interface ContractJsonSchema {
  readonly entry: JsonSchema;
  readonly block: JsonSchema;
  readonly ticketsFile: JsonSchema;
  readonly momentsFile: JsonSchema;
  /**
   * Every check on these schemas that JSON Schema can't express (D-140). Each is also written into the
   * schema as `x-contract-checks` on the node it belongs to, so nothing is silently dropped.
   */
  readonly unexpressedChecks: readonly UnexpressedCheck[];
  /**
   * Rules that need other files or the built output. They're never part of JSON Schema: the pipeline
   * enforces them (D-140).
   */
  readonly pipelineRules: readonly RuleDefinition[];
}

interface CustomCheckDef {
  readonly check?: string;
  readonly params?: { readonly rule?: unknown };
}

/**
 * Convert a Zod schema to JSON Schema using Zod's own conversion (D-140), and fail loudly on anything it
 * can't represent:
 * - Zod throws for types JSON Schema has no form for (dates, transforms, custom types, ...);
 * - this function throws for a refinement that doesn't carry a contract rule ID, because it would be
 *   dropped without a trace.
 * Refinements that do carry a rule ID are listed in the returned `unexpressed` list and on the node.
 */
export function toStrictJsonSchema(
  schema: z.ZodType,
  name = 'schema',
): { schema: JsonSchema; unexpressed: UnexpressedCheck[] } {
  const unexpressed: UnexpressedCheck[] = [];
  const seen = new Set<string>();
  const json = z.toJSONSchema(schema, {
    io: 'input',
    unrepresentable: 'throw',
    override: (context) => {
      const def = context.zodSchema._zod.def as {
        type?: string;
        out?: { _zod: { def: { type?: string } } };
      };
      if (
        def.type === 'transform' ||
        (def.type === 'pipe' && def.out?._zod.def.type === 'transform')
      ) {
        throw new Error(
          `${name}/${context.path.join('/')}: a transform changes the data and can't be represented in JSON Schema.`,
        );
      }
      const checks = (
        context.zodSchema._zod.def as { checks?: readonly { _zod: { def: CustomCheckDef } }[] }
      ).checks;
      if (!checks) return;
      const at = '/' + context.path.join('/');
      const rules: string[] = [];
      for (const check of checks) {
        const def = check._zod.def;
        if (def.check !== 'custom') continue;
        const rule = def.params?.rule;
        if (typeof rule !== 'string') {
          throw new Error(
            `${name}${at}: a refinement without a contract rule ID can't be exported to JSON Schema. ` +
              'Add it with ruleCheck() so it is listed (D-140).',
          );
        }
        rules.push(rule);
        const key = `${at}::${rule}`;
        if (!seen.has(key)) {
          seen.add(key);
          unexpressed.push({ schema: name, at: at === '/' ? '' : at, rule });
        }
      }
      if (rules.length > 0) context.jsonSchema['x-contract-checks'] = rules;
    },
  }) as JsonSchema;
  return { schema: json, unexpressed };
}

/** The structural contract as JSON Schema, for the future dashboard (D-058, D-140). */
export function exportContractJsonSchema(): ContractJsonSchema {
  const entry = toStrictJsonSchema(entrySchema, 'entry');
  const block = toStrictJsonSchema(blockSchema, 'block');
  const ticketsFile = toStrictJsonSchema(ticketsFileSchema, 'ticketsFile');
  const momentsFile = toStrictJsonSchema(momentsFileSchema, 'momentsFile');
  return {
    entry: entry.schema,
    block: block.schema,
    ticketsFile: ticketsFile.schema,
    momentsFile: momentsFile.schema,
    unexpressedChecks: [
      ...entry.unexpressed,
      ...block.unexpressed,
      ...ticketsFile.unexpressed,
      ...momentsFile.unexpressed,
    ],
    pipelineRules: RULES.filter((rule) => rule.stage !== 'schema'),
  };
}
