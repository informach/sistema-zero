"""One anonymous health request per inventoried staging host, with normal TLS validation."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import http.client
import json
import ssl
import time

directory = Path(__file__).resolve().parent
domains = json.loads(directory.joinpath('staging-domains-20261213.json').read_text())
expected = {
    'familia': 'community-staging-66f2.up.railway.app',
    'kids': 'community-kids-staging.up.railway.app',
    'admin': 'admin-staging-f8fe.up.railway.app',
    'escola': 'escola-staging.up.railway.app',
    'gateway': 'api-gateway-staging-9fa3.up.railway.app',
}

def read(entry):
    name, inventory = entry
    assert inventory['environment']['id'] == 'f634cff6-aafb-4804-8b69-172fad4e946e'
    assert len(inventory['serviceDomains']) == 1 and not inventory['customDomains']
    domain = inventory['serviceDomains'][0]['domain']
    assert domain == expected[name]
    connection = http.client.HTTPSConnection(domain, timeout=8, context=ssl.create_default_context())
    started = time.perf_counter()
    result = {'service': name, 'host': domain, 'path': '/readyz' if name == 'gateway' else '/api/healthz', 'readOnly': True}
    try:
        connection.connect()
        certificate = connection.sock.getpeercert()
        result.update({'tls': connection.sock.version(), 'certificateExpires': certificate['notAfter']})
        connection.request('GET', result['path'], headers={'Accept': 'application/json'})
        response = connection.getresponse()
        body = response.read(16385)
        assert len(body) <= 16384
        result.update({'status': response.status, 'contentType': response.getheader('content-type'),
                       'cacheControl': response.getheader('cache-control'), 'elapsedMs': round((time.perf_counter()-started)*1000),
                       'bytes': len(body), 'bodySha256': hashlib.sha256(body).hexdigest()})
        if response.status == 200 and 'application/json' in (result['contentType'] or ''):
            data = json.loads(body)
            result['healthFields'] = sorted(data.keys()) if isinstance(data, dict) else []
    except Exception as error:
        result['state'] = 'read_failed'
        result['errorType'] = type(error).__name__
    finally:
        connection.close()
    return result

with ThreadPoolExecutor(max_workers=5) as pool:
    result = {'at': datetime.now(timezone.utc).isoformat(), 'readOnly': True, 'authenticatedFlowProof': False,
              'observations': list(pool.map(read, domains.items()))}
directory.joinpath('staging-domains-health-observation-20261213.json').write_text(json.dumps(result, indent=2)+'\n')
print(json.dumps(result))
