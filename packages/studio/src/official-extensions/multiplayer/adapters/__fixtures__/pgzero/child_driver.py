"""Roda o jogo Pygame Zero da criança em CPython com o módulo real do navegador (MP-40).

O `pgzero` do Estúdio (`py/pgzero`, com o `_sz.py`) e o `pgzrun.py` são os mesmos arquivos que o
Pyodide carrega; aqui o transporte de cada quadro é uma linha no stdout ("REQ " + cabeçalho JSON,
tabulação, lista de desenho em base64) e a resposta volta numa linha do stdin, dada pelo
renderizador real no Bun. O `print` do jogo vai para o stderr, para não misturar com o canal.

Uso: python -I -B child_driver.py <pasta py do pgzero> <main.py>
"""

import base64
import sys
import types
from pathlib import Path

PACKAGE = Path(sys.argv[1]).resolve()
PROGRAM = Path(sys.argv[2]).resolve()
CHANNEL = sys.__stdout__


def transport(header, payload):
    encoded = base64.b64encode(bytes(payload)).decode("ascii")
    CHANNEL.write("REQ " + header + "\t" + encoded + "\n")
    CHANNEL.flush()
    line = sys.stdin.readline()
    if not line:
        # O anfitrião parou a execução (como o Worker encerrado no navegador).
        raise SystemExit(3)
    return line.rstrip("\n"), None


# O mesmo preparo do `install_pgzero` do interpretador do navegador: o jogo roda como
# `pgzrun main.py`, com os nomes do Pygame Zero já presentes.
sys.path.insert(0, str(PACKAGE))
sys._pgzrun = True
from pgzero import _sz, runner  # noqa: E402

_sz.configure(transport, None, str(PROGRAM.parent))
main = types.ModuleType("__main__")
main.__file__ = str(PROGRAM)
sys.modules["__main__"] = main
runner.prepare_mod(main)
sys.stdout = sys.stderr
exec(compile(PROGRAM.read_text(encoding="utf-8"), str(PROGRAM), "exec"), main.__dict__)
runner.run_mod(main)
CHANNEL.write("END\n")
CHANNEL.flush()
