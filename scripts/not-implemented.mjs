// Stand-in for pipeline scripts that later M1 tasks implement.
// Always exits 1 so nothing mistakes the placeholder for a passing check.
const IMPLEMENTED_BY = {
  check: 'T5 (feature/pipeline_core)',
  publish: 'T5 (feature/pipeline_core)',
  verify: 'T5 (feature/pipeline_core)',
};

const name = process.argv[2];
const task = (name && IMPLEMENTED_BY[name]) ?? 'T5 (feature/pipeline_core)';
const subject = name ? `npm run ${name}` : 'This script';

console.error(`${subject} is not implemented yet. It will be implemented by ${task}.`);
process.exit(1);
