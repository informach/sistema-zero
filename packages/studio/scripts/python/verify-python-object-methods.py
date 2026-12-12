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


def case(name, source, root, path, expected, *, files=None, query_file='main.py', owner='turtle', deferred=False, preloaded=False):
    sources = {'main.py': source, **(files or {})}
    facts = []
    structures = []
    for filename, text in sources.items():
        report = json.loads(service(json.dumps(limits)).request(json.dumps({
            'operation': 'structure', 'path': filename,
            'bytesBase64': base64.b64encode(text.encode('utf-8')).decode('ascii'),
        })))
        assert report['ok'] and not report['diagnostics'], (name, report)
        facts.append({'path': filename, 'bindings': report['structure']['bindings']})
        structures.append({'path': filename, 'structure': report['structure']})
    cases.append({'name': name, 'files': facts, 'query': {'file': query_file, 'name': root, 'path': path},
                  'expected': expected, 'owner': owner, 'deferred': deferred, 'preloaded': preloaded,
                  'structures': structures})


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

case('deferred-module-import', 'def desenhar():\n    import turtle as arte\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True)
case('deferred-member-import', 'def desenhar():\n    from turtle import Turtle as criar\n    pena = criar()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True)
case('deferred-constructor-and-method-aliases', 'def desenhar():\n    import turtle\n    criar = turtle.Turtle\n    pena = criar()\n    mover = pena.fd\n    mover(5)\n', 'mover', [], 'forward', deferred=True)
case('deferred-project-receiver', 'def desenhar():\n    import helper as mundo\n    mundo.pena.fd(5)\n', 'mundo', ['pena', 'fd'], 'forward', deferred=True, files={'helper.py': 'import turtle\npena = turtle.Turtle()\n'})
case('deferred-project-method-alias', 'def desenhar():\n    from helper import mover as andar\n    andar(5)\n', 'andar', [], 'forward', deferred=True, files={'helper.py': 'import turtle\npena = turtle.Turtle()\nmover = pena.fd\n'})
case('deferred-top-level-method-import', 'from helper import mover as andar\nandar(5)\n', 'andar', [], 'forward', deferred=True, files={'helper.py': 'import turtle\npena = turtle.Turtle()\nmover = pena.fd\n'})
case('deferred-top-level-method-import-reassigned', 'from helper import mover as andar\nandar(5)\n', 'andar', [], None, deferred=True, files={'helper.py': 'import turtle\npena = turtle.Turtle()\nmover = pena.fd\nmover = unrelated\n'})
case('deferred-relative-member', 'import pkg.task\n', 'pena', ['fd'], 'forward', deferred=True, query_file='pkg/task.py', files={'pkg/__init__.py': '', 'pkg/task.py': 'def desenhar():\n    from .helper import criar\n    pena = criar()\n    pena.fd(5)\n', 'pkg/helper.py': 'from turtle import Turtle as criar\n'})
case('deferred-dotted-as', 'def desenhar():\n    import toolkit.pen as arte\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True)
case('deferred-dotted-root', 'def desenhar():\n    import toolkit.pen\n    pena = toolkit.pen.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True)
case('deferred-own-file-outranks-SDK', 'def desenhar():\n    import turtle\n    pena = turtle.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], None, deferred=True, files={'turtle.py': 'class Turtle: pass\n'})
case('deferred-preloaded-SDK-outranks-own-file', 'def desenhar():\n    import turtle\n    pena = turtle.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True, preloaded=True, files={'turtle.py': 'class Turtle: pass\n'})
case('deferred-parameter-shadow', 'def desenhar(arte):\n    import turtle as arte\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], None, deferred=True)
case('deferred-import-reassigned', 'def desenhar():\n    import turtle as arte\n    arte = other\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], None, deferred=True)
case('deferred-import-deleted', 'def desenhar():\n    import turtle as arte\n    del arte\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], None, deferred=True)
case('deferred-distinct-function-scopes', 'def um():\n    import turtle as arte\n    primeira = arte.Turtle()\n    primeira.fd(5)\ndef dois():\n    import other as arte\n    segunda = arte.Turtle()\n    segunda.forward(5)\n', 'primeira', ['fd'], 'forward', deferred=True)
case('deferred-other-function-owner', 'def um():\n    import turtle as arte\n    primeira = arte.Turtle()\n    primeira.fd(5)\ndef dois():\n    import other as arte\n    segunda = arte.Turtle()\n    segunda.forward(5)\n', 'segunda', ['forward'], 'forward', deferred=True, owner='other')
case('deferred-shadowed-package-child', 'def desenhar():\n    import toolkit.pen as arte\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'technical', deferred=True, files={'toolkit/__init__.py': 'from . import pen\npen = 3\n', 'toolkit/pen.py': 'from turtle import Turtle\n'})
case('deferred-missing-SDK-is-not-guessed', 'def desenhar():\n    import unavailable\n    pena = unavailable.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'technical', deferred=True)
case('deferred-import-state-via-project-reexport-and-local-alias', 'def desenhar():\n    from helper import shared as lista\n    copia = lista\n    copia.append("unsafe")\n    import turtle\n    pena = turtle.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'technical', deferred=True, files={'helper.py': 'from sys import path as shared\n'})
case('deferred-import-state-via-project-module', 'def desenhar():\n    import helper\n    helper.state.append("unsafe")\n    import turtle\n    pena = turtle.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'technical', deferred=True, files={'helper.py': 'from sys import path as state\n'})
case('deferred-never-executed', 'def desenhar():\n    from turtle import Turtle as criar\n    pena = criar()\n    pena.fd(5)\n    raise RuntimeError("never execute")\n    while True: pass\n', 'pena', ['fd'], 'forward', deferred=True)

case('role-local-model', 'def original():\n    import turtle as lib\n    pena = lib.Turtle()\n    pena.forward(5)\n', 'pena', ['forward'], 'forward', deferred=True)
case('role-local-renamed', 'def diferente():\n    import turtle as arte\n    desenho = arte.Turtle()\n    desenho.fd(5)\n', 'desenho', ['fd'], 'forward', deferred=True)
case('role-global-model', 'import turtle as lib\npena = lib.Turtle()\ndef original():\n    pena.forward(5)\n', 'pena', ['forward'], 'forward')
case('role-global-renamed', 'import turtle as arte\ndesenho = arte.Turtle()\ndef diferente():\n    desenho.fd(5)\n', 'desenho', ['fd'], 'forward')
case('role-receiver-model', 'import turtle\nprimeiro = turtle.Turtle(visible=True)\nsegundo = turtle.Turtle(visible=False)\ndef original():\n    primeiro.forward(5)\ndef outra():\n    segundo.forward(5)\n', 'primeiro', ['forward'], 'forward')
case('role-receiver-mismatch', 'import turtle\ndois = turtle.Turtle(visible=False)\num = turtle.Turtle(visible=True)\ndef diferente():\n    dois.fd(5)\ndef correta():\n    um.fd(5)\n', 'dois', ['fd'], 'forward')
case('scoped-module-alias', 'def desenhar():\n    import turtle as lib\n    arte = lib\n    pena = arte.Turtle()\n    pena.fd(5)\n', 'pena', ['fd'], 'forward', deferred=True)
case('opaque-SDK-value-prefix', 'import math\nmath.sqrt.extra(5)\n', 'math', ['sqrt', 'extra'], None)

case('concept-wrong-receiver', 'import turtle\num = turtle.Turtle(visible=True)\ndois = turtle.Turtle(visible=False)\ndois.fd(5)\n', 'dois', ['fd'], 'forward')
case('concept-project-call-alias', 'def somar(a, b):\n    return a + b\njuntar = somar\njuntar(1, 2)\n', 'juntar', [], None)
case('concept-project-call-model', 'def somar(a, b):\n    return a + b\nsomar(1, 2)\n', 'somar', [], None)
case('concept-loop', start + 'while False:\n    pass\ncaneta.fd(5)\n', 'caneta', ['fd'], 'forward')
case('concept-SDK-call-model', 'import math\nmath.sqrt(4)\n', 'math', ['sqrt'], None)
case('concept-SDK-call-alias', 'from math import sqrt as raiz\nraiz(4)\n', 'raiz', [], None)
case('concept-builtin-wrong-operation', start + 'for passo in range(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-captured-alias', start + 'for passo in steps(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-local-alias', start + 'iterate = range\nfor passo in iterate(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-project-shadow', start + 'def range(n):\n    return [1]\nfor passo in range(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-opaque-shadow', start + 'range = provider\nfor passo in range(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-not-captured', start + 'for passo in absent_from_sdk(1):\n    caneta.back(5)\n', 'caneta', ['back'], 'back')
case('concept-builtin-import-state', start + 'run_code("unsafe")\ncaneta.back(5)\n', 'caneta', ['back'], 'technical')

Path('python-object-method-fixtures.json').write_text(json.dumps(cases, ensure_ascii=False), encoding='utf-8')
print(f'Native object methods: {len(cases)} compiled-only projects; no constructor or fixture code executed.')
