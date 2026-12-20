/**
 * Module guardrails (D-094, D-146; modules.md §3, §5, §7, §10). Run by `npm run guard:modules`; any
 * violation fails the build. The rules are tested by tests/unit/guardrails/dependency-rules.test.ts, which
 * seeds one violation per rule and checks each one is caught.
 *
 * The dependency directions (modules.md §2, §3):
 *   Contract      imports nothing of ours.
 *   Pipeline      imports Contract only.
 *   Design system imports itself (tokens included) only. Content-agnostic.
 *   App           imports Design system, and from Contract only the published data shape's public
 *                 face (contract/published/index.ts) and its client-safe addresses.ts.
 *   Nothing imports the App. Sections never import each other. No production code imports tests or fixtures.
 *
 * App state (src/app/_state) is entered only through its index.ts: it makes every update to tidy mode and the
 * played record itself, and Behaviours "never touch the record directly" (D-089, modules.md §5, §10).
 *
 * Global stylesheets (tokens and base) are loaded only by tokens/index.ts and base/index.ts, each from its own
 * folder, so a plain stylesheet cannot get around the component-stylesheet rules.
 *
 * Presenters and the registry (D-159, modules.md §5, §6, §10): presenters import the design system, the contract's
 * published face, `_shared/`, `<type>-values.ts` and other presenter folders (through their `index.ts`), never
 * sections, Behaviours, Navigation, App state, data access or the registry; `<type>-values.ts` imports no
 * component; only sections (and route files) import the registry; Behaviours enter Navigation only through
 * `_navigation/index.ts` and never import presenters or sections; and `src/app/` has no import cycles.
 *
 * Component folders (D-155, modules.md §16): every component lives in its own folder, `src/app/_<area>/<name>/`
 * or `src/design-system/<name>/`, with its `.tsx`, an `index.ts` that is its public face, and a
 * `.module.scss` only if it has styles. Other code enters through `index.ts`; a stylesheet is imported only by
 * its own folder.
 */
const fs = process.getBuiltinModule('node:fs');
const nodePath = process.getBuiltinModule('node:path');

/** Test code: test files, test-support helpers, the tests and fixtures folders. Production code is everything else. */
const TEST_CODE = '(\\.test\\.[cm]?[jt]sx?$|/test-support(/|\\.[cm]?[jt]s$)|^tests/|^fixtures/)';

/**
 * The files that start with the "use client" directive, found by reading `src/` when this config loads, so a
 * new client component is covered the moment it exists. (dependency-cruiser can't see directives itself.)
 */
function clientComponentFiles() {
  const found = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = nodePath.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        // Only comments may come before a directive.
        const head = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*(['"])use client\1/;
        if (head.test(text))
          found.push(nodePath.relative(process.cwd(), full).split(nodePath.sep).join('/'));
      }
    }
  };
  walk(nodePath.join(process.cwd(), 'src'));
  return found;
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clientFiles = clientComponentFiles();
// With no client component, match nothing at all.
const CLIENT_COMPONENT =
  clientFiles.length === 0 ? '(?!)' : `^(${clientFiles.map(escapeRegex).join('|')})$`;

/** Packages from node_modules: any of these may be imported by any part. */
const NPM = [
  'npm',
  'npm-dev',
  'npm-optional',
  'npm-peer',
  'npm-bundled',
  'npm-no-pkg',
  'npm-unknown',
];

/** Node's built-in modules ("fs", "node:path", "fs/promises", ...), as a path pattern. */
const NODE_BUILTINS = `^(node:)?(${process
  .getBuiltinModule('node:module')
  .builtinModules.filter((name) => !name.startsWith('_'))
  .map(escapeRegex)
  .join('|')})$`;

/**
 * The shape of a component folder (D-155): `src/app/_<area>/<name>/` or `src/design-system/<name>/`, with the
 * folder name in kebab case. The strict character set matters: the rules below that capture the folder with
 * `$1` can then never meet a regex character (`[id]`, `(group)`) in it.
 */
const COMPONENT_FOLDER = '(?:src/app/_[a-z0-9-]+|src/design-system)/[a-z0-9-]+';
/** Any file directly in a component folder (its `.tsx`, `index.ts`, stylesheet, tests). Captures the folder as $1. */
const FILE_IN_COMPONENT_FOLDER = `^(${COMPONENT_FOLDER})/[^/]+$`;
/** A component's own `.tsx` (not a test: no second dot in the name). */
const COMPONENT_TSX = `^${COMPONENT_FOLDER}/[^/.]+\\.tsx$`;
/** A component's `.tsx` inside a component folder, as the target of an import. */
const COMPONENT_FILE = '^(src/app/_[^/]+/[^/]+|src/design-system/[^/]+)/[^/]+\\.tsx$';
/** A component stylesheet. */
const STYLESHEET = '\\.module\\.(scss|sass|css)$';
/** Any stylesheet of ours that is not a CSS Module: a global stylesheet. */
const GLOBAL_STYLESHEET = '\\.(scss|sass|css)$';

/** The server-only code a browser bundle must never reach: Node's built-in modules and the data loader. */
const SERVER_ONLY_FILES = '^src/app/_data/(load|index)\\.ts$';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'design-system-imports-only-itself',
      comment:
        'The design system is content-agnostic: it imports only its own files (tokens included) and packages (modules.md §3).',
      severity: 'error',
      from: { path: '^src/design-system/', pathNot: TEST_CODE },
      to: { pathNot: '^src/design-system/', dependencyTypesNot: NPM },
    },
    {
      name: 'design-system-tests-import-only-the-design-system',
      comment:
        'A design-system test may also use Node built-ins (to read its own files), but nothing else of ours.',
      severity: 'error',
      from: { path: '^src/design-system/.*(\\.test\\.[cm]?[jt]sx?$|/test-support)' },
      to: { pathNot: '^src/design-system/', dependencyTypesNot: [...NPM, 'core'] },
    },
    {
      name: 'contract-imports-no-app-pipeline-or-design-system',
      comment: 'The Contract depends on nothing of ours (modules.md §3).',
      severity: 'error',
      from: { path: '^src/contract/' },
      to: { path: '^src/(pipeline|app|design-system)/' },
    },
    {
      name: 'pipeline-imports-no-app-or-design-system',
      comment: 'The Pipeline depends on the Contract only (modules.md §3).',
      severity: 'error',
      from: { path: '^src/pipeline/' },
      to: { path: '^src/(app|design-system)/' },
    },
    {
      name: 'app-imports-no-pipeline',
      comment:
        'Nothing in the App depends on the Pipeline: it reads only what the pipeline published (modules.md §3).',
      severity: 'error',
      from: { path: '^src/app/' },
      to: { path: '^src/pipeline/' },
    },
    {
      name: 'app-imports-contract-through-its-public-face',
      comment:
        'The App uses the Contract only through contract/published (its public face) and the client-safe addresses.ts (modules.md §3, T6).',
      severity: 'error',
      from: { path: '^src/app/' },
      to: { path: '^src/contract/', pathNot: '^src/contract/published/(index|addresses)\\.ts$' },
    },
    {
      name: 'sections-do-not-import-each-other',
      comment:
        'Sections never depend on each other. Shared code lives in the shared app area or the design system (modules.md §7).',
      severity: 'error',
      // A section is a folder directly under _sections/, named for the section ("home-view/" -> home). A plain
      // file there ("HomeView.tsx") is still treated as a section, so a misplaced one can't dodge the rule.
      from: { path: '^src/app/_sections/([A-Za-z-]+?)(?:-view|View)?(?:\\.[a-z]+|/)' },
      to: {
        path: '^src/app/_sections/',
        pathNot: '^src/app/_sections/$1(?:-view|View)?(?:\\.[a-z]+|/)',
      },
    },
    {
      name: 'stylesheets-imported-only-from-their-own-folder',
      comment:
        "A .module.scss belongs to one component and is imported only by the .tsx in that component's own folder (D-155, modules.md §16). Shared styling goes through tokens, Sass helpers or composition.",
      severity: 'error',
      // The importing component's folder is captured as $1; the stylesheet must sit directly in it.
      from: { path: `^(${COMPONENT_FOLDER})/[^/.]+\\.tsx$` },
      to: { path: STYLESHEET, pathNot: `^$1/[^/]+${STYLESHEET}` },
    },
    {
      name: 'stylesheets-imported-only-by-a-component',
      comment:
        "Only a component's own .tsx imports a stylesheet: not a route file, a plain module, the folder's index.ts or a test (D-155).",
      severity: 'error',
      from: { pathNot: COMPONENT_TSX },
      to: { path: STYLESHEET },
    },
    {
      name: 'global-stylesheets-only-from-the-global-indexes',
      comment:
        "A global (non-module) stylesheet reaches every page, so only the two global entry points load one: tokens/index.ts and base/index.ts. Without this, a plain .scss could carry another component's styles around the D-155 stylesheet rules.",
      severity: 'error',
      from: { pathNot: '^src/design-system/(tokens|base)/index\\.ts$' },
      to: { path: GLOBAL_STYLESHEET, pathNot: STYLESHEET, dependencyTypesNot: NPM },
    },
    {
      name: 'global-stylesheets-only-from-their-own-folder',
      comment:
        "tokens/index.ts loads only the stylesheet in tokens/, and base/index.ts only the one in base/ (a tokens or base index never pulls in another folder's styles).",
      severity: 'error',
      from: { path: '^(src/design-system/(?:tokens|base))/index\\.ts$' },
      to: { path: GLOBAL_STYLESHEET, pathNot: '^$1/[^/]+$', dependencyTypesNot: NPM },
    },
    {
      name: 'component-folders-are-entered-through-index',
      comment:
        "From outside every component folder (a route file, a plain module, a test elsewhere), import a component folder's index.ts, never the .tsx inside it (D-155, modules.md §16).",
      severity: 'error',
      from: { pathNot: FILE_IN_COMPONENT_FOLDER },
      to: { path: COMPONENT_FILE },
    },
    {
      name: 'component-folders-are-not-entered-from-another-folder',
      comment:
        "A component never imports another component folder's .tsx: use that folder's index.ts. A file in the same folder (index.ts, a test of the component) may import its own .tsx (D-155).",
      severity: 'error',
      // The importer's folder is captured as $1; a component's .tsx may be imported only from a file in it.
      from: { path: FILE_IN_COMPONENT_FOLDER },
      to: { path: COMPONENT_FILE, pathNot: '^$1/[^/]+$' },
    },
    {
      name: 'app-state-is-entered-only-through-its-public-face',
      comment:
        'App state (src/app/_state) makes every update to tidy mode and the played record itself (D-089, modules.md §5), so the rest of the App uses only what _state/index.ts exposes, never the store, the storage keys or the hooks behind it. Its own files and tests may reach inside.',
      severity: 'error',
      from: { pathNot: ['^src/app/_state/', TEST_CODE] },
      to: { path: '^src/app/_state/', pathNot: '^src/app/_state/index\\.ts$' },
    },
    {
      name: 'only-sections-and-routes-import-sections',
      comment:
        'Sections are reached only by route files (modules.md §7). No other app area may import _sections, not even to re-export a section.',
      severity: 'error',
      from: { path: '^src/app/_(?!sections/)[^/]+/' },
      to: { path: '^src/app/_sections/' },
    },
    {
      name: 'presenters-import-only-what-they-present-with',
      comment:
        "Presenters turn contract data into design-system values (D-159, modules.md §5, §6). They may import the design system, the contract's published face, _shared/, <type>-values.ts and other presenter folders, and never sections, Behaviours, Navigation, App state, data access or the registry: they hold no state and load nothing.",
      severity: 'error',
      from: { path: '^src/app/_presenters/' },
      to: { path: '^src/app/_(sections|behaviours|navigation|state|data|registry)/' },
    },
    {
      name: 'presenters-enter-other-presenters-through-index',
      comment:
        "A presenter uses another presenter folder only through that folder's index.ts (D-155, D-159). A <type>-values.ts module sits beside the folders, so it is not a folder and is not affected.",
      severity: 'error',
      // The importing presenter's folder is captured as $1; its own files may of course import each other.
      from: { path: '^src/app/_presenters/([^/]+)/' },
      to: {
        path: '^src/app/_presenters/[^/]+/',
        pathNot: ['^src/app/_presenters/$1/', '^src/app/_presenters/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'values-modules-import-no-component',
      comment:
        'A <type>-values.ts module holds the mapping several presenters of one type share (D-091, D-159). It is plain code: it imports no .tsx file and nothing from a component folder (design system, _shared/ folders, presenter folders).',
      severity: 'error',
      from: { path: '^src/app/_presenters/[^/]+-values\\.ts$' },
      to: { path: `(\\.tsx$|^${COMPONENT_FOLDER}/)` },
    },
    {
      name: 'only-sections-and-routes-import-the-registry',
      comment:
        'The registry maps (context, entry type) to a presenter and is used by sections (D-159, modules.md §5). No other app area imports it; route files, like sections, are not restricted (see only-sections-and-routes-import-sections).',
      severity: 'error',
      from: { path: '^src/app/_(?!sections/|registry/)[^/]+/' },
      to: { path: '^src/app/_registry/' },
    },
    {
      name: 'behaviours-enter-navigation-through-its-public-face',
      comment:
        "Behaviours react to Navigation's page and entry changes through _navigation/index.ts only (modules.md §5, §9). Tests may reach inside to inject fakes.",
      severity: 'error',
      from: { path: '^src/app/_behaviours/', pathNot: TEST_CODE },
      to: { path: '^src/app/_navigation/', pathNot: '^src/app/_navigation/index\\.ts$' },
    },
    {
      name: 'behaviours-import-no-presenters-or-sections',
      comment:
        'Behaviours decide when animations and expansions happen, and know nothing about what is shown: they never import presenters or sections (D-159, modules.md §5).',
      severity: 'error',
      from: { path: '^src/app/_behaviours/' },
      to: { path: '^src/app/_(presenters|sections)/' },
    },
    {
      name: 'no-circular-imports-in-the-app',
      comment:
        'No import cycles in src/app/ (D-159). A cycle makes a module depend on itself, so none of the one-way rules above could hold.',
      severity: 'error',
      from: { path: '^src/app/' },
      to: { circular: true },
    },
    {
      name: 'new-top-level-modules-do-not-import-the-app',
      comment:
        'Nothing imports the App (modules.md §3). The three named modules have their own rules above; this one covers any module added under src/ later.',
      severity: 'error',
      from: { path: '^src/(?!(contract|pipeline|design-system|app)(/|$))' },
      to: { path: '^src/app/' },
    },
    {
      name: 'app-enters-the-design-system-through-an-index',
      comment:
        "The App uses a design-system component only through its folder's index.ts (D-155), never its other files.",
      severity: 'error',
      from: { path: '^src/app/' },
      to: { path: '^src/design-system/', pathNot: '^src/design-system/[^/]+/index\\.ts$' },
    },
    {
      name: 'client-components-stay-out-of-server-code',
      comment:
        'A component marked "use client" is bundled for the browser. It must not import, directly or through other files, Node built-ins (fs and the rest) or the data loader.',
      severity: 'error',
      from: { path: CLIENT_COMPONENT },
      to: { path: SERVER_ONLY_FILES, reachable: true },
    },
    {
      name: 'client-components-import-no-node-builtins',
      comment:
        'A component marked "use client" must not import Node built-ins such as fs or path, directly or through other files.',
      severity: 'error',
      from: { path: CLIENT_COMPONENT },
      to: { path: NODE_BUILTINS, reachable: true },
    },
    {
      name: 'production-code-imports-no-tests-or-fixtures',
      comment:
        'Tests, test helpers and fixtures never ship: no production code imports them (D-094, content inventory: temp content never ships).',
      severity: 'error',
      from: { path: '^src/', pathNot: TEST_CODE },
      to: { path: TEST_CODE },
    },
    {
      name: 'no-unresolved-imports',
      comment:
        'An import that cannot be resolved would slip past every rule above, so it is an error by itself.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types'],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
