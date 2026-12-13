"""Read only allowlisted Railway runtime provenance, never application credentials or data."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import json
import secrets
import shlex
import shutil
import subprocess

project = '415d5a1c-5f75-432c-8445-b395d0977ce3'
environment = 'f634cff6-aafb-4804-8b69-172fad4e946e'
services = {
    'auth': '8c57d71d-3a8e-48f1-9627-63f1528b9a48',
    'members': 'aa282801-ffba-477c-af6d-394b2f4f9af9',
    'gateway': '2b7748bc-d3e3-4aff-bd94-3f514b53c44f',
    'hub': '00b27b18-0587-460b-ba90-b6b24c423e45',
    'familia': '9df1b493-4cea-4b36-bec8-7299f054c17d',
    'kids': 'fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f',
    'admin': 'e00eca0b-5323-4424-9b58-fdb073cfce82',
    'escola': '0c0ccb7c-53d7-4ab2-804f-66c904eac954',
}
cli = [shutil.which('node'), str(Path.home() / 'AppData/Roaming/npm/node_modules/@railway/cli/bin/railway.js')]

def read(entry):
    name, service = entry
    nonce = secrets.token_hex(16)
    code = 'const e=process.env;'
    code += 'if(e.RAILWAY_PROJECT_ID!==' + json.dumps(project) + '||e.RAILWAY_ENVIRONMENT_ID!==' + json.dumps(environment) + '||e.RAILWAY_SERVICE_ID!==' + json.dumps(service) + ')throw new Error("staging service required");'
    code += 'console.log(JSON.stringify({nonce:' + json.dumps(nonce) + ',at:new Date().toISOString(),source:e.RAILWAY_GIT_COMMIT_SHA,deployment:e.RAILWAY_DEPLOYMENT_ID,readOnly:true}));'
    try:
        # Next standalone images use Node; API images use Bun, as their Dockerfiles declare.
        runtime = 'node --eval ' if name in {'familia', 'kids', 'admin', 'escola'} else 'bun --no-env-file --eval '
        run = subprocess.run(cli + ['ssh', '-p', project, '-e', environment, '-s', service, '--',
                                   runtime + shlex.quote(code)],
                             capture_output=True, text=True, encoding='utf-8', timeout=30)
        if run.returncode:
            raise ValueError('read failed')
        result = json.loads(run.stdout.strip())
        if result.pop('nonce', None) != nonce:
            raise ValueError('receipt mismatch')
        return {'service': name, 'state': 'observed', **result}
    except (ValueError, subprocess.TimeoutExpired):
        return {'service': name, 'state': 'read_failed', 'readOnly': True}

with ThreadPoolExecutor(max_workers=3) as pool:
    result = {'at': datetime.now(timezone.utc).isoformat(), 'project': project, 'environment': environment,
              'readOnly': True, 'observations': list(pool.map(read, services.items()))}
Path(__file__).with_name('staging-runtime-sources-observation-20261213.json').write_text(json.dumps(result, indent=2)+'\n')
print(json.dumps(result))
