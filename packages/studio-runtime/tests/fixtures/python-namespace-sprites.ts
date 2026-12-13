/** Owned remote-QA programs. Protected references are compiled, never executed. */
export const PYTHON_NAMESPACE_SPRITE_FAMILIES = ['turtle', 'pgzero', 'pygame'] as const
export type PythonNamespaceSpriteFamily = (typeof PYTHON_NAMESPACE_SPRITE_FAMILIES)[number]
export function namespaceSpriteFixture(family: PythonNamespaceSpriteFamily) {
  if (family === 'turtle')
    return {
      extension: 'python-turtle',
      imports: ['math', 'turtle'],
      initial: [12, -4],
      presented: [91, 33],
      asset: false,
      helper:
        'import turtle as pincel\npincel.tracer(0,0)\nmoeda=0\ndesenho=pincel.Turtle()\ndesenho.penup()\ndesenho.goto(12,-4)\npincel.update()\ndef juntar(x,y): return x+y\n',
      model: 'import turtle as arte\nsaldo=0\nmodelo=arte.Turtle()\ndef somar(a,b): return a+b\n',
      controls: `
def controle_visual(etapa):
    if etapa == 1: guardada.goto(91,33)
    elif etapa == 2: caixa.pincel.update()
    elif etapa == 3:
        guardada.hideturtle()
        caixa.pincel.update()
    elif etapa == 4:
        guardada.showturtle()
        caixa.pincel.update()
    elif etapa == 5:
        caixa.pincel.clearscreen()
        caixa.pincel.update()
    return etapa
`,
    }
  if (family === 'pgzero')
    return {
      extension: 'python-pgzero',
      imports: ['math', 'pgzero.actor'],
      initial: [12, 44],
      presented: [91, 80],
      asset: true,
      helper:
        'import pgzero.actor as pincel\nmoeda=0\ndesenho=pincel.Actor("hero", (12,44))\ndef juntar(x,y): return x+y\n',
      model:
        'import pgzero.actor as arte\nsaldo=0\nmodelo=arte.Actor("hero", (12,44))\ndef somar(a,b): return a+b\n',
      controls: `
WIDTH=320
HEIGHT=240
redesenhar=True
mostrar=True
atores=[guardada]
def draw():
    if not redesenhar: return
    screen.clear()
    if mostrar:
        for item in atores: item.draw()
def apresentar():
    draw()
    screen.surface.get_at((0,0))
def controle_visual(etapa):
    global redesenhar, mostrar
    if etapa == 1:
        redesenhar=False
        guardada.pos=(91,80)
    elif etapa == 2:
        redesenhar=True
        apresentar()
    elif etapa == 3:
        mostrar=False
        apresentar()
    elif etapa == 4:
        mostrar=True
        apresentar()
    elif etapa == 5:
        atores.clear()
        apresentar()
    return etapa
`,
    }
  return {
    extension: 'python-pygame',
    imports: ['math', 'pygame', 'pygame.sprite'],
    initial: [12, 44],
    presented: [91, 80],
    asset: false,
    helper:
      'import pygame as pincel\npincel.init()\ntela=pincel.display.set_mode((320,240))\nmoeda=0\ndesenho=pincel.sprite.Sprite()\ndesenho.image=pincel.Surface((8,8))\ndesenho.image.fill("red")\ndesenho.rect=desenho.image.get_rect(center=(12,44))\ndef juntar(x,y): return x+y\n',
    model:
      'import pygame as arte\nsaldo=0\nmodelo=arte.sprite.Sprite()\ndef somar(a,b): return a+b\n',
    controls: `
grupo=caixa.pincel.sprite.Group(guardada)
def apresentar():
    caixa.tela.fill("black")
    grupo.draw(caixa.tela)
    caixa.pincel.display.flip()
apresentar()
def controle_visual(etapa):
    if etapa == 1: guardada.rect.center=(91,80)
    elif etapa == 2: apresentar()
    elif etapa == 3:
        grupo.remove(guardada)
        apresentar()
    elif etapa == 4:
        grupo.add(guardada)
        apresentar()
    elif etapa == 5:
        guardada.kill()
        apresentar()
    return etapa
`,
  }
}
