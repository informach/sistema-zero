"""Roda o programa Turtle da criança em CPython com o backend real do navegador (MP-39).

O backend do Turtle (`_sz_turtle_backend.py`) e o `turtle.py` adaptado são os mesmos arquivos que
o Pyodide carrega; aqui o transporte de cada pedido gráfico é uma linha no stdout ("REQ " + JSON)
e a resposta volta numa linha do stdin, dada pelo renderizador real no Bun. O `print` do programa
vai para o stderr, para não misturar com o canal.

Uso: python -I -B child_driver.py <pasta do turtle> <main.py>
"""

import runpy
import sys
import types
from pathlib import Path

DIRECTORY = Path(sys.argv[1]).resolve()
PROGRAM = Path(sys.argv[2]).resolve()
CHANNEL = sys.__stdout__


def transport(raw):
    CHANNEL.write("REQ " + raw + "\n")
    CHANNEL.flush()
    line = sys.stdin.readline()
    if not line:
        # O anfitrião parou a execução (como o Worker encerrado no navegador).
        raise SystemExit(3)
    return line.rstrip("\n")


# O mesmo preparo do `install_turtle` do interpretador do navegador.
sys.path.insert(0, str(DIRECTORY))
package = types.ModuleType("_sz_turtle_runtime")
package.__path__ = [str(DIRECTORY)]
sys.modules[package.__name__] = package
from importlib.util import module_from_spec, spec_from_file_location  # noqa: E402

spec = spec_from_file_location(
    "_sz_turtle_runtime._sz_turtle_backend", DIRECTORY / "_sz_turtle_backend.py"
)
backend = module_from_spec(spec)
sys.modules[spec.name] = backend
spec.loader.exec_module(backend)
backend.configure(transport, str(PROGRAM.parent))

sys.stdout = sys.stderr
runpy.run_path(str(PROGRAM), run_name="__main__")
backend.present_pending()
CHANNEL.write("END\n")
CHANNEL.flush()
