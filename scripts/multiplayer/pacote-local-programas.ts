/**
 * MP-49: os programas dos ensaios do pacote local, um por motor. Cada um é um jogo comum da
 * criança (depois das regras em `sz.rules.*`): cria um personagem por jogador com os objetos de
 * verdade do motor, liga cada um com `sz.bind_player`, usa `sz.use_player_controls` no seu e,
 * durante a partida, pede ações com `sz.request_action`/`sz.submit_turn`.
 *
 * O que é de mentira aqui: ninguém aperta teclas. No Turtle, o ensaio gera as setas no próprio Tk
 * (`event_generate`, a mesma ligação das teclas reais) por um segundo e o relatório diz se o
 * personagem andou por elas (sem foco de janela, como num CI sem gerenciador de janelas, o Tk não
 * entrega a tecla); depois, e nos outros motores, o personagem anda pela ação `move` que o programa
 * pede. No fim, cada computador imprime uma linha `RELATORIO {...}` com o que viu e fecha a janela.
 */
import type { PythonMultiplayerEngineId } from '../../packages/studio/src/export/pythonMultiplayerLocal'
import type { Modo } from './pacote-local'

interface Acoes {
  mover: number[] | null
  parar: number[] | null
  passar: string
  acao: string
  contador: string | null
}

function acoesDoMotor(motor: PythonMultiplayerEngineId, modo: Modo): Acoes {
  if (motor === 'python-raylib-3d')
    return { mover: [1, 0, 0], parar: [0, 0, 0], passar: 'pass', acao: 'restock', contador: null }
  if (motor === 'python-turtle')
    return {
      mover: [1, 0],
      parar: [0, 0],
      passar: 'passar',
      acao: 'marcar',
      contador: modo === 'cooperative' ? 'contador' : null,
    }
  return { mover: [1, 0], parar: [0, 0], passar: 'passar', acao: 'turbo', contador: null }
}

/** O passo comum do ensaio, chamado uma vez por quadro com a posição de cada objeto ligado. */
function passoComum(motor: PythonMultiplayerEngineId, modo: Modo) {
  const a = acoesDoMotor(motor, modo)
  return `
import json
import os
import time

MODO = ${JSON.stringify(modo)}
MOVER = ${a.mover ? JSON.stringify(a.mover) : 'None'}
PARAR = ${a.parar ? JSON.stringify(a.parar) : 'None'}
PASSAR = ${JSON.stringify(a.passar)}
ACAO = ${JSON.stringify(a.acao)}
CONTADOR = ${a.contador ? JSON.stringify(a.contador) : 'None'}
# SZ_ENSAIO_DURACAO: o ensaio segue pelo menos estes segundos (a rede de casa derruba e devolve um
# computador no meio). SZ_ENSAIO_QUADROS: a pasta onde a janela guarda um quadro (Raylib no Mac).
DURACAO = float(os.environ.get('SZ_ENSAIO_DURACAO', '0'))
QUADROS = os.environ.get('SZ_ENSAIO_QUADROS')
LIMITE = 90 + DURACAO
ensaio = {'quadro': 0, 'comecou': 0, 'movidos': set(), 'vezes': set(), 'pronto': None,
          'minha_vez_desde': None, 'inicio': None, 'parou': False, 'entrou': 0, 'passou': False, 'teclado': None,
          'capturado': None}
objetos = {}
origens = {}


@sz.when_started()
def comecou():
    ensaio['comecou'] += 1


@sz.when_player_joined()
def entrou():
    ensaio['entrou'] += 1


def ligar_todos(criar, posicao):
    for jogador in sz.for_each_player():
        objeto = criar(jogador)
        sz.bind_player(objeto, jogador)
        objetos[jogador] = objeto
        origens[jogador] = posicao(objeto)
        if jogador == sz.my_player():
            sz.use_player_controls(objeto)


def relatorio(ok):
    dados = {
        'ok': ok,
        'vaga': sz.my_player(),
        'jogadores': sz.player_count(),
        'comecou': ensaio['comecou'],
        'movidos': sorted(ensaio['movidos']),
        'vezes': sorted(ensaio['vezes']),
        'contador': sz.shared_value(CONTADOR) if CONTADOR else None,
        'quadros': ensaio['quadro'],
        'teclado': ensaio['teclado'],
        'capturado': ensaio['capturado'],
    }
    print('RELATORIO ' + json.dumps(dados), flush=True)


def passo_do_ensaio(posicao):
    """Devolve True quando o ensaio terminou neste computador."""
    agora = time.monotonic()
    if ensaio['inicio'] is None:
        ensaio['inicio'] = agora
    ensaio['quadro'] += 1
    quadro = ensaio['quadro']
    eu = sz.my_player()
    for jogador, objeto in objetos.items():
        x, y = posicao(objeto)[:2]
        x0, y0 = origens[jogador][:2]
        if abs(x - x0) + abs(y - y0) > 0.5:
            ensaio['movidos'].add(jogador)
    vez = sz.current_player()
    if vez is not None:
        ensaio['vezes'].add(vez)
    minha_vez = MODO != 'turn-based' or sz.is_my_turn()
    if (MOVER is not None and minha_vez and eu not in ensaio['movidos'] and quadro > 40 and
            quadro % 10 == 1):
        sz.request_action('move', MOVER)
    if MOVER is not None and eu in ensaio['movidos'] and not ensaio['parou']:
        ensaio['parou'] = True
        sz.request_action('move', PARAR)
    # As ações de quem chega no mesmo tick disputam a mesma revisão: a do segundo é recusada
    # pelo kernel. O jogo pede de novo até o placar compartilhado chegar lá.
    if quadro == 20 or (CONTADOR is not None and quadro % 15 == 0 and sz.shared_value(CONTADOR) < len(objetos)):
        sz.request_action(ACAO, [])
    # Passar a vez uma vez só: depois, o prazo da vez (o fim de vez que a sala manda ao kernel)
    # leva a vez adiante. A regra da fixture decide para quem vai a vez passada.
    # O robô pode mover e devolver a vez em dois quadros, antes que outro cliente
    # desenhe o primeiro. Simule o tempo de uma jogada sem bloquear a rede nem o desenho.
    if MODO == 'turn-based' and not ensaio['passou']:
        if not minha_vez:
            ensaio['minha_vez_desde'] = None
        elif ensaio['minha_vez_desde'] is None:
            ensaio['minha_vez_desde'] = agora
        elif eu in ensaio['movidos'] and agora - ensaio['minha_vez_desde'] >= 1:
            ensaio['passou'] = True
            sz.submit_turn(PASSAR, [])
    # Todos os que entraram na rodada (quatro na rede de casa, dois na sala do Mac).
    todos = set(objetos)
    pronto = (ensaio['movidos'] >= todos and
              (MODO != 'turn-based' or ensaio['vezes'] >= todos) and
              (CONTADOR is None or sz.shared_value(CONTADOR) >= len(todos)) and
              (QUADROS is None or ensaio['capturado'] is not None) and
              agora - ensaio['inicio'] >= DURACAO)
    if pronto and ensaio['pronto'] is None:
        ensaio['pronto'] = agora
    if ensaio['pronto'] is not None and agora - ensaio['pronto'] > 3:
        relatorio(True)
        return True
    if agora - ensaio['inicio'] > LIMITE:
        relatorio(False)
        return True
    return False
`
}

export function programaDoEnsaio(motor: PythonMultiplayerEngineId, modo: Modo): string {
  const comum = passoComum(motor, modo)
  switch (motor) {
    case 'python-turtle':
      return `import turtle
${comum}
tela = turtle.Screen()
tela.setup(640, 480)
tela.tracer(0)


def criar(jogador):
    tartaruga = turtle.Turtle()
    tartaruga.penup()
    return tartaruga


ligar_todos(criar, lambda t: t.pos())
teclado = {'segurando': False, 'moveu': False}


def quadro():
    eu = sz.my_player()
    # As setas de verdade do Tk (a mesma ligação que a biblioteca usa para o teclado), por um
    # segundo. Sem foco de janela (CI sem gerenciador de janelas), o Tk não entrega a tecla: o
    # relatório diz se andou pela seta, e o personagem anda depois pela ação 'move'.
    if ensaio['quadro'] == 5:
        tela.getcanvas().focus_force()
        tela.getcanvas().event_generate('<KeyPress-Right>')
        teclado['segurando'] = True
    if teclado['segurando'] and ensaio['quadro'] >= 35:
        tela.getcanvas().event_generate('<KeyRelease-Right>')
        teclado['segurando'] = False
        teclado['moveu'] = eu in ensaio['movidos']
        ensaio['teclado'] = teclado['moveu']
    tela.update()
    if passo_do_ensaio(lambda t: t.pos()):
        tela.bye()
        return
    tela.ontimer(quadro, 33)


tela.ontimer(quadro, 33)
turtle.done()
`
    case 'python-pgzero':
      return `import sys
import pgzrun
${comum}
WIDTH = 640
HEIGHT = 480
ligar_todos(lambda jogador: Actor('nave'), lambda a: a.pos)


def update():
    if passo_do_ensaio(lambda a: a.pos):
        sys.exit(0)


def draw():
    screen.fill((20, 24, 60))
    for nave in objetos.values():
        nave.draw()


pgzrun.go()
`
    case 'python-pygame':
      return `import pygame
${comum}
pygame.init()
janela = pygame.display.set_mode((640, 480))
relogio = pygame.time.Clock()
ligar_todos(lambda jogador: pygame.Rect(0, 0, 24, 24), lambda r: r.center)
rodando = True
while rodando:
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            rodando = False
    janela.fill((20, 24, 60))
    for retangulo in objetos.values():
        pygame.draw.rect(janela, (15, 118, 110), retangulo)
    pygame.display.flip()
    relogio.tick(60)
    if passo_do_ensaio(lambda r: r.center):
        rodando = False
pygame.quit()
`
    case 'python-raylib-2d':
      return `from pyray import *
${comum}
init_window(640, 480, "Ensaio")
set_target_fps(60)

def capturar():
    """Com SZ_ENSAIO_QUADROS: guarda o quadro da janela depois que todos andaram e conta os pixels
    do personagem (a cor que só o desenho da criança usa). Antes do end_drawing: o buffer de trás
    ainda tem o quadro inteiro."""
    if QUADROS is None or ensaio['capturado'] is not None or ensaio['quadro'] < 60:
        return
    if not ensaio['movidos'] >= set(objetos):
        return
    # O raylib junta os desenhos num lote e só manda ao OpenGL no end_drawing (ou no end_mode_3d):
    # sem descarregar o lote antes, a leitura da tela pegaria só o fundo (o 2D pegou).
    rl_draw_render_batch_active()
    imagem = load_image_from_screen()
    caminho = os.path.join(QUADROS, f'quadro-jogador-{sz.my_player()}.png')
    export_image(imagem, caminho)
    personagem = 0
    for y in range(0, imagem.height, 2):
        for x in range(0, imagem.width, 2):
            cor = get_image_color(imagem, x, y)
            if (cor.r, cor.g, cor.b) == (15, 118, 110):
                personagem += 1
    ensaio['capturado'] = {'arquivo': caminho, 'largura': imagem.width, 'altura': imagem.height,
                           'pixels_do_personagem': personagem, 'janela': bool(is_window_ready()) and
                           not is_window_hidden()}
    unload_image(imagem)

ligar_todos(lambda jogador: Vector2(0, 0), lambda v: (v.x, v.y))
while not window_should_close():
    begin_drawing()
    clear_background(Color(20, 24, 60, 255))
    for nave in objetos.values():
        draw_circle_v(nave, 12, Color(15, 118, 110, 255))
    capturar()
    end_drawing()
    if passo_do_ensaio(lambda v: (v.x, v.y)):
        break
close_window()
`
    case 'python-raylib-3d':
      return `from pyray import *
${comum}
init_window(640, 480, "Ensaio 3D")
camera = Camera3D(Vector3(0, 12, 14), Vector3(0, 0, 0), Vector3(0, 1, 0), 45, CAMERA_PERSPECTIVE)
set_target_fps(60)

def capturar():
    """Com SZ_ENSAIO_QUADROS: guarda o quadro da janela depois que todos andaram e conta os pixels
    do personagem (a cor que só o desenho da criança usa). Antes do end_drawing: o buffer de trás
    ainda tem o quadro inteiro."""
    if QUADROS is None or ensaio['capturado'] is not None or ensaio['quadro'] < 60:
        return
    if not ensaio['movidos'] >= set(objetos):
        return
    # O raylib junta os desenhos num lote e só manda ao OpenGL no end_drawing (ou no end_mode_3d):
    # sem descarregar o lote antes, a leitura da tela pegaria só o fundo (o 2D pegou).
    rl_draw_render_batch_active()
    imagem = load_image_from_screen()
    caminho = os.path.join(QUADROS, f'quadro-jogador-{sz.my_player()}.png')
    export_image(imagem, caminho)
    personagem = 0
    for y in range(0, imagem.height, 2):
        for x in range(0, imagem.width, 2):
            cor = get_image_color(imagem, x, y)
            if (cor.r, cor.g, cor.b) == (15, 118, 110):
                personagem += 1
    ensaio['capturado'] = {'arquivo': caminho, 'largura': imagem.width, 'altura': imagem.height,
                           'pixels_do_personagem': personagem, 'janela': bool(is_window_ready()) and
                           not is_window_hidden()}
    unload_image(imagem)

ligar_todos(lambda jogador: Vector3(0, 0, 0), lambda v: (v.x, v.z))
sz.follow_player(objetos[sz.my_player()])
while not window_should_close():
    begin_drawing()
    clear_background(RAYWHITE)
    begin_mode_3d(camera)
    draw_grid(20, 1)
    for heroi in objetos.values():
        draw_cube(heroi, 0.7, 1.5, 0.7, Color(15, 118, 110, 255))
    end_mode_3d()
    capturar()
    end_drawing()
    if passo_do_ensaio(lambda v: (v.x, v.z)):
        break
close_window()
`
  }
}
