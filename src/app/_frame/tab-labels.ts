import { SECTION_IDS, SECTION_PATHS, type SectionId } from '@/contract/published/addresses.ts';

/** The five tabs' names (FR-GLB-01), in tab order, with their addresses. The names are the product's, not content. */
export const TAB_LABELS: Record<SectionId, string> = {
  home: 'Home',
  workbench: 'Workbench',
  timeline: 'Timeline',
  'beyond-work': 'Beyond Work',
  'whats-next': "What's Next",
};

export const TABS: readonly { id: SectionId; label: string; path: string }[] = SECTION_IDS.map(
  (id) => ({ id, label: TAB_LABELS[id], path: SECTION_PATHS[id] }),
);
