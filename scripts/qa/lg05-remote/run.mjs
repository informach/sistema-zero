import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { prepareSsh } from '../../ci/kids-journey-rollout.mjs';
import { readRequest } from './request.mjs';
const r = readRequest();
if (r.target === 'production') {
  const result = spawnSync('gh', ['api', 'repos/informach/sistema-zero/commits/main', '--jq', '.sha'], { encoding: 'utf8' });
  if (result.status || result.stdout.trim() !== r.expectedSource) throw Error('Production main changed');
}
fs.mkdirSync('.cache/lg05', { recursive: true });
const ssh = prepareSsh(process.env);
try {
  const env = { ...process.env, RAILWAY_API_TOKEN: process.env.RAILWAY_TOKEN, LG05_SSH_IDENTITY: ssh.identity, LG05_REMOTE_ACCEPTANCE: 'true' };
  for (const key of ['RAILWAY_TOKEN', 'RAILWAY_SSH_PRIVATE_KEY', 'RAILWAY_SSH_KNOWN_HOSTS', 'GH_TOKEN']) delete env[key];
  for (const script of ['builds.mjs', 'warm.mjs']) {
    const result = spawnSync(process.execPath, ['scripts/qa/lg05-remote/' + script, r.target, r.expectedSource], { env, stdio: 'inherit', timeout: 20 * 60_000 });
    if (result.status !== 0) throw Error('Hosted acceptance failed: ' + script);
  }
  fs.writeFileSync('.cache/lg05/github-acceptance.json', JSON.stringify({ phase: r.phase, source: r.expectedSource, target: r.target, profile: r.profile, workflow: Number(process.env.GITHUB_RUN_ID), workflowSource: process.env.GITHUB_SHA, passedAt: new Date().toISOString(), executionLocation: 'GitHub Actions and hosted runtime', localHeavyExecution: false }, null, 2));
} finally { ssh.dispose(); }
