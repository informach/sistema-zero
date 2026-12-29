"""Pygame Zero (pgzero 1.2.1 com pygame-ce).

O Pygame Zero só redesenha quando algo muda; um agendamento do relógio dele (`clock`) pede um
quadro 30 vezes por segundo, e o ponto seguro roda quando o quadro é mostrado, como no pygame-ce.
O Actor ligado recebe a posição confirmada (`pos`) e o giro do kernel (`angle`).
"""
import pgzero.actor
import pgzero.clock

from . import angulo
from .pygame import MotorPygame


class MotorPgzero(MotorPygame):
    nome = 'python-pgzero'

    def instalar(self, partida):
        super().instalar(partida)
        # O relógio do Pygame Zero guarda só uma referência fraca: o motor fica vivo com a partida.
        pgzero.clock.clock.schedule_interval(self._pedir_quadro, 1 / 30)

    def _pedir_quadro(self):
        # Só existir faz o Pygame Zero desenhar e mostrar o quadro (clock.fired).
        return None

    def encerrar(self):
        pgzero.clock.clock.unschedule(self._pedir_quadro)
        super().encerrar()

    def conferir_objeto(self, objeto):
        if not isinstance(objeto, pgzero.actor.Actor):
            raise TypeError('Escolha um Actor desta execução para participar da partida.')

    def aplicar_pose(self, objeto, pose):
        largura, altura = self._tamanho_da_tela()
        posicao = (largura / 2 + pose['x'], altura / 2 + pose['y'])
        giro = angulo(pose)
        if objeto.angle != giro:
            objeto.angle = giro
        if objeto.pos != posicao:
            objeto.pos = posicao
