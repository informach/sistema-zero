"""Turtle (biblioteca padrão do Python, com Tk).

- O ponto seguro roda num `ontimer` da tela, 30 vezes por segundo, entre os desenhos do programa.
- A tartaruga ligada vai para a posição confirmada com `teleport` (sem riscar) e o giro do kernel.
- As teclas são lidas pelo Tk com `add='+'`: as teclas que o programa já usa continuam dele.
- A camada da partida são itens do próprio canvas do Turtle, com a marca `sz-partida`.
"""
import turtle

from . import TECLAS_DE_MOVIMENTO, FimDaPartida, Motor, angulo

_INTERVALO_MS = 33
_MARCA = 'sz-partida'
_NOMES = {'Left': 'left', 'Right': 'right', 'Up': 'up', 'Down': 'down', 'space': ' '}


class MotorTurtle(Motor):
    nome = 'python-turtle'

    def __init__(self):
        super().__init__()
        self._tela = None
        self._canvas = None
        self._presas = set()
        self._apertadas = []
        self._ultimas = {}
        self._desenho = None
        self._ligado = False

    def instalar(self, partida):
        super().instalar(partida)
        self._tela = turtle.Screen()
        self._canvas = self._tela.getcanvas()
        raiz = self._canvas.winfo_toplevel()
        raiz.bind_all('<KeyPress>', self._apertou, add='+')
        raiz.bind_all('<KeyRelease>', self._soltou, add='+')
        self._ligado = True
        self._tela.ontimer(self._tique, _INTERVALO_MS)

    def _tecla(self, evento):
        return _NOMES.get(evento.keysym, evento.keysym.lower() if len(evento.keysym) == 1 else None)

    def _apertou(self, evento):
        tecla = self._tecla(evento)
        if tecla is None:
            return
        if tecla not in self._presas and tecla in (' ', 'e'):
            self._apertadas.append(tecla)
        self._presas.add(tecla)

    def _soltou(self, evento):
        self._presas.discard(self._tecla(evento))

    def _tique(self):
        if not self._ligado:
            return
        try:
            self.rodar_ponto_seguro()
            self._desenhar()
        except FimDaPartida as fim:
            self.fim = fim
            self.encerrar()
            return
        except Exception as erro:  # noqa: BLE001 - o Tk engoliria o erro do programa
            self.erro = erro
            self.encerrar()
            return
        self._tela.ontimer(self._tique, _INTERVALO_MS)

    def encerrar(self):
        if not self._ligado:
            return
        self._ligado = False
        try:
            self._tela.bye()
        except (turtle.Terminator, Exception):  # noqa: BLE001 - a janela pode já ter fechado
            pass

    def _janela_aberta(self):
        try:
            return bool(self._canvas.winfo_exists())
        except Exception:  # noqa: BLE001 - o Tk já destruiu a janela (tkinter.TclError)
            return False

    def depois_do_programa(self):
        """Um programa Turtle que termina sem turtle.done() continua na partida até fechar a janela."""
        if self._ligado and self._janela_aberta():
            self._tela.mainloop()

    # ---------------------------------------------------------------- objetos
    def conferir_objeto(self, objeto):
        if not isinstance(objeto, turtle.RawTurtle):
            raise TypeError('Escolha uma tartaruga desta execução para participar da partida.')

    def aplicar_pose(self, objeto, pose):
        alvo = (round(pose['x'], 2), round(pose['y'], 2), angulo(pose))
        if self._ultimas.get(id(objeto)) == alvo:
            return
        self._ultimas[id(objeto)] = alvo
        velocidade = objeto.speed()
        objeto.speed(0)
        try:
            objeto.teleport(alvo[0], alvo[1])
            objeto.setheading(alvo[2])
        finally:
            objeto.speed(velocidade)

    def direcao(self):
        x = sum(TECLAS_DE_MOVIMENTO[t][0] for t in self._presas if t in TECLAS_DE_MOVIMENTO)
        y = sum(TECLAS_DE_MOVIMENTO[t][1] for t in self._presas if t in TECLAS_DE_MOVIMENTO)
        return x, y

    def teclas_de_acao(self):
        apertadas, self._apertadas = self._apertadas, []
        return apertadas

    # ----------------------------------------------------------------- camada
    def _desenhar(self):
        itens = self.partida.camada()
        letreiro = self.partida.letreiro()
        assinatura = repr((itens, letreiro))
        canvas = self._canvas
        if assinatura == self._desenho and canvas.find_withtag(_MARCA):
            canvas.tag_raise(_MARCA)
            return
        self._desenho = assinatura
        canvas.delete(_MARCA)
        escala_x, escala_y = self._tela.xscale, self._tela.yscale
        for item in itens:
            x = item['pose']['x'] * escala_x
            y = -item['pose']['y'] * escala_y
            raio = max(2, (item['tamanho'] or 10) / 2)
            if item['papel'] == 'turtle':
                canvas.create_polygon(x + raio, y, x - raio, y - raio * 0.7, x - raio * 0.5, y,
                                      x - raio, y + raio * 0.7, fill=item['cor'], outline='#1f2937',
                                      tags=_MARCA)
            else:
                canvas.create_oval(x - raio, y - raio, x + raio, y + raio, fill=item['cor'],
                                   outline='', tags=_MARCA)
            if item['propria']:
                canvas.create_oval(x - raio - 3, y - raio - 3, x + raio + 3, y + raio + 3,
                                   outline='#facc15', width=2, tags=_MARCA)
        largura = self._tela.window_width()
        altura = self._tela.window_height()
        canvas.create_text(-largura / 2 + 8, -altura / 2 + 8, text=letreiro, anchor='nw',
                           fill='#111827', font=('Arial', 11, 'bold'), tags=_MARCA)
