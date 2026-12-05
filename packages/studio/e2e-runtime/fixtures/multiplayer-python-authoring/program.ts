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
