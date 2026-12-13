/**
 * Where the pipeline writes the resolved data and where the app reads it (the T5/T6 file interface,
 * PCR-m1_foundations "Shared hot spots"). Both folders are git-ignored. Plain text constants only: this
 * module touches no files.
 */

/** The PUBLIC document (`PublishedSite`). The app's data access reads this by default. */
export const PUBLIC_DATA_FILE = '.generated/public/site.json';

/** The PREVIEW document (`PreviewSite`). Only a local preview build points the app at this. */
export const PREVIEW_DATA_FILE = '.generated/preview/site.json';
