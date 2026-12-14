// Types for check-workflow-credentials.mjs, so TypeScript tests can import it.

export const DEPLOY_WORKFLOW: string;
export const DEPLOY_JOB: string;

/** Checks one workflow file's text. Returns violation messages (empty when it passes). */
export function checkWorkflow(file: string, text: string): string[];

/** Checks every YAML file under a `.github` folder. Returns violation messages. */
export function checkDirectory(githubDir: string): Promise<string[]>;
