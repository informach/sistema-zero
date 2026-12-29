"""As portas dos cinco motores: onde a partida encosta no Turtle, Pygame Zero, pygame-ce e Raylib.

Cada motor faz cinco coisas, sempre com os objetos de verdade da biblioteca gráfica:
- chama o ponto seguro da partida entre um quadro e outro (nunca no meio do programa);
- confere se um objeto é mesmo do motor (tartaruga, Actor, Sprite/Rect, Vector2/Rectangle/Vector3);
- escreve a posição confirmada no objeto ligado;
- lê as setas/WASD e as teclas de ação (Espaço e E) quando os controles estão ligados;
- desenha a camada da partida: o que nenhum objeto do jogo representa e a linha da sala.
"""
import math
import time

from ..partida import FimDaPartida

TECLAS_DE_MOVIMENTO = {
    'left': (-1, 0), 'right': (1, 0), 'up': (0, 1), 'down': (0, -1),
    'a': (-1, 0), 'd': (1, 0), 'w': (0, 1), 's': (0, -1),
}
TECLAS_DE_ACAO = (' ', 'e')


def angulo(pose):
    """O giro do kernel (quatérnio z/w) em graus, anti-horário, de -180 a 180."""
    if pose['qz'] == 0:
        return 0.0
    graus = 2 * math.atan2(pose['qz'], pose['qw']) * 180 / math.pi
    return round((((graus + 180) % 360) + 360) % 360 - 180, 2) + 0.0


def cor_rgb(texto):
    return tuple(int(texto[i:i + 2], 16) for i in (1, 3, 5))


class Motor:
    """A base comum. `fim` guarda por que a partida acabou; `erro`, o erro do programa."""

    nome = ''
    dimensao = '2d'

    def __init__(self):
        self.partida = None
        self.fim = None
        self.erro = None
        self._seguido = None

    def instalar(self, partida):
        self.partida = partida

    def rodar_ponto_seguro(self):
        """Lê a sala e roda os eventos. FimDaPartida e erros do programa sobem para o motor."""
        self.partida.ponto_seguro(time.monotonic())

    def seguir(self, objeto):
        self._seguido = objeto

    def depois_do_programa(self):
        """O que o motor faz quando o programa termina (o Turtle segue com a janela aberta)."""
        return None

    def encerrar(self):
        return None

    def conferir_objeto(self, objeto):
        raise NotImplementedError

    def aplicar_pose(self, objeto, pose):
        raise NotImplementedError

    def direcao(self):
        raise NotImplementedError

    def teclas_de_acao(self):
        raise NotImplementedError


def escolher_motor(nome):
    """A porta do motor que o projeto usa (o mesmo do Estúdio)."""
    if nome == 'python-turtle':
        from .turtle import MotorTurtle
        return MotorTurtle()
    if nome == 'python-pgzero':
        from .pgzero import MotorPgzero
        return MotorPgzero()
    if nome == 'python-pygame':
        from .pygame import MotorPygame
        return MotorPygame()
    if nome in ('python-raylib-2d', 'python-raylib-3d'):
        from .raylib import MotorRaylib
        return MotorRaylib('3d' if nome == 'python-raylib-3d' else '2d')
    raise ValueError(nome)


__all__ = ['FimDaPartida', 'Motor', 'TECLAS_DE_ACAO', 'TECLAS_DE_MOVIMENTO', 'angulo', 'cor_rgb',
           'escolher_motor']
