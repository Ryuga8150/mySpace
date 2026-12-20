import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Seeded-violation tests for the dependency check (T7, D-094, modules.md §10).
 *
 * One throwaway project is written to a temporary folder. It holds, for every rule, files that break it and
 * files that stay within it. The real `.dependency-cruiser.cjs` is run over it, and the test asserts that
 * every rule catches exactly its seeded violations (and nothing else), so a rule that stops working, or one
 * that starts flagging legitimate imports, fails here.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const depcruise = path.join(repoRoot, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs');
const config = path.join(repoRoot, '.dependency-cruiser.cjs');

/** A file in the throwaway project: its path and its text. */
const files: Record<string, string> = {
  'tsconfig.json': JSON.stringify({
    compilerOptions: {
      module: 'esnext',
      moduleResolution: 'bundler',
      allowImportingTsExtensions: true,
      jsx: 'react-jsx',
      noEmit: true,
      paths: { '@/*': ['./src/*'] },
    },
    include: ['src'],
  }),

  // --- Things every part may use, and that are fine --------------------------------------------------
  'fixtures/media/urls.ts': 'export const URL = "https://example.com/a.jpg";\n',
  'tests/helpers/support.ts': 'export const helper = 1;\n',

  // --- Contract -------------------------------------------------------------------------------------
  'src/contract/shared/base.ts': 'export const base = 1;\n',
  'src/contract/media/photo.ts':
    "import { base } from '../shared/base.ts';\nexport const photo = base;\n",
  'src/contract/published/index.ts': "export { base } from '../shared/base.ts';\n",
  'src/contract/published/addresses.ts': 'export const ADDRESSES = ["/"];\n',
  'src/contract/index.ts': "export * from './shared/base.ts';\n",
  'src/contract/ok.test.ts':
    "import { base } from './shared/base.ts';\nimport { URL } from '../../fixtures/media/urls.ts';\nexport const ok = [base, URL];\n",
  'src/contract/test-support/make.ts':
    "import { URL } from '../../../fixtures/media/urls.ts';\nexport const make = URL;\n",
  // VIOLATIONS
  'src/contract/bad-imports-pipeline.ts':
    "import { x } from '../pipeline/x.ts';\nexport const y = x;\n",
  'src/contract/bad-imports-app.ts':
    "import { x } from '@/app/shared/x.ts';\nexport const y = x;\n",
  'src/contract/bad-imports-design-system.ts':
    "import { Tile } from '../design-system/tile/index.ts';\nexport const y = Tile;\n",

  // --- Pipeline -------------------------------------------------------------------------------------
  'src/pipeline/x.ts':
    "import { base } from '../contract/shared/base.ts';\nexport const x = base;\n",
  'src/pipeline/ok-uses-contract-and-fs.ts':
    "import { readFileSync } from 'node:fs';\nimport { photo } from '@/contract/media/photo.ts';\nexport const r = [readFileSync, photo];\n",
  'src/pipeline/ok.test.ts':
    "import { URL } from '../../fixtures/media/urls.ts';\nexport const t = URL;\n",
  'src/pipeline/test-support.ts':
    "import { URL } from '../../fixtures/media/urls.ts';\nexport const support = URL;\n",
  // VIOLATIONS
  'src/pipeline/bad-imports-app.ts':
    "import { x } from '../app/shared/x.ts';\nexport const y = x;\n",
  'src/pipeline/bad-imports-design-system.ts':
    "import { Tile } from '@/design-system/tile/index.ts';\nexport const y = Tile;\n",
  'src/pipeline/bad-imports-test-file.ts':
    "import { t } from './ok.test.ts';\nexport const y = t;\n",
  'src/pipeline/bad-imports-test-support.ts':
    "import { support } from './test-support.ts';\nexport const y = support;\n",

  // --- Design system --------------------------------------------------------------------------------
  'src/design-system/tokens/colors.ts': 'export const ink = "#000";\n',
  'src/design-system/tile/Tile.tsx':
    "import { ink } from '../tokens/colors.ts';\nexport const Tile = ink;\n",
  'src/design-system/tile/index.ts': "export { Tile } from './Tile.tsx';\n",
  // A test inside the component's own folder may import the .tsx directly.
  'src/design-system/tile/Tile.test.tsx':
    "import { readFileSync } from 'node:fs';\nimport { Tile } from './Tile.tsx';\nexport const t = [readFileSync, Tile];\n",
  // VIOLATIONS
  'src/design-system/bad-imports-contract-by-alias.ts':
    "import { base } from '@/contract/shared/base.ts';\nexport const y = base;\n",
  'src/design-system/bad-imports-pipeline-relative.ts':
    "import { x } from '../pipeline/x.ts';\nexport const y = x;\n",
  'src/design-system/bad-imports-app.ts':
    "import { x } from '../app/shared/x.ts';\nexport const y = x;\n",
  'src/design-system/bad-imports-node.ts':
    "import { readFileSync } from 'node:fs';\nexport const y = readFileSync;\n",
  'src/design-system/bad-imports-fixtures.ts':
    "import { URL } from '../../fixtures/media/urls.ts';\nexport const y = URL;\n",
  'src/design-system/tile/Bad.test.tsx':
    "import { base } from '../../contract/shared/base.ts';\nexport const y = base;\n",
  'src/design-system/bad-imports-component-file.ts':
    "import { Tile } from './tile/Tile.tsx';\nexport const y = Tile;\n",
  'src/design-system/badge/Badge.tsx':
    "import { Tile } from '../tile/Tile.tsx';\nexport const Badge = Tile;\n",

  // --- App ------------------------------------------------------------------------------------------
  'src/app/shared/x.ts': 'export const x = 1;\n',
  'src/app/ok-uses-the-public-face.ts':
    "import { base } from '@/contract/published/index.ts';\nimport { ADDRESSES } from '../contract/published/addresses.ts';\nimport { Tile } from '@/design-system/tile/index.ts';\nexport const y = [base, ADDRESSES, Tile];\n",
  // VIOLATIONS
  'src/app/bad-imports-pipeline.ts': "import { x } from '@/pipeline/x.ts';\nexport const y = x;\n",
  'src/app/bad-imports-contract-internals.ts':
    "import { photo } from '../contract/media/photo.ts';\nexport const y = photo;\n",
  'src/app/bad-imports-contract-index.ts':
    "import { base } from '@/contract/index.ts';\nexport const y = base;\n",
  'src/app/bad-imports-contract-published-internals.ts':
    "import { base } from '../contract/shared/base.ts';\nexport const y = base;\n",
  'src/app/bad-imports-fixtures.ts':
    "import { URL } from '../../fixtures/media/urls.ts';\nexport const y = URL;\n",
  'src/app/bad-imports-tests-folder.ts':
    "import { helper } from '../../tests/helpers/support.ts';\nexport const y = helper;\n",
  'src/app/bad-imports-design-system-internals.ts':
    "import { ink } from '@/design-system/tokens/colors.ts';\nexport const y = ink;\n",
  'src/app/bad-unresolved.ts':
    "import { nothing } from './does-not-exist.ts';\nexport const y = nothing;\n",

  // --- Sections -------------------------------------------------------------------------------------
  'src/app/_shared/helper.ts': 'export const helper = 1;\n',
  'src/app/_sections/alpha-view/AlphaView.tsx':
    "import { helper } from '../../_shared/helper.ts';\nexport const Alpha = helper;\n",
  'src/app/_sections/alpha-view/index.ts': "export { Alpha } from './AlphaView.tsx';\n",
  'src/app/_sections/gamma/index.ts':
    "import { local } from './local.ts';\nimport { helper } from '../../_shared/helper.ts';\nexport const Gamma = [local, helper];\n",
  'src/app/_sections/gamma/local.ts': 'export const local = 1;\n',
  // VIOLATIONS
  'src/app/_sections/beta-view/BetaView.tsx':
    "import { Alpha } from '../alpha-view/index.ts';\nexport const Beta = Alpha;\n",
  'src/app/_sections/beta-view/index.ts': "export { Beta } from './BetaView.tsx';\n",
  // A misplaced plain file is still a section, so it can't dodge the rule.
  'src/app/_sections/EpsilonView.tsx':
    "import { Alpha } from './alpha-view/index.ts';\nexport const Epsilon = Alpha;\n",
  'src/app/_sections/delta/index.ts':
    "import { Gamma } from '../gamma/index.ts';\nexport const Delta = Gamma;\n",

  // --- Component folders and stylesheets (D-155) -----------------------------------------------------
  'src/app/_frame/box/Box.tsx':
    "import styles from './box.module.scss';\nexport const Box = styles;\n",
  'src/app/_frame/box/box.module.scss': '.box {\n  margin: 0;\n}\n',
  'src/app/_frame/box/index.ts': "export { Box } from './Box.tsx';\n",
  'src/app/_frame/box/Box.test.tsx': "import { Box } from './Box.tsx';\nexport const t = Box;\n",
  // A route file in a folder whose name has regex characters.
  'src/app/projects/[id]/ok-route.ts': 'export const route = 1;\n',
  'src/app/ok-enters-through-index.ts':
    "import { Box } from './_frame/box/index.ts';\nexport const y = Box;\n",
  // VIOLATIONS
  'src/app/_frame/other/Other.tsx':
    "import styles from '../box/box.module.scss';\nimport { Box } from '../box/Box.tsx';\nexport const Other = [styles, Box];\n",
  'src/app/_frame/box/box-styles.ts':
    "import styles from './box.module.scss';\nexport const s = styles;\n",
  'src/app/bad-imports-component-file.ts':
    "import { Box } from './_frame/box/Box.tsx';\nexport const y = Box;\n",
  'src/app/_frame/box/Box.styles.test.tsx':
    "import styles from './box.module.scss';\nexport const t = styles;\n",
  'src/app/projects/[id]/page.tsx':
    "import styles from '../../_frame/box/box.module.scss';\nexport const Page = styles;\n",
  'tests/outside.test.tsx':
    "import { Box } from '@/app/_frame/box/Box.tsx';\nexport const t = Box;\n",
  // Sections are reached only by route files.
  'src/app/_shared/leak.ts': "export { Alpha } from '../_sections/alpha-view/index.ts';\n",

  // --- Global stylesheets (tokens and base only) -----------------------------------------------------
  // The two legitimate entry points: each loads the stylesheet in its own folder.
  'src/design-system/tokens/tokens.scss': ':root {\n  --ink: #000;\n}\n',
  'src/design-system/base/base.scss': 'body {\n  margin: 0;\n}\n',
  'src/design-system/base/index.ts': "import '../tokens/index.ts';\nimport './base.scss';\n",
  // VIOLATIONS
  // A tokens index that also pulls in the base folder's stylesheet.
  'src/design-system/tokens/index.ts': "import './tokens.scss';\nimport '../base/base.scss';\n",
  // A component's index.ts loading a plain stylesheet.
  'src/app/_frame/plain/plain.scss': '.plain {\n  margin: 0;\n}\n',
  'src/app/_frame/plain/index.ts': "import './plain.scss';\nexport const plain = 1;\n",
  // A design-system component loading the global base stylesheet.
  'src/design-system/ruler/Ruler.tsx': "import '../base/base.scss';\nexport const Ruler = 1;\n",
  'src/design-system/ruler/index.ts': "export { Ruler } from './Ruler.tsx';\n",
  // A route file loading a plain .css.
  'src/app/global.css': 'body {\n  color: red;\n}\n',
  'src/app/projects/[id]/layout.tsx':
    "import '../../global.css';\nexport default function L() {\n  return null;\n}\n",

  // --- App state: entered only through its public face (modules.md §5, §10) ------------------------
  'src/app/_state/store.ts': 'export const store = { tidy: false };\n',
  'src/app/_state/hooks.ts':
    "import { store } from './store.ts';\nexport const useTidy = () => store.tidy;\n",
  'src/app/_state/index.ts':
    "import { store } from './store.ts';\nexport { useTidy } from './hooks.ts';\nexport const isTidy = () => store.tidy;\n",
  // A test of the module itself, and of a behaviour, may reach inside to inject a fake storage.
  'src/app/_state/store.test.ts': "import { store } from './store.ts';\nexport const t = store;\n",
  'tests/unit/app/state-internals.test.ts':
    "import { store } from '@/app/_state/store.ts';\nexport const t = store;\n",
  'src/app/_behaviours/ok-asks-app-state.ts':
    "import { useTidy, isTidy } from '../_state/index.ts';\nexport const y = [useTidy, isTidy];\n",
  // VIOLATIONS: a behaviour reaching past the face into the store, and into the hooks.
  'src/app/_behaviours/bad-touches-the-record.ts':
    "import { store } from '../_state/store.ts';\nexport const y = store;\n",
  'src/app/_behaviours/bad-uses-the-hooks-file.ts':
    "import { useTidy } from '@/app/_state/hooks.ts';\nexport const y = useTidy;\n",
  // A component folder is no way round it either.
  'src/app/_frame/toggle/Toggle.tsx':
    "import { store } from '../../_state/store.ts';\nexport const Toggle = store;\n",
  'src/app/_frame/toggle/index.ts': "export { Toggle } from './Toggle.tsx';\n",

  // --- Presenters, the registry, Behaviours and cycles (D-159, modules.md §10) ---------------------
  // None of these folders exists in src/ yet: the seeded project proves the rules before M3 builds them.
  'src/app/_navigation/index.ts': 'export const navigate = 1;\n',
  'src/app/_navigation/focus.ts': 'export const focus = 1;\n',
  'src/app/_navigation/page-navigation/PageNavigation.tsx': 'export const PageNavigation = 1;\n',
  'src/app/_navigation/page-navigation/index.ts':
    "export { PageNavigation } from './PageNavigation.tsx';\n",
  'src/app/_presenters/shared-presenter/SharedPresenter.tsx':
    "import { helper } from '../../_shared/helper.ts';\nexport const SharedPresenter = helper;\n",
  'src/app/_presenters/shared-presenter/internals.ts': 'export const internals = 1;\n',
  'src/app/_presenters/shared-presenter/index.ts':
    "export { SharedPresenter } from './SharedPresenter.tsx';\n",
  'src/app/_presenters/card-values.ts':
    "import { base } from '@/contract/published/index.ts';\nimport { helper } from '../_shared/helper.ts';\nimport { other } from './other-values.ts';\nexport const cardValues = [base, helper, other];\n",
  'src/app/_presenters/other-values.ts': 'export const other = 1;\n',
  // A presenter may use the design system, the contract's published face, _shared/, a values module and
  // another presenter folder's index.ts; its own folder's files may import each other.
  'src/app/_presenters/card-presenter/CardPresenter.tsx':
    "import { Tile } from '@/design-system/tile/index.ts';\nimport { base } from '@/contract/published/index.ts';\nimport { helper } from '../../_shared/helper.ts';\nimport { cardValues } from '../card-values.ts';\nimport { SharedPresenter } from '../shared-presenter/index.ts';\nimport { own } from './own.ts';\nexport const CardPresenter = [Tile, base, helper, cardValues, SharedPresenter, own];\n",
  'src/app/_presenters/card-presenter/own.ts': 'export const own = 1;\n',
  'src/app/_presenters/card-presenter/index.ts':
    "export { CardPresenter } from './CardPresenter.tsx';\n",
  // The registry maps to presenters; sections and route files use the registry.
  'src/app/_registry/registry.ts':
    "import { CardPresenter } from '../_presenters/card-presenter/index.ts';\nexport const registry = { card: CardPresenter };\n",
  'src/app/_sections/alpha-view/UsesRegistry.tsx':
    "import { registry } from '../../_registry/registry.ts';\nimport { CardPresenter } from '../../_presenters/card-presenter/index.ts';\nexport const UsesRegistry = [registry, CardPresenter];\n",
  'src/app/projects/[id]/ok-route-uses-registry.ts':
    "import { registry } from '../../_registry/registry.ts';\nexport const route = registry;\n",
  // Behaviours may use Navigation's and App state's public faces; a test may reach inside Navigation.
  'src/app/_behaviours/ok-asks-navigation.ts':
    "import { navigate } from '../_navigation/index.ts';\nimport { useTidy } from '../_state/index.ts';\nexport const y = [navigate, useTidy];\n",
  'src/app/_behaviours/ok-asks-navigation.test.ts':
    "import { focus } from '../_navigation/focus.ts';\nexport const t = focus;\n",
  // VIOLATIONS: presenters reaching for what they must never import.
  'src/app/_presenters/bad-imports-sections.ts':
    "import { Alpha } from '../_sections/alpha-view/index.ts';\nexport const y = Alpha;\n",
  'src/app/_presenters/bad-imports-behaviours.ts':
    "import { y as behaviour } from '../_behaviours/ok-asks-navigation.ts';\nexport const y = behaviour;\n",
  'src/app/_presenters/bad-imports-navigation.ts':
    "import { navigate } from '../_navigation/index.ts';\nexport const y = navigate;\n",
  'src/app/_presenters/bad-imports-app-state.ts':
    "import { useTidy } from '../_state/index.ts';\nexport const y = useTidy;\n",
  'src/app/_presenters/bad-imports-data-access.ts':
    "import { ROUTES } from '../_data/prefetch.ts';\nexport const y = ROUTES;\n",
  'src/app/_presenters/bad-imports-registry.ts':
    "import { registry } from '../_registry/registry.ts';\nexport const y = registry;\n",
  // ...also from inside a presenter folder.
  'src/app/_presenters/greedy-presenter/GreedyPresenter.tsx':
    "import { navigate } from '../../_navigation/index.ts';\nexport const GreedyPresenter = navigate;\n",
  'src/app/_presenters/greedy-presenter/index.ts':
    "export { GreedyPresenter } from './GreedyPresenter.tsx';\n",
  // VIOLATIONS: reaching into another presenter folder past its index.ts.
  'src/app/_presenters/nosy-presenter/NosyPresenter.tsx':
    "import { internals } from '../shared-presenter/internals.ts';\nexport const NosyPresenter = internals;\n",
  'src/app/_presenters/nosy-presenter/index.ts':
    "export { NosyPresenter } from './NosyPresenter.tsx';\n",
  // VIOLATIONS: a values module that imports a component.
  'src/app/_presenters/bad-via-index-values.ts':
    "import { CardPresenter } from './card-presenter/index.ts';\nexport const y = CardPresenter;\n",
  'src/app/_presenters/bad-design-system-values.ts':
    "import { Tile } from '@/design-system/tile/index.ts';\nexport const y = Tile;\n",
  'src/app/_presenters/bad-component-file-values.ts':
    "import { CardPresenter } from './card-presenter/CardPresenter.tsx';\nexport const y = CardPresenter;\n",
  'src/app/_presenters/bad-shared-folder-values.ts':
    "import { Item } from '../_shared/item/index.ts';\nexport const y = Item;\n",
  'src/app/_shared/item/Item.tsx': 'export const Item = 1;\n',
  'src/app/_shared/item/index.ts': "export { Item } from './Item.tsx';\n",
  // VIOLATIONS: the registry is for sections only.
  'src/app/_shared/bad-imports-registry.ts':
    "import { registry } from '../_registry/registry.ts';\nexport const y = registry;\n",
  'src/app/_behaviours/bad-imports-registry.ts':
    "import { registry } from '../_registry/registry.ts';\nexport const y = registry;\n",
  'src/app/_frame/box/uses-registry.ts':
    "import { registry } from '../../_registry/registry.ts';\nexport const y = registry;\n",
  // VIOLATIONS: Behaviours reaching past Navigation's face, or into presenters and sections.
  'src/app/_behaviours/bad-imports-navigation-internals.ts':
    "import { focus } from '../_navigation/focus.ts';\nexport const y = focus;\n",
  'src/app/_behaviours/bad-imports-navigation-component.ts':
    "import { PageNavigation } from '@/app/_navigation/page-navigation/index.ts';\nexport const y = PageNavigation;\n",
  'src/app/_behaviours/bad-imports-presenter.ts':
    "import { CardPresenter } from '../_presenters/card-presenter/index.ts';\nexport const y = CardPresenter;\n",
  'src/app/_behaviours/bad-imports-section.ts':
    "import { Alpha } from '../_sections/alpha-view/index.ts';\nexport const y = Alpha;\n",
  // VIOLATIONS: import cycles in the app, direct and through a third file.
  'src/app/_shared/cycle-a.ts': "import { b } from './cycle-b.ts';\nexport const a = () => b;\n",
  'src/app/_shared/cycle-b.ts': "import { a } from './cycle-a.ts';\nexport const b = () => a;\n",
  'src/app/_shared/ring-one.ts':
    "import { two } from './ring-two.ts';\nexport const one = () => two;\n",
  'src/app/_shared/ring-two.ts':
    "import { three } from './ring-three.ts';\nexport const two = () => three;\n",
  'src/app/_shared/ring-three.ts':
    "import { one } from './ring-one.ts';\nexport const three = () => one;\n",

  // --- Top-level modules added later --------------------------------------------------------------
  'src/extras/ok.ts':
    "import { base } from '../contract/shared/base.ts';\nexport const ok = base;\n",
  // VIOLATIONS
  'src/extras/bad-imports-app.ts': "import { x } from '../app/shared/x.ts';\nexport const y = x;\n",
  'src/bad-imports-app-from-the-root.ts':
    "import { x } from './app/shared/x.ts';\nexport const y = x;\n",

  // --- Client components ----------------------------------------------------------------------------
  'src/app/_data/load.ts':
    "import { readFileSync } from 'node:fs';\nexport const load = readFileSync;\n",
  'src/app/_data/index.ts': "export { load } from './load.ts';\n",
  'src/app/_data/prefetch.ts': 'export const ROUTES = ["/a"];\n',
  'src/app/_data/server-helper.ts':
    "import { join } from 'node:path';\nexport const serverHelper = join;\n",
  'src/app/_data/OkClient.tsx':
    "'use client';\nimport { ROUTES } from './prefetch.ts';\nexport const Ok = ROUTES;\n",
  // A server component may import all of it.
  'src/app/_data/OkServer.tsx':
    "import { load } from './index.ts';\nimport { serverHelper } from './server-helper.ts';\nexport const S = [load, serverHelper];\n",
  // Client components inside their own folders are covered the same way.
  'src/app/_data/ok-client/OkClient.tsx':
    "'use client';\nimport { ROUTES } from '../prefetch.ts';\nexport const Ok = ROUTES;\n",
  'src/app/_data/ok-client/index.ts': "export { Ok } from './OkClient.tsx';\n",
  // VIOLATIONS
  'src/app/_data/bad-client/BadClient.tsx':
    "'use client';\nimport { load } from '../load.ts';\nexport const Bad = load;\n",
  'src/app/_data/BadClientFs.tsx':
    "'use client';\nimport { readFileSync } from 'node:fs';\nexport const Bad = readFileSync;\n",
  'src/app/_data/BadClientFsPromises.tsx':
    '// A comment may come before the directive.\n"use client";\nimport { readFile } from \'fs/promises\';\nexport const Bad = readFile;\n',
  'src/app/_data/BadClientLoader.tsx':
    "'use client';\nimport { load } from './load.ts';\nexport const Bad = load;\n",
  'src/app/_data/BadClientLoaderViaIndex.tsx':
    "'use client';\nimport { load } from './index.ts';\nexport const Bad = load;\n",
  'src/app/_data/BadClientLoaderTransitive.tsx':
    "'use client';\nimport { wrapped } from './wrapper.ts';\nexport const Bad = wrapped;\n",
  'src/app/_data/wrapper.ts': "import { load } from './load.ts';\nexport const wrapped = load;\n",
  'src/app/_data/BadClientNodeTransitive.tsx':
    "'use client';\nimport { serverHelper } from './server-helper.ts';\nexport const Bad = serverHelper;\n",
};

/** [rule, file that breaks it]: the complete list of violations the project above must produce. */
const EXPECTED: ReadonlyArray<readonly [rule: string, from: string]> = [
  ['contract-imports-no-app-pipeline-or-design-system', 'src/contract/bad-imports-pipeline.ts'],
  ['contract-imports-no-app-pipeline-or-design-system', 'src/contract/bad-imports-app.ts'],
  [
    'contract-imports-no-app-pipeline-or-design-system',
    'src/contract/bad-imports-design-system.ts',
  ],
  ['pipeline-imports-no-app-or-design-system', 'src/pipeline/bad-imports-app.ts'],
  ['pipeline-imports-no-app-or-design-system', 'src/pipeline/bad-imports-design-system.ts'],
  ['production-code-imports-no-tests-or-fixtures', 'src/pipeline/bad-imports-test-file.ts'],
  ['production-code-imports-no-tests-or-fixtures', 'src/pipeline/bad-imports-test-support.ts'],
  ['design-system-imports-only-itself', 'src/design-system/bad-imports-contract-by-alias.ts'],
  ['design-system-imports-only-itself', 'src/design-system/bad-imports-pipeline-relative.ts'],
  ['design-system-imports-only-itself', 'src/design-system/bad-imports-app.ts'],
  ['design-system-imports-only-itself', 'src/design-system/bad-imports-node.ts'],
  ['design-system-imports-only-itself', 'src/design-system/bad-imports-fixtures.ts'],
  ['production-code-imports-no-tests-or-fixtures', 'src/design-system/bad-imports-fixtures.ts'],
  ['design-system-tests-import-only-the-design-system', 'src/design-system/tile/Bad.test.tsx'],
  ['app-imports-no-pipeline', 'src/app/bad-imports-pipeline.ts'],
  ['app-imports-contract-through-its-public-face', 'src/app/bad-imports-contract-internals.ts'],
  ['app-imports-contract-through-its-public-face', 'src/app/bad-imports-contract-index.ts'],
  [
    'app-imports-contract-through-its-public-face',
    'src/app/bad-imports-contract-published-internals.ts',
  ],
  ['production-code-imports-no-tests-or-fixtures', 'src/app/bad-imports-fixtures.ts'],
  ['production-code-imports-no-tests-or-fixtures', 'src/app/bad-imports-tests-folder.ts'],
  ['no-unresolved-imports', 'src/app/bad-unresolved.ts'],
  ['sections-do-not-import-each-other', 'src/app/_sections/beta-view/BetaView.tsx'],
  ['sections-do-not-import-each-other', 'src/app/_sections/EpsilonView.tsx'],
  ['sections-do-not-import-each-other', 'src/app/_sections/delta/index.ts'],
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientFs.tsx'],
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientFsPromises.tsx'],
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientNodeTransitive.tsx'],
  // The loader reads files, so a client component that reaches it also reaches Node's fs.
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientLoader.tsx'],
  ['client-components-import-no-node-builtins', 'src/app/_data/bad-client/BadClient.tsx'],
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientLoaderViaIndex.tsx'],
  ['client-components-import-no-node-builtins', 'src/app/_data/BadClientLoaderTransitive.tsx'],
  ['client-components-stay-out-of-server-code', 'src/app/_data/BadClientLoader.tsx'],
  ['client-components-stay-out-of-server-code', 'src/app/_data/bad-client/BadClient.tsx'],
  ['client-components-stay-out-of-server-code', 'src/app/_data/BadClientLoaderViaIndex.tsx'],
  ['client-components-stay-out-of-server-code', 'src/app/_data/BadClientLoaderTransitive.tsx'],
  ['stylesheets-imported-only-from-their-own-folder', 'src/app/_frame/other/Other.tsx'],
  ['stylesheets-imported-only-by-a-component', 'src/app/_frame/box/box-styles.ts'],
  ['stylesheets-imported-only-by-a-component', 'src/app/_frame/box/Box.styles.test.tsx'],
  ['stylesheets-imported-only-by-a-component', 'src/app/projects/[id]/page.tsx'],
  ['component-folders-are-not-entered-from-another-folder', 'src/app/_frame/other/Other.tsx'],
  ['component-folders-are-entered-through-index', 'src/app/bad-imports-component-file.ts'],
  ['component-folders-are-entered-through-index', 'tests/outside.test.tsx'],
  ['only-sections-and-routes-import-sections', 'src/app/_shared/leak.ts'],
  [
    'app-state-is-entered-only-through-its-public-face',
    'src/app/_behaviours/bad-touches-the-record.ts',
  ],
  [
    'app-state-is-entered-only-through-its-public-face',
    'src/app/_behaviours/bad-uses-the-hooks-file.ts',
  ],
  ['app-state-is-entered-only-through-its-public-face', 'src/app/_frame/toggle/Toggle.tsx'],
  ['global-stylesheets-only-from-the-global-indexes', 'src/app/_frame/plain/index.ts'],
  ['global-stylesheets-only-from-the-global-indexes', 'src/design-system/ruler/Ruler.tsx'],
  ['global-stylesheets-only-from-the-global-indexes', 'src/app/projects/[id]/layout.tsx'],
  ['global-stylesheets-only-from-their-own-folder', 'src/design-system/tokens/index.ts'],
  [
    'component-folders-are-entered-through-index',
    'src/design-system/bad-imports-component-file.ts',
  ],
  ['component-folders-are-not-entered-from-another-folder', 'src/design-system/badge/Badge.tsx'],
  ['new-top-level-modules-do-not-import-the-app', 'src/extras/bad-imports-app.ts'],
  ['new-top-level-modules-do-not-import-the-app', 'src/bad-imports-app-from-the-root.ts'],
  [
    'app-enters-the-design-system-through-an-index',
    'src/app/bad-imports-design-system-internals.ts',
  ],
  // Presenters (D-159). Reaching into sections is also caught by the older sections rule.
  ['presenters-import-only-what-they-present-with', 'src/app/_presenters/bad-imports-sections.ts'],
  ['only-sections-and-routes-import-sections', 'src/app/_presenters/bad-imports-sections.ts'],
  [
    'presenters-import-only-what-they-present-with',
    'src/app/_presenters/bad-imports-behaviours.ts',
  ],
  [
    'presenters-import-only-what-they-present-with',
    'src/app/_presenters/bad-imports-navigation.ts',
  ],
  ['presenters-import-only-what-they-present-with', 'src/app/_presenters/bad-imports-app-state.ts'],
  [
    'presenters-import-only-what-they-present-with',
    'src/app/_presenters/bad-imports-data-access.ts',
  ],
  ['presenters-import-only-what-they-present-with', 'src/app/_presenters/bad-imports-registry.ts'],
  [
    'presenters-import-only-what-they-present-with',
    'src/app/_presenters/greedy-presenter/GreedyPresenter.tsx',
  ],
  [
    'presenters-enter-other-presenters-through-index',
    'src/app/_presenters/nosy-presenter/NosyPresenter.tsx',
  ],
  ['values-modules-import-no-component', 'src/app/_presenters/bad-via-index-values.ts'],
  ['values-modules-import-no-component', 'src/app/_presenters/bad-design-system-values.ts'],
  ['values-modules-import-no-component', 'src/app/_presenters/bad-component-file-values.ts'],
  [
    'component-folders-are-entered-through-index',
    'src/app/_presenters/bad-component-file-values.ts',
  ],
  ['values-modules-import-no-component', 'src/app/_presenters/bad-shared-folder-values.ts'],
  // The registry (D-159).
  ['only-sections-and-routes-import-the-registry', 'src/app/_shared/bad-imports-registry.ts'],
  ['only-sections-and-routes-import-the-registry', 'src/app/_behaviours/bad-imports-registry.ts'],
  ['only-sections-and-routes-import-the-registry', 'src/app/_frame/box/uses-registry.ts'],
  ['only-sections-and-routes-import-the-registry', 'src/app/_presenters/bad-imports-registry.ts'],
  // Behaviours (D-159). Reaching into sections is also caught by the older sections rule.
  [
    'behaviours-enter-navigation-through-its-public-face',
    'src/app/_behaviours/bad-imports-navigation-internals.ts',
  ],
  [
    'behaviours-enter-navigation-through-its-public-face',
    'src/app/_behaviours/bad-imports-navigation-component.ts',
  ],
  ['behaviours-import-no-presenters-or-sections', 'src/app/_behaviours/bad-imports-presenter.ts'],
  ['behaviours-import-no-presenters-or-sections', 'src/app/_behaviours/bad-imports-section.ts'],
  ['only-sections-and-routes-import-sections', 'src/app/_behaviours/bad-imports-section.ts'],
  // Import cycles in the app (D-159): each cycle is reported once, from the file where it is found.
  ['no-circular-imports-in-the-app', 'src/app/_shared/cycle-a.ts'],
  ['no-circular-imports-in-the-app', 'src/app/_shared/ring-one.ts'],
];

interface Violation {
  readonly rule: { readonly name: string };
  readonly from: string;
  readonly to: string;
  readonly cycle?: ReadonlyArray<{ readonly name: string }>;
}

let project: string;
let violations: Violation[];
let failingRun: { status: number | null; output: string };

beforeAll(() => {
  project = mkdtempSync(path.join(tmpdir(), 'myspace-depcruise-'));
  for (const [name, text] of Object.entries(files)) {
    const target = path.join(project, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  symlinkSync(path.join(repoRoot, 'node_modules'), path.join(project, 'node_modules'));
  const run = spawnSync(
    process.execPath,
    [depcruise, '--config', config, '--output-type', 'json', 'src', 'tests'],
    { cwd: project, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
  );
  const plain = spawnSync(process.execPath, [depcruise, '--config', config, 'src', 'tests'], {
    cwd: project,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  failingRun = { status: plain.status, output: plain.stdout };
  if (!run.stdout) throw new Error(`dependency-cruiser printed no report: ${run.stderr}`);
  const report = JSON.parse(run.stdout) as { summary: { violations: Violation[] } };
  violations = report.summary.violations;
}, 60_000);

afterAll(() => {
  if (project) rmSync(project, { recursive: true, force: true });
});

const key = (rule: string, from: string) => `${rule} :: ${from}`;

describe('dependency rules, with seeded violations', () => {
  it('catches every seeded violation, and only those', () => {
    const found = [...new Set(violations.map((v) => key(v.rule.name, v.from)))].sort();
    const expected = EXPECTED.map(([rule, from]) => key(rule, from)).sort();
    expect(found).toEqual(expected);
  });

  it('exits non-zero, so the build fails', () => {
    expect(failingRun.status).not.toBe(0);
    expect(failingRun.output).toContain('dependency violations');
  });

  it.each([...new Set(EXPECTED.map(([rule]) => rule))].sort())(
    '"%s" fires at least once',
    (rule) => {
      expect(violations.some((v) => v.rule.name === rule)).toBe(true);
    },
  );

  it('reports a cycle with every file on it', () => {
    const cycles = violations
      .filter((v) => v.rule.name === 'no-circular-imports-in-the-app')
      .map((v) => [v.from, ...(v.cycle ?? []).map((step) => step.name)].sort());
    expect(cycles).toEqual([
      [
        'src/app/_shared/cycle-a.ts',
        'src/app/_shared/cycle-b.ts',
        'src/app/_shared/cycle-a.ts',
      ].sort(),
      [
        'src/app/_shared/ring-one.ts',
        'src/app/_shared/ring-two.ts',
        'src/app/_shared/ring-three.ts',
        'src/app/_shared/ring-one.ts',
      ].sort(),
    ]);
  });

  it('flags a loader reached through other files, and names the loader', () => {
    const transitive = violations.find(
      (v) =>
        v.rule.name === 'client-components-stay-out-of-server-code' &&
        v.from === 'src/app/_data/BadClientLoaderTransitive.tsx',
    );
    expect(transitive?.to).toBe('src/app/_data/load.ts');
  });
});

describe('dependency rules, on the real code', () => {
  it('finds no violation in src/ and tests/', () => {
    const run = spawnSync(process.execPath, [depcruise, '--config', config, 'src', 'tests'], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
    expect(run.stdout).toContain('no dependency violations found');
    expect(run.status).toBe(0);
  }, 60_000);
});
