/** Authored program, not a substitute SDK or a second game engine. */
export const PYTHON_AUTHORING_PROGRAM = `import turtle
import json

tela = turtle.Screen()
tela.setup(1280, 480)
tela.tracer(0)
herois = {}
recusou_outro = False

def fatos():
    print("MP_FACTS", json.dumps({"slot": sz.my_player(), "players": sz.player_count(),
        "refusedForeign": recusou_outro,
        "positions": {str(j): [t.xcor(), t.ycor()] for j, t in herois.items()}}), flush=True)

@sz.when_started()
def preparar():
    global recusou_outro
    cores = ["#ab1234", "#dc1255", "#1122aa", "#11aa22"]
    for jogador in sz.for_each_player():
        personagem = turtle.Turtle(shape="turtle")
        personagem.speed(0)
        personagem.penup()
        personagem.color(cores[jogador - 1])
        herois[jogador] = personagem
        sz.bind_player(personagem, jogador)
    try:
        sz.use_player_controls(herois[2])
    except Exception:
        recusou_outro = True
    sz.use_player_controls(herois[sz.my_player()])
    sz.follow_player(herois[sz.my_player()])
    fatos()

tela.onkey(fatos, "p")
tela.listen()
turtle.done()
`

/**
 * Pygame Zero (o mesmo programa autoral, com o Actor no lugar da tartaruga): cada pessoa da
 * partida ganha um Actor com uma imagem de cor própria (`images/naveN.png`, só do projeto da
 * criança), vinculado ao personagem confirmado. O jogo desenha os Actors no `draw()` como sempre;
 * os vinculados aparecem na camada da partida, na pose confirmada.
 */
export const PYTHON_PGZERO_AUTHORING_PROGRAM = `import pgzrun
import json

WIDTH = 640
HEIGHT = 480
TITLE = "Naves da família"
naves = {}
recusou_outro = False

def fatos():
    print("MP_FACTS", json.dumps({"slot": sz.my_player(), "players": sz.player_count(),
        "refusedForeign": recusou_outro,
        "positions": {str(j): [n.x, n.y] for j, n in naves.items()}}), flush=True)

@sz.when_started()
def preparar():
    global recusou_outro
    for jogador in sz.for_each_player():
        nave = Actor("nave" + str(jogador))
        naves[jogador] = nave
        sz.bind_player(nave, jogador)
    outro = 2 if sz.my_player() != 2 else 1
    try:
        sz.use_player_controls(naves[outro])
    except Exception:
        recusou_outro = True
    sz.use_player_controls(naves[sz.my_player()])
    fatos()

def draw():
    screen.fill((20, 24, 60))
    for nave in naves.values():
        nave.draw()

def on_key_down(key):
    if key == keys.P:
        fatos()

pgzrun.go()
`

/**
 * pygame-ce (MP-41, o mesmo programa autoral): cada pessoa da partida ganha um Sprite da criança,
 * uma Surface de cor própria (a mesma cor das naves do Pygame Zero), vinculado ao personagem
 * confirmado. O jogo desenha o grupo na tela dele, como sempre; o Sprite vinculado está na pose
 * confirmada, então a cor dele aparece nos pixels do jogo e nunca na camada da partida.
 */
export const PYTHON_PYGAME_AUTHORING_PROGRAM = `import json
import sys
import pygame

pygame.init()
tela = pygame.display.set_mode((640, 480))
pygame.display.set_caption("Naves da família")
cores = {1: (171, 18, 52), 2: (220, 18, 85), 3: (17, 34, 170), 4: (17, 170, 34)}
naves = {}
grupo = pygame.sprite.Group()
recusou_outro = False


class Nave(pygame.sprite.Sprite):
    def __init__(self, cor):
        super().__init__()
        self.image = pygame.Surface((24, 24))
        self.image.fill(cor)
        self.rect = self.image.get_rect(center=(320, 240))


def fatos():
    print("MP_FACTS", json.dumps({"slot": sz.my_player(), "players": sz.player_count(),
        "refusedForeign": recusou_outro,
        "positions": {str(j): list(n.rect.center) for j, n in naves.items()}}), flush=True)


@sz.when_started()
def preparar():
    global recusou_outro
    for jogador in sz.for_each_player():
        nave = Nave(cores[jogador])
        naves[jogador] = nave
        grupo.add(nave)
        sz.bind_player(nave, jogador)
    outro = 2 if sz.my_player() != 2 else 1
    try:
        sz.use_player_controls(naves[outro])
    except Exception:
        recusou_outro = True
    sz.use_player_controls(naves[sz.my_player()])
    fatos()


relogio = pygame.time.Clock()
while True:
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            pygame.quit()
            sys.exit()
        if evento.type == pygame.KEYDOWN and evento.key == pygame.K_p:
            fatos()
    tela.fill((20, 24, 60))
    grupo.draw(tela)
    pygame.display.flip()
    relogio.tick(60)
`

/** As imagens das naves (16 × 16, uma cor só por vaga), como artes enviadas do projeto clássico. */
export const PYTHON_PGZERO_AUTHORING_COLORS: Readonly<Record<number, [number, number, number]>> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
export const PYTHON_PGZERO_AUTHORING_ASSETS = [
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mNYLWRCEmIY1TCqYfhqAACXr/EBCe2/ygAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mO4IxRKEmIY1TCqYfhqAAA/EUMQDaawKwAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mMQVFpFEmIY1TCqYfhqAADlz90BSdChPwAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR42mMQXKVEEmIY1TCqYfhqAABt3t0B3Vr/fwAAAABJRU5ErkJggg==',
].map((data, index) => ({
  id: `nave${index + 1}`,
  name: `nave${index + 1}`,
  kind: 'image' as const,
  source: 'upload' as const,
  proPath: `images/nave${index + 1}.png`,
  dataUrl: `data:image/png;base64,${data}`,
}))
