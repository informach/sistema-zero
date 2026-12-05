"""CPython integration broker for tests only. Not a runtime transport or a browser substitute."""
import json
import pathlib
import sys

assert sys.version_info[:3] == (3, 14, 2)
request = json.loads(sys.stdin.readline())
namespace = {'__name__': '_multiplayer_cpython_integration'}
source = pathlib.Path(__file__).resolve().parents[1] / 'authoring.py'
exec(compile(source.read_text(encoding='utf-8'), str(source), 'exec'), namespace)


def send(method, *args):
    print(json.dumps({'method': method, 'args': args}, ensure_ascii=True), flush=True)


def exchange(method, *args):
    send(method, *args)
    reply = sys.stdin.readline()
    if not reply:
        raise RuntimeError('The test broker closed before replying')
    return reply.rstrip('\n')


class Pending:
    pass


def forward(operation, raw):
    send('request', operation, raw)
    return Pending()


def wait(pending):
    assert type(pending) is Pending
    return sys.stdin.readline().rstrip('\n')


backend = {
    'query': lambda *args: exchange('query', *args),
    'rule': lambda *args: exchange('rule', *args),
    'request': forward,
    'subscribe': lambda *args: exchange('subscribe', *args),
    'poll': lambda: exchange('poll'),
    'failed': lambda code: exchange('failed', code),
}


def no_native_reference(value):
    raise TypeError('This broker proves the namespace and SDK, not an engine reference')


runtime = namespace['create_multiplayer'](backend, wait, no_native_reference, request['limits'])
program = {'__name__': '__main__', '__file__': 'jogo_da_familia.py', 'sz': runtime.namespace}
try:
    exec(compile(request['source'], 'jogo_da_familia.py', 'exec'), program)
    runtime.checkpoint()
    runtime.checkpoint()
    print(json.dumps({'done': True, 'observed': program['observed']}, ensure_ascii=True), flush=True)
finally:
    runtime.revoke()
