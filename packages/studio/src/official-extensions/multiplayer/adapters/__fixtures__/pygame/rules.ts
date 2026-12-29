/**
 * Fixture do pygame-ce no Multiplayer (MP-41): as mesmas regras da partida de naves do Pygame Zero
 * (`../pgzero/rules.ts`), declaradas em `sz.rules.*` no `main.py` e compiladas pelo compilador
 * real com o descritor `python-pygame`, seguidas do jogo individual da criança em pygame-ce.
 */
import { validateRules } from '@sistemazero/core/multiplayer'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../../../../python/extensions/multiplayer/__tests__/harness'
import { compileMultiplayerProject } from '../../../compiler'
import { type PgzeroRulesVariant, pgzeroRules } from '../pgzero/rules'

/**
 * O jogo individual da criança em pygame-ce: uma tela dela, um `Rect` dela andando com as setas, o
 * laço com `event.get` e `QUIT`, `display.flip` e `clock.tick(60)`. Nada disso vai para a partida:
 * o `Rect` é dela, não um objeto distribuído.
 */
export const PYGAME_SOLO_SOURCE = `import pygame

pygame.init()
tela = pygame.display.set_mode((640, 480))
pygame.display.set_caption("Minha nave")
relogio = pygame.time.Clock()
nave = pygame.Rect(100, 400, 40, 30)
rodando = True
while rodando:
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            rodando = False
    teclas = pygame.key.get_pressed()
    if teclas[pygame.K_LEFT]:
        nave.x -= 4
    if teclas[pygame.K_RIGHT]:
        nave.x += 4
    tela.fill((20, 24, 60))
    pygame.draw.rect(tela, (15, 118, 110), nave)
    pygame.display.flip()
    relogio.tick(60)
pygame.quit()
`

export function pygameProjectSource(variant: PgzeroRulesVariant, solo = PYGAME_SOLO_SOURCE) {
  return `${pythonFixtureSource(pgzeroRules(variant))}\n${solo}`
}

/** Compila a variante pelo compilador real (descritor de teste do pygame-ce). */
export async function compilePygameRules(
  variant: PgzeroRulesVariant,
  kernelHash: string,
  solo = PYGAME_SOLO_SOURCE,
) {
  const checked = validateRules(pgzeroRules(variant))
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const result = await compileMultiplayerProject(
    {
      project: pythonDocument(pygameProjectSource(variant, solo), 'python-pygame', 'bridge'),
      // Descritor de teste: o inventário aprovado é do host confiável (MP-21/22), não daqui.
      descriptor: descriptor('python-pygame'),
      kernelHash,
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
  return { compiled: result, rules: result.rules, declared: checked.value }
}
