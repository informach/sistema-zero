"""Compile controlled QA source into native facts; never executes that source."""
import base64
import json
import os
from pathlib import Path
import runpy
import sys
assert os.environ.get('GITHUB_ACTIONS') == 'true'
assert sys.version_info[:3] == (3, 14, 2)
support = runpy.run_path(str(Path(__file__).with_name('verify-python-namespace.py')))
service = support['NAMESPACE']['PythonLanguageService'](json.dumps(support['LIMITS']))
payload = json.load(sys.stdin)
assert type(payload) is dict and set(payload) == {'source', 'path'}
result = json.loads(service.request(json.dumps({'operation': 'structure', 'path': payload['path'],
    'bytesBase64': base64.b64encode(payload['source'].encode('utf-8')).decode('ascii')})))
assert result['ok'] and not result['diagnostics'], result
print(json.dumps(result['structure']['bindings'], ensure_ascii=False))
