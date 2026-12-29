import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  createFaiscaGameState,
  isFaiscaGameAnswered,
} from '../../../packages/core/src/activity-games'
import { evaluateFaiscaGame } from '../../../packages/core/src/activity-games/evaluate'
import { isLearningManifest, publicFaiscaGameActivity } from '../../../packages/core/src/learning'
import { isFaiscaGameActivityCompleta } from '../../../packages/core/src/learning/faisca-game-server'

const base = resolve(import.meta.dir, '../../aulas-interativas/arquiteto/simuladores')
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(base, caminho), 'utf8'))

for (const [curso, total, extras] of [
  ['computacao', 15, 19],
  ['educacao-financeira', 14, 18],
  ['matematica-olimpica', 38, 37],
] as const) {
  test(`Arquiteto · ${curso} · sequência, publicação e gravação`, () => {
    const ids = new Set<string>()
    expect(
      readdirSync(resolve(base, 'cursos', curso)).filter((x) => x.endsWith('.manifesto.json')),
    ).toHaveLength(total)
    for (let n = 1; n <= total; n++) {
      const guia = ler(`producao/${curso}/aula-${String(n).padStart(2, '0')}.json`)
      const doc = ler(guia.manifesto)
      expect(isLearningManifest(doc), guia.manifesto).toBe(true)
      expect(guia.aula).toBe(n)
      expect(guia.titulo).toBe(doc.title)
      expect(guia.pausaEntrePartesS).toBe(3)
      const revisao = curso === 'matematica-olimpica' && n <= 22
      expect(guia.partes).toHaveLength(revisao ? 3 : 2)
      const blocos: string[] = doc.sections
        .flatMap((s: { blockKeys: string[] }) => s.blockKeys)
        .filter((k: string) => k.startsWith('video-') || k === 'faca-voce')
      expect(blocos.indexOf('faca-voce')).toBe(2)
      expect(blocos).toHaveLength(revisao ? 4 : 3)
      const pratica = doc.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
      expect(pratica.required).toBe(true)
      expect(isFaiscaGameActivityCompleta(pratica.activity), guia.manifesto).toBe(true)
      const { momentos } = publicFaiscaGameActivity(pratica.activity)
      expect([2, 3, 4]).toContain(momentos.length)
      for (const m of momentos) expect(m.interaction).not.toHaveProperty('solution')
      for (const extra of momentos.slice(2)) {
        const cfg = extra.interaction.config as { id: string; band: string; mechanic: string }
        expect(cfg.band).toBe('arquiteto')
        expect(cfg.mechanic).toBe('simulador')
        ids.add(cfg.id)
        const { voz, cena } = guia.partes[1]
        for (const trilha of [cena.planos, cena.eventos]) {
          const demonstracoes = trilha.filter(
            (x: { alvo?: string }) => x.alvo === `computador-${cfg.id}`,
          )
          expect(demonstracoes).toHaveLength(1)
          expect(voz).toContain(demonstracoes[0].ancora)
        }
      }
    }
    expect(ids.size).toBe(extras)
  })
}

test('A sondagem permite avançar sem o quadro e preserva a revisão do erro', () => {
  for (const [n, resposta] of [
    [1, 962],
    [36, 3255],
    [37, 264],
    [38, 1],
  ] as const) {
    const guia = ler(`producao/matematica-olimpica/aula-${String(n).padStart(2, '0')}.json`)
    const doc = ler(guia.manifesto)
    const { config, solution } = doc.blocks.find((b: { key: string }) => b.key === 'faca-voce')
      .content.activity.momentos[0].interaction
    const inicial = createFaiscaGameState(config)
    const tentativa = {
      ...inicial,
      play: Object.assign({}, inicial.play, { previsao: 0, direta: resposta }),
    }
    expect(solution.direta).toBe(resposta)
    expect(isFaiscaGameAnswered(config, tentativa)).toBe(true)
    expect(evaluateFaiscaGame(config, solution, tentativa).marks).toContain('revisao')
    Object.assign(tentativa.play, {
      revisaoLinha: solution.revisao.errada,
      revisaoCorrecao: solution.revisao.certo,
    })
    expect(evaluateFaiscaGame(config, solution, tentativa).result).toBe('passed')
    Object.assign(tentativa.play, { direta: resposta + 1 })
    expect(evaluateFaiscaGame(config, solution, tentativa).result).toBe('not_yet')
  }
})
