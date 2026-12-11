"""GitHub-only native inputs for method candidates; fixture programs NEVER run."""
import base64
import json
import os
from pathlib import Path
import runpy
import sys

assert os.environ.get('GITHUB_ACTIONS') == 'true'
assert sys.version_info[:3] == (3, 14, 2)
support = runpy.run_path(str(Path(__file__).with_name('verify-python-namespace.py')))
service = support['NAMESPACE']['PythonLanguageService']
limits = support['LIMITS']
cases = []


def case(name, source, root, path, expected, *, files=None, query_file='main.py', owner='turtle'):
    sources = {'main.py': source, **(files or {})}
    facts = []
    for filename, text in sources.items():
        report = json.loads(service(json.dumps(limits)).request(json.dumps({
            'operation': 'structure', 'path': filename,
            'bytesBase64': base64.b64encode(text.encode('utf-8')).decode('ascii'),
        })))
        assert report['ok'] and not report['diagnostics'], (name, report)
        facts.append({'path': filename, 'bindings': report['structure']['bindings']})
    cases.append({'name': name, 'files': facts, 'query': {'file': query_file, 'name': root, 'path': path},
                  'expected': expected, 'owner': owner})


start = 'import turtle as arte\ncaneta = arte.Turtle()\n'
case('renamed-receiver', start + 'caneta.forward(10)\n', 'caneta', ['forward'], 'forward')
case('SDK-method-alias', start + 'caneta.fd(10)\n', 'caneta', ['fd'], 'forward')
case('SDK-backward-alias', start + 'caneta.backward(10)\n', 'caneta', ['backward'], 'back')
case('receiver-alias', start + 'copia = caneta\ncopia.fd(10)\n', 'copia', ['fd'], 'forward')
case('bound-method-alias', start + 'mover = caneta.fd\nmover(10)\n', 'mover', [], 'forward')
case('alias-chain', start + 'outra = caneta\nmover = outra.forward\nvai = mover\nvai(10)\n', 'vai', [], 'forward')
case('constructor-alias', 'import turtle\nfabrica = turtle.Turtle\ncaneta = fabrica()\ncaneta.dot(5)\n', 'caneta', ['dot'], 'dot')
case('imported-constructor', 'from turtle import Turtle as criar\npena = criar()\npena.fd(5)\n', 'pena', ['fd'], 'forward')
case('star-constructor', 'from turtle import *\npena = Turtle()\npena.fd(5)\n', 'pena', ['fd'], 'forward')
case('local-receiver', 'import turtle\ndef desenhar():\n    pena = turtle.Turtle()\n    mover = pena.fd\n    mover(2)\n', 'mover', [], 'forward')
case('global-used-before-its-declaration', 'import turtle\ndef desenhar():\n    pena.dot(5)\npena = turtle.Turtle()\n', 'pena', ['dot'], 'dot')
case('same-spelling-other-SDK-owner', 'import other\npena = other.Turtle()\npena.forward(5)\n', 'pena', ['forward'], 'forward', owner='other')
case('parameter-shadow', start + 'def desenhar(caneta):\n    caneta.forward(5)\n', 'caneta', ['forward'], None)
case('unknown-factory', 'pena = factory()\npena.forward(5)\n', 'pena', ['forward'], None)
case('same-spelling-project-class', 'class Turtle:\n    pass\npena = Turtle()\npena.forward(5)\n', 'pena', ['forward'], None)
case('reassigned-receiver', start + 'caneta = 3\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('conditional-module-origin', 'import turtle\nif enabled:\n    pena = turtle.Turtle()\npena.forward(5)\n', 'pena', ['forward'], None)
case('deleted-receiver', start + 'del caneta\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('deleted-alias-source', start + 'copia = caneta\ndel caneta\ncopia.forward(5)\n', 'copia', ['forward'], None)
case('method-overwritten', start + 'caneta.forward = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('method-overwritten-through-alias', start + 'copia = caneta\ncopia.forward = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('bound-method-and-later-mutation', start + 'mover = caneta.forward\ncaneta.forward = replacement\nmover(5)\n', 'mover', [], None)
case('class-method-overwritten', start + 'classe = arte.Turtle\nclasse.forward = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('module-slot-overwritten', start + 'arte.Turtle = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('unknown-parameter-mutation', start + 'def mudar(obj):\n    obj.forward = replacement\nmudar(caneta)\ncaneta.forward(5)\n', 'caneta', ['forward'], None)
case('different-object-site', start + 'outra = arte.Turtle()\noutra.forward = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], 'forward')
case('unrelated-receiver-attribute', start + 'caneta.custom = 1\ncaneta.forward(5)\n', 'caneta', ['forward'], 'forward')
case('magic-lookup-mutation', start + 'caneta.__getattribute__ = replacement\ncaneta.forward(5)\n', 'caneta', ['forward'], 'technical')
case('unknown-method', start + 'caneta.missing(5)\n', 'caneta', ['missing'], None)
case('nested-object-not-a-method', start + 'caneta.child.forward(5)\n', 'caneta', ['child', 'forward'], None)
case('cyclic-alias', 'one = two\ntwo = one\none.forward(5)\n', 'one', ['forward'], None)
case('deferred-local-import-not-guessed', 'def desenhar():\n    import turtle\n    pena = turtle.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], None)
case('project-module-receiver', 'import helper\nhelper.pena.forward(5)\n', 'helper', ['pena', 'forward'], 'forward', files={'helper.py': 'import turtle\npena = turtle.Turtle()\n'})
case('project-module-method-alias', 'import helper\nhelper.mover(5)\n', 'helper', ['mover'], 'forward', files={'helper.py': 'import turtle\npena = turtle.Turtle()\nmover = pena.fd\n'})
case('imported-project-receiver', 'from helper import pena as desenho\ndesenho.forward(5)\n', 'desenho', ['forward'], 'forward', files={'helper.py': 'import turtle\npena = turtle.Turtle()\n'})
case('project-slot-mutated', 'import helper\nhelper.pena = replacement\nhelper.pena.forward(5)\n', 'helper', ['pena', 'forward'], None, files={'helper.py': 'import turtle\npena = turtle.Turtle()\n'})
case('dynamic-getattr', start + 'getattr(caneta, "forward")(5)\ncaneta.forward(5)\n', 'caneta', ['forward'], 'technical')
case('never-execute-learner', start + 'caneta.forward(5)\nraise RuntimeError("never execute")\nwhile True: pass\n', 'caneta', ['forward'], 'forward')

Path('python-object-method-fixtures.json').write_text(json.dumps(cases, ensure_ascii=False), encoding='utf-8')
print(f'Native object methods: {len(cases)} compiled-only projects; no constructor or fixture code executed.')
