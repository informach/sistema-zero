import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export function readRequest() {
  if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Heavy operations must run in GitHub Actions');
  const value = JSON.parse(fs.readFileSync('scripts/qa/lg05-remote/request.json', 'utf8'));
  const phases = { staging: 'staging', 'production-reader': 'production', 'production-writer': 'production' };
  if (phases[value.phase] !== value.target || !/^[a-f0-9]{40}$/.test(value.expectedSource ?? '')) throw Error('Explicit phase, environment and full source are required');
  if (value.readerSource !== '31aff73183dc395a4e96cf263350ec49335df0e1' || value.imageSource !== '05ec5d86292bbd9389929bda00aa36606a903beb' || value.profile !== '7c1ad83a48825f00a779bb09cb790fd9fcb91abe40c9c60d52654ab2e2994e3a') throw Error('Qualified sources changed');
  if (value.buildWorker !== (value.phase === 'staging')) throw Error('Worker packaging belongs to the staging qualification');
  return value;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = readRequest();
  fs.appendFileSync(process.env.GITHUB_OUTPUT, 'build_worker=' + r.buildWorker + '\nphase=' + r.phase + '\n');
}
