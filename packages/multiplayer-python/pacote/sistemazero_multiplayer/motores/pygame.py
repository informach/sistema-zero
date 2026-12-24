"""pygame-ce (e a base do Pygame Zero, que roda em cima dele).

- O ponto seguro roda quando o jogo mostra o quadro (`pygame.display.flip` ou `update`): o
  quadro já desenhado recebe a camada da partida por cima e só então vai para a tela.
- O Sprite (ou Rect) ligado recebe a posição confirmada no centro do `rect`.
- As teclas vêm de `pygame.key.get_pressed()`: o laço do jogo continua lendo os eventos dele.
"""
import pygame

from . import TECLAS_DE_MOVIMENTO, Motor, cor_rgb

_INTERVALO = 1 / 60
_TECLAS = {
    'left': pygame.K_LEFT, 'right': pygame.K_RIGHT, 'up': pygame.K_UP, 'down': pygame.K_DOWN,
    'a': pygame.K_a, 'd': pygame.K_d, 'w': pygame.K_w, 's': pygame.K_s,
}
_ACOES = {' ': pygame.K_SPACE, 'e': pygame.K_e}


class MotorPygame(Motor):
    nome = 'python-pygame'

    def __init__(self):
        super().__init__()
        self._flip = None
        self._update = None
        self._ultimo = 0.0
        self._antes = set()
        self._fonte = None

    def instalar(self, partida):
        super().instalar(partida)
        # O jogo chama pygame.display.flip()/update() pelo módulo: o gancho vale para o programa
        # inteiro, inclusive para quem fez `from pygame import display` depois deste ponto.
        self._flip = pygame.display.flip
        self._update = pygame.display.update
        pygame.display.flip = self._mostrar_flip
        pygame.display.update = self._mostrar_update

    def _mostrar_flip(self):
        self._antes_de_mostrar()
        return self._flip()

    def _mostrar_update(self, *argumentos, **nomeados):
        self._antes_de_mostrar()
        return self._update(*argumentos, **nomeados)

    def _antes_de_mostrar(self):
        import time
        agora = time.monotonic()
        if agora - self._ultimo >= _INTERVALO:
            self._ultimo = agora
            self.rodar_ponto_seguro()
        superficie = pygame.display.get_surface()
        if superficie is not None:
            self.desenhar(superficie)

    def encerrar(self):
        if self._flip is not None:
            pygame.display.flip = self._flip
            pygame.display.update = self._update

    # ---------------------------------------------------------------- objetos
    def conferir_objeto(self, objeto):
        if isinstance(objeto, (pygame.Rect, pygame.FRect)):
            return
        if isinstance(objeto, pygame.sprite.Sprite) and isinstance(getattr(objeto, 'rect', None),
                                                                     (pygame.Rect, pygame.FRect)):
            return
        raise TypeError('Escolha um Sprite (com rect) ou um Rect desta execução para participar da partida.')

    def _tamanho_da_tela(self):
        superficie = pygame.display.get_surface()
        return superficie.get_size() if superficie is not None else (0, 0)

    def aplicar_pose(self, objeto, pose):
        largura, altura = self._tamanho_da_tela()
        retangulo = objeto if isinstance(objeto, (pygame.Rect, pygame.FRect)) else objeto.rect
        retangulo.center = (round(largura / 2 + pose['x']), round(altura / 2 + pose['y']))

    def direcao(self):
        apertadas = pygame.key.get_pressed()
        x = y = 0
        for nome, tecla in _TECLAS.items():
            if apertadas[tecla]:
                x += TECLAS_DE_MOVIMENTO[nome][0]
                y += TECLAS_DE_MOVIMENTO[nome][1]
        return x, y

    def teclas_de_acao(self):
        apertadas = pygame.key.get_pressed()
        agora = {nome for nome, tecla in _ACOES.items() if apertadas[tecla]}
        novas = sorted(agora - self._antes)
        self._antes = agora
        return novas

    # ----------------------------------------------------------------- camada
    def desenhar(self, superficie):
        largura, altura = superficie.get_size()
        escala = self.partida.apresentacao['unitsPerKernelUnit']
        for item in self.partida.camada():
            x = largura / 2 + item['pose']['x']
            y = altura / 2 + item['pose']['y']
            forma = item['forma'] or {'shape': 'circle', 'halfWidth': 0.5, 'halfHeight': 0.5}
            meia_l = forma['halfWidth'] * escala
            meia_a = forma['halfHeight'] * escala
            cor = cor_rgb(item['cor'])
            if forma['shape'] == 'box':
                pygame.draw.rect(superficie, cor, pygame.Rect(round(x - meia_l), round(y - meia_a),
                                                              round(meia_l * 2), round(meia_a * 2)))
            else:
                pygame.draw.circle(superficie, cor, (round(x), round(y)), max(2, round(meia_l)))
            if item['propria']:
                pygame.draw.circle(superficie, (250, 204, 21), (round(x), round(y)),
                                   max(4, round(max(meia_l, meia_a)) + 4), 2)
        if self._fonte is None:
            if not pygame.font.get_init():
                pygame.font.init()
            self._fonte = pygame.font.Font(None, 20)
        texto = self._fonte.render(self.partida.letreiro(), True, (255, 255, 255), (17, 24, 39))
        superficie.blit(texto, (6, 6))
