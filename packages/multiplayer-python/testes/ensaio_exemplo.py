"""MP-51: quem joga os exemplos de referência no pacote local, no lugar das mãos da criança.

Só existe no ambiente do ensaio (`scripts/test-local-multiplayer.ts --exemplos`): um `.pth` no
venv importa este módulo antes de qualquer programa, e ele só faz algo com a variável
`SZ_ENSAIO_EXEMPLO` (o plano do exemplo, em JSON). O pacote baixado não muda.

O que é de mentira: ninguém aperta teclas. O resto é o de verdade:

- As SETAS: a direção entra onde o motor lê as setas (`direcao()` da porta do motor). A partida
  só a manda para a sala se o programa da criança pediu os controles do próprio personagem
  (`sz.use_player_controls`), como com as setas de verdade.
- As TECLAS do exemplo (1, 2, 3, Espaço, S, L) entram pela biblioteca gráfica, onde o programa
  da criança e a porta do motor as leem, como uma tecla de verdade chega aos dois: evento
  `KEYDOWN` e `key.get_pressed` do pygame (pygame-ce e Pygame Zero), `is_key_pressed` do pyray
  (Raylib) e, no Turtle, o `onkey` da tela (chamado pelo relógio do Tk) e o ouvinte de teclas da
  porta. Quem pede a jogada à sala é o código do exemplo ou, no Espaço, os controles do
  personagem (a primeira ação sem valores), como no navegador.
- O que se confere é o que a sala confirmou, lido da vista da partida (`vista.atual`).

No fim, cada computador imprime `RELATORIO {...}` com o que viu e fecha o jogo.
"""
import importlib.abc
import importlib.machinery
import json
import math
import os
import sys
import time

_PLANO = os.environ.get('SZ_ENSAIO_EXEMPLO')
_LIMITE = 100.0
# A equipe de cada vaga no híbrido (0 = a primeira, 1 = a segunda), como no executor do catálogo.
_ESCOLHA = {1: 0, 2: 1, 3: 1, 4: 0}


def _ler_plano():
    with open(_PLANO, encoding='utf-8') as arquivo:
        return json.load(arquivo)


class _Teclas:
    """Aperta uma tecla do exemplo pela biblioteca gráfica do motor (sem foco de janela)."""

    def __init__(self, motor, partida):
        self.motor = motor
        self.partida = partida
        self.pendentes = set()
        self.raylib = None
        self.turtle_ouvintes = {}
        self.fechar_turtle = False
        if motor in ('python-pygame', 'python-pgzero'):
            import pygame
            pendentes = self.pendentes
            apertadas = pygame.key.get_pressed

            class _Apertadas:
                def __init__(self, reais):
                    self.reais = reais

                def __getitem__(self, tecla):
                    return tecla in pendentes or self.reais[tecla]

                def __len__(self):
                    return len(self.reais)

            def get_pressed():
                return _Apertadas(apertadas())

            pygame.key.get_pressed = get_pressed
        elif motor in ('python-raylib-2d', 'python-raylib-3d'):
            import pyray
            self.raylib = pyray
            original = pyray.is_key_pressed

            def is_key_pressed(tecla):
                return tecla in self.pendentes or original(tecla)

            pyray.is_key_pressed = is_key_pressed
            self.fechar_raylib = False
            fechar = pyray.window_should_close

            def window_should_close():
                return self.fechar_raylib or fechar()

            pyray.window_should_close = window_should_close
        elif motor == 'python-turtle':
            import turtle
            ouvintes = self.turtle_ouvintes
            original = turtle.TurtleScreen.onkey

            def onkey(tela, funcao, tecla):
                ouvintes[tecla] = funcao
                return original(tela, funcao, tecla)

            turtle.TurtleScreen.onkey = onkey
            turtle.TurtleScreen.onkeyrelease = onkey

    def _codigo(self, nome):
        if self.raylib is not None:
            chave = self.raylib.KeyboardKey
            return {'1': chave.KEY_ONE, '2': chave.KEY_TWO, '3': chave.KEY_THREE,
                    'espaco': chave.KEY_SPACE, 's': chave.KEY_S, 'l': chave.KEY_L}[nome]
        import pygame
        return {'1': pygame.K_1, '2': pygame.K_2, '3': pygame.K_3, 'espaco': pygame.K_SPACE,
                's': pygame.K_s, 'l': pygame.K_l}[nome]

    def depois_do_ponto(self):
        """Fora do ponto seguro e de qualquer `update()`: a janela do Turtle fecha (como o X)."""
        if self.fechar_turtle:
            import turtle
            self.fechar_turtle = False
            turtle.Screen().ontimer(turtle.bye, 1)

    def novo_quadro(self):
        """Uma tecla do Raylib e do pygame fica apertada durante um ponto seguro."""
        self.pendentes.clear()

    def apertar(self, nome):
        if self.motor == 'python-turtle':
            import turtle
            tecla = {'espaco': 'space'}.get(nome, nome)
            funcao = self.turtle_ouvintes.get(tecla)
            if funcao is not None:
                # Como uma tecla de verdade: o Tk chama o ouvinte fora do ponto seguro.
                turtle.Screen().ontimer(funcao, 1)
            # A mesma tecla chega à porta do motor (os botões do controle do personagem).
            porta = self.partida._motor
            evento = type('Tecla', (), {'keysym': tecla})()
            porta._apertou(evento)
            porta._soltou(evento)
            return True
        if self.raylib is not None:
            self.pendentes.add(self._codigo(nome))
            return True
        import pygame
        codigo = self._codigo(nome)
        self.pendentes.add(codigo)
        caractere = {'espaco': ' '}.get(nome, nome)
        pygame.event.post(pygame.event.Event(pygame.KEYDOWN, key=codigo, mod=0,
                                             unicode=caractere, scancode=0))
        pygame.event.post(pygame.event.Event(pygame.KEYUP, key=codigo, mod=0,
                                             unicode=caractere, scancode=0))
        return True

    def fechar(self, motor_da_partida):
        if self.motor == 'python-turtle':
            # A partida para de usar a tela (o próximo tique da porta não faz nada). A janela fecha
            # só depois deste ponto seguro (`depois_do_ponto`): um `ontimer` dispara dentro do
            # `update()` do Tk, e fechar no meio do desenho das tartarugas derruba o tique.
            motor_da_partida._ligado = False
            self.fechar_turtle = True
        elif self.raylib is not None:
            self.fechar_raylib = True
        else:
            import pygame
            pygame.event.post(pygame.event.Event(pygame.QUIT))


class Jogador:
    """O roteiro de UM computador: a vaga dele, o plano do exemplo e o estado confirmado."""

    def __init__(self, partida, plano):
        self.partida = partida
        self.plano = plano
        self.teclas = _Teclas(plano['motor'], partida)
        self.direcao = (0, 0)
        self.inicio = None
        self.origens = {}
        self.movidos = set()
        self.vezes = set()
        self.aquecido = False
        self.visitados = 0
        self.esperar_ate = 0.0
        self.apertos = []
        self.fim_visto = None
        self.relatou = False
        self.total_antes = None
        motor = partida._motor
        motor.direcao = lambda: self.direcao

    # ------------------------------------------------------------- leitura
    def publico(self):
        return self.partida.vista.atual['publicState']

    def herois(self):
        return {e['ownerSlot']: e['position'] for e in self.publico()['entities']
                if e['playerBinding'] and e['ownerSlot']}

    def plano_xy(self, posicao):
        return (posicao[0], posicao[2]) if self.plano['dimensao'] == '3d' else (posicao[0], posicao[1])

    def valor(self, campo):
        for item in self.publico()['globals']:
            if item['fieldId'] == campo:
                return item['value']
        return None

    def resumo(self):
        publico = self.publico()
        return {
            'tick': publico['tick'],
            'fase': publico['phaseId'],
            'terminou': publico['finished'],
            'vencedor': publico['winner'],
            'vez': publico['currentPlayer'],
            'globais': {g['fieldId']: g['value'] for g in publico['globals']},
            'equipes': {t['teamId']: t['score'] for t in publico['teams']},
            'metas': {o['objectiveId']: [o['progress'], o['completed']] for o in publico['objectives']},
            'pontos': {str(e['ownerSlot']): {f['fieldId']: f['value'] for f in e['fields']}
                       for e in publico['entities'] if e['playerBinding'] and e['ownerSlot']},
        }

    # ------------------------------------------------------------- ações
    def andar_ate(self, alvo, tolerancia):
        """Direção das setas até o alvo (do kernel). Devolve True quando chegou."""
        eu = self.partida.vaga
        heroi = self.herois().get(eu)
        if heroi is None:
            self.direcao = (0, 0)
            return False
        x, y = self.plano_xy(heroi)
        tx, ty = self.plano_xy(alvo)
        dx, dy = tx - x, ty - y
        distancia = math.hypot(dx, dy)
        if distancia <= tolerancia:
            self.direcao = (0, 0)
            return True
        escala = 1.0 if distancia > 3 * tolerancia else 0.5
        ux, uy = round(dx / distancia * escala, 1) + 0, round(dy / distancia * escala, 1) + 0
        # Setas na tela: para cima é +y no plano e para a frente (−z) no 3D.
        self.direcao = (ux, -uy) if self.plano['dimensao'] == '3d' else (ux, uy)
        return False

    def apertar(self, nome, agora, espera=0.6):
        if agora < self.esperar_ate:
            return False
        self.teclas.apertar(nome)
        self.apertos.append(nome)
        self.esperar_ate = agora + espera
        return True

    # ------------------------------------------------------------- passo
    def passo(self, agora):
        if self.relatou:
            return
        self.teclas.novo_quadro()
        if self.inicio is None:
            self.inicio = agora
        if not self.partida._comecou:
            return
        herois = self.herois()
        for vaga, posicao in herois.items():
            atual = self.plano_xy(posicao)
            # A origem é onde o personagem nasce (do plano), e não onde este computador o viu
            # primeiro: quem abre a janela atrasado ainda vê quem andou antes (nos turnos a vez
            # passa em segundos, e o Jogador 1 anda antes de o mais lento abrir).
            inicio = self.plano.get('inicios', {}).get(str(vaga))
            origem = self.origens.setdefault(
                vaga, atual if inicio is None else self.plano_xy(inicio))
            if abs(atual[0] - origem[0]) + abs(atual[1] - origem[1]) > 0.3:
                self.movidos.add(vaga)
        publico = self.publico()
        if publico['currentPlayer'] is not None:
            self.vezes.add(publico['currentPlayer'])
        if publico['finished']:
            self.direcao = (0, 0)
            if self.fim_visto is None:
                self.fim_visto = agora
            if agora - self.fim_visto > 1.5:
                self.relatar(True)
            return
        if agora - self.inicio > _LIMITE:
            self.relatar(False)
            return
        eu = self.partida.vaga
        por_vez = publico['mode'] == 'turn-based'
        minha_vez = not por_vez or publico['currentPlayer'] == eu
        if not self.aquecido:
            # Primeiro cada um anda um pouco para fora, para o lado do seu canto (na sua vez, nos
            # turnos), longe dos itens, da bandeira e da chegada: a seta fica apertada até a sala
            # mostrar o personagem andando.
            if not minha_vez:
                return
            if eu in self.movidos:
                self.direcao = (0, 0)
                self.aquecido = True
            elif eu in self.origens:
                self.direcao = (1 if self.origens[eu][0] > 0 else -1, 0)
            return
        # Fora dos turnos, o jogo do exemplo só começa quando este computador viu todos andarem.
        if not por_vez and not set(publico['players']) <= self.movidos:
            self.direcao = (0, 0)
            return
        getattr(self, '_' + self.plano['tipo'])(agora, eu, publico)

    def _cooperacao(self, agora, eu, publico):
        jogadores = len(publico['players'])
        meus = [item for i, item in enumerate(self.plano['itens']) if i % jogadores == eu - 1]
        if self.visitados < len(meus):
            if self.andar_ate(meus[self.visitados], self.plano['alcance'] * 0.5):
                self.visitados += 1
        else:
            self.direcao = (0, 0)

    def _desenho(self, agora, eu, publico):
        # Anda um pouco e marca: cada ponto nasce onde a tartaruga está.
        if agora < self.esperar_ate:
            return
        if self.direcao != (0, 0):
            self.direcao = (0, 0)
            self.apertar('espaco', agora, 0.8)
            return
        self.direcao = (1 if self.visitados % 2 else -1, 1)
        self.visitados += 1
        self.esperar_ate = agora + 0.25

    def _turnos(self, agora, eu, publico):
        self.direcao = (0, 0)
        if publico['currentPlayer'] != eu:
            return
        self.apertar('1', agora, 0.8)

    def _bandeira(self, agora, eu, publico):
        if eu == 1:
            # Longe da bandeira: a sala recusa.
            if not self.apertos:
                self.apertar('espaco', agora)
            return
        if eu != 2:
            return
        if self.andar_ate(self.plano['bandeira'], self.plano['alcance'] * 0.6):
            self.apertar('espaco', agora)

    def _corrida(self, agora, eu, publico):
        if eu == 2:
            self.andar_ate(self.plano['chegada'], self.plano['alcance'] * 0.5)

    def _pontos(self, vaga):
        for entidade in self.publico()['entities']:
            if entidade['playerBinding'] and entidade['ownerSlot'] == vaga:
                for campo in entidade['fields']:
                    if campo['fieldId'] == 'pontos':
                        return campo['value']
        return 0

    def _coleta(self, agora, eu, publico):
        itens = self.plano['itens']
        if eu == 1 and self._pontos(2) < 1:
            # O Jogador 2 pega o dele primeiro; depois o 1 junta os que dão a vitória.
            self.direcao = (0, 0)
            return
        rota = {1: [itens[0], *itens[2:]][:self.plano['paraVencer']], 2: [itens[1]]}.get(eu, [])
        if self.visitados < len(rota):
            if self.andar_ate(rota[self.visitados], self.plano['alcance'] * 0.5):
                self.visitados += 1
        else:
            self.direcao = (0, 0)

    def _hibrido(self, agora, eu, publico):
        fase = publico['phaseId']
        if fase == 'juntos':
            # Cada um abre um baú: chega perto e aperta o número dele (a referência do baú).
            baus = self.plano['baus']
            if eu - 1 < len(baus):
                if self.andar_ate(baus[eu - 1], self.plano['alcance'] * 0.6):
                    self.apertar(str(eu), agora, 1.0)
            else:
                self.direcao = (0, 0)
        elif fase == 'vez':
            self.direcao = (0, 0)
            if publico['currentPlayer'] == eu:
                self.apertar('s' if _ESCOLHA[eu] == 0 else 'l', agora, 1.0)
        else:
            # A disputa: o jogador 2 (da segunda equipe) junta as estrelas.
            estrelas = self.plano['estrelas'][:self.plano['paraVencer']]
            if eu == 2 and self.visitados < len(estrelas):
                if self.andar_ate(estrelas[self.visitados], self.plano['alcance'] * 0.5):
                    self.visitados += 1
            else:
                self.direcao = (0, 0)

    # ------------------------------------------------------------- fim
    def relatar(self, ok):
        self.relatou = True
        self.direcao = (0, 0)
        dados = {
            'ok': ok,
            'exemplo': self.plano['id'],
            'vaga': self.partida.vaga,
            'jogadores': len(self.publico()['players']),
            'comecou': 1 if self.partida._comecou else 0,
            'movidos': sorted(self.movidos),
            'vezes': sorted(self.vezes),
            'contador': None,
            'apertos': self.apertos,
            'final': self.resumo(),
        }
        print('RELATORIO ' + json.dumps(dados, ensure_ascii=False), flush=True)
        self.teclas.fechar(self.partida._motor)


def _instalar(modulo):
    """Envolve a Partida: o roteiro roda no ponto seguro, antes da partida ler as setas."""
    Partida = modulo.Partida
    iniciar = Partida.__init__
    ponto_seguro = Partida.ponto_seguro
    plano = _ler_plano()

    def __init__(self, *args, **kwargs):
        iniciar(self, *args, **kwargs)
        self._ensaio_exemplo = Jogador(self, plano)

    def ponto(self, agora):
        jogador = getattr(self, '_ensaio_exemplo', None)
        if jogador is not None:
            jogador.passo(agora)
        try:
            return ponto_seguro(self, agora)
        finally:
            if jogador is not None:
                jogador.teclas.depois_do_ponto()

    Partida.__init__ = __init__
    Partida.ponto_seguro = ponto


class _Carregador(importlib.abc.Loader):
    def __init__(self, original):
        self.original = original

    def create_module(self, spec):
        return self.original.create_module(spec)

    def exec_module(self, modulo):
        self.original.exec_module(modulo)
        _instalar(modulo)


class _Buscador(importlib.abc.MetaPathFinder):
    def find_spec(self, nome, caminho, alvo=None):
        if nome != 'sistemazero_multiplayer.partida':
            return None
        spec = importlib.machinery.PathFinder.find_spec(nome, caminho)
        if spec is None or spec.loader is None:
            return None
        spec.loader = _Carregador(spec.loader)
        return spec


if _PLANO:
    sys.meta_path.insert(0, _Buscador())
