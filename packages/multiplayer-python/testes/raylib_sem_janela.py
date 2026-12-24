"""Raylib sem janela: a porta do motor com o pacote raylib de verdade, onde não há OpenGL.

Os runners macOS do GitHub não têm placa de vídeo e o GLFW do raylib exige OpenGL acelerado no
macOS ("NSGL: Failed to find a suitable pixel format"): a janela não abre ali. Neste computador a
prova cobre o que não depende da janela, com as wheels instaladas pelo LEIA-ME: os ganchos no
`pyray` (também para `from pyray import *`), a conferência dos structs e a pose escrita neles.

Uso: SZ_MP_ENSAIO=<exportação Raylib> python -I -B -X utf8 testes/raylib_sem_janela.py <2d|3d>
"""
import os
import sys
from importlib.metadata import version

sys.path.insert(0, os.environ['SZ_MP_ENSAIO'])

import pyray  # noqa: E402

from sistemazero_multiplayer.motores import escolher_motor  # noqa: E402

GANCHOS = ('end_drawing', 'begin_mode_3d', 'end_mode_3d')


class PartidaSemJanela:
    apresentacao = {'unitsPerKernelUnit': 32}


def main():
    dimensao = sys.argv[1]
    motor = escolher_motor(f'python-raylib-{dimensao}')
    originais = {nome: getattr(pyray, nome) for nome in GANCHOS}
    motor.instalar(PartidaSemJanela())
    programa = {}
    exec('from pyray import *', programa)  # noqa: S102 - o mesmo import do jogo da criança
    for nome in GANCHOS:
        assert getattr(pyray, nome) is not originais[nome], nome
        assert programa[nome] is getattr(pyray, nome), nome
    pose = {'x': 10.0, 'y': -4.0, 'z': 3.0, 'qx': 0.0, 'qy': 0.0, 'qz': 0.0, 'qw': 1.0}
    largura, altura = pyray.get_screen_width(), pyray.get_screen_height()
    if dimensao == '2d':
        vetor, retangulo = pyray.Vector2(0, 0), pyray.Rectangle(0, 0, 10, 20)
        motor.conferir_objeto(vetor)
        motor.conferir_objeto(retangulo)
        motor.aplicar_pose(vetor, pose)
        motor.aplicar_pose(retangulo, pose)
        assert (vetor.x, vetor.y) == (largura / 2 + 10, altura / 2 - 4), (vetor.x, vetor.y)
        assert (retangulo.x, retangulo.y) == (largura / 2 + 5, altura / 2 - 14), (retangulo.x, retangulo.y)
        errado = pyray.Vector3(0, 0, 0)
    else:
        vetor = pyray.Vector3(0, 0, 0)
        motor.conferir_objeto(vetor)
        motor.aplicar_pose(vetor, pose)
        assert (vetor.x, vetor.y, vetor.z) == (10, -4, 3), (vetor.x, vetor.y, vetor.z)
        errado = pyray.Vector2(0, 0)
    for objeto in (errado, object(), (1, 2)):
        try:
            motor.conferir_objeto(objeto)
        except TypeError:
            continue
        raise AssertionError(f'{objeto!r} foi aceito')
    motor.encerrar()
    for nome in GANCHOS:
        assert getattr(pyray, nome) is originais[nome], nome
    print(f'RAYLIB SEM JANELA OK {dimensao} raylib {version("raylib")}', flush=True)


if __name__ == '__main__':
    main()
