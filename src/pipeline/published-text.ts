/**
 * The text a record publishes, piece by piece, for the checks that read published text and link
 * destinations (the phone check, the link-address check, the link reachability warning).
 *
 * What is skipped: IDs, dates, references to other entries, enumerated values, temp markers, the reviewed
 * number exceptions (internal, never published) and photo addresses (they are media, judged by the media
 * rules, and often hold long digit runs). A photo's alt text and caption, and a diagram's description, are
 * published text and are read.
 */

export interface TextPiece {
  readonly path: readonly (string | number)[];
  readonly text: string;
  /** True for a link destination (an address), false for text a visitor reads. */
  readonly link: boolean;
  /** True when the text is Markdown source (prose), where a link destination sits inside the text. */
  readonly prose: boolean;
}

const SKIP_KEYS = new Set([
  'id',
  'type',
  'state',
  'block',
  'section',
  'collection',
  'track',
  'status',
  'quest',
  'priority',
  'temp',
  'date',
  'closedDate',
  'closedBy',
  'role',
  'related',
  'entry',
  'caseStudies',
  'reviewedNumberExceptions',
]);

/** Fields that hold a link destination directly. */
const LINK_KEYS = new Set(['resumeUrl', 'email', 'linkedin', 'github', 'leetcode']);

/** Fields written as Markdown prose. */
const PROSE_KEYS = new Set([
  'problem',
  'myPart',
  'constraints',
  'outcomeDetail',
  'whatIdDoDifferently',
  'whyIBuiltIt',
  'lessons',
  'story',
  'changed',
  'next',
]);

const PHOTO_KEYS = new Set(['cover', 'photo', 'photos', 'previewImage', 'diagram']);

export function publishedTextOf(record: unknown): TextPiece[] {
  const pieces: TextPiece[] = [];
  const walk = (value: unknown, path: (string | number)[], key: string, insidePhoto: boolean) => {
    if (typeof value === 'string') {
      if (value.length === 0) return;
      if (LINK_KEYS.has(key)) pieces.push({ path, text: value, link: true, prose: false });
      else if (key === 'url') {
        // Inside `links` it is a link destination. Inside a photo or diagram it is a media address.
        if (!insidePhoto) pieces.push({ path, text: value, link: true, prose: false });
      } else {
        pieces.push({ path, text: value, link: false, prose: PROSE_KEYS.has(key) });
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, [...path, index], key, insidePhoto));
      return;
    }
    if (value !== null && typeof value === 'object') {
      for (const [childKey, child] of Object.entries(value)) {
        if (SKIP_KEYS.has(childKey)) continue;
        walk(child, [...path, childKey], childKey, insidePhoto || PHOTO_KEYS.has(childKey));
      }
    }
  };
  walk(record, [], '', false);
  return pieces;
}

/**
 * The addresses of photos and diagrams in a record (they are skipped by `publishedTextOf`: media is judged
 * by the media rules). They are still published, in the data, so the phone check reads them too: a number
 * in an image address would be published as it is.
 */
export function photoAddressesOf(record: unknown): TextPiece[] {
  const pieces: TextPiece[] = [];
  const walk = (value: unknown, path: (string | number)[], key: string, insidePhoto: boolean) => {
    if (typeof value === 'string') {
      if (insidePhoto && key === 'url' && value.length > 0) {
        pieces.push({ path, text: value, link: false, prose: false });
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, [...path, index], key, insidePhoto));
      return;
    }
    if (value !== null && typeof value === 'object') {
      for (const [childKey, child] of Object.entries(value)) {
        if (SKIP_KEYS.has(childKey)) continue;
        walk(child, [...path, childKey], childKey, insidePhoto || PHOTO_KEYS.has(childKey));
      }
    }
  };
  walk(record, [], '', false);
  return pieces;
}
