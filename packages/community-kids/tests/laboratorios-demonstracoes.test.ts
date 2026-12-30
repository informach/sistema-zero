import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { FaiscaGameConfigSchema } from '@sistemazero/core/activity-games'
import { roteiroDaDemonstracao, roteiroNaRodada } from '../src/components/kids/jogos/demonstracoes'

const base = resolve(import.meta.dir, '../../../docs/aulas-interativas')
for (const faixa of [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const) {
  for (const area of ['digitacao', 'empreendedorismo']) {
    test(`${faixa}: as nove práticas e o desafio de ${area} mostram a ferramenta da faixa`, async () => {
      for (const nivel of ['basico', 'intermediario', 'avancado', 'desafio-final']) {
        const desafio = nivel === 'desafio-final'
        const arquivo = desafio
          ? resolve(base, faixa, area, 'avaliacoes', `${area}-${faixa}-${nivel}.json`)
          : resolve(base, faixa, 'bibliotecas', area, `${nivel}.json`)
        const { activities } = await Bun.file(arquivo).json()
        expect(activities).toHaveLength(desafio ? 1 : 3)
        for (const atividade of activities) {
          const { steps } = atividade.content.variants[0]
          const c = FaiscaGameConfigSchema.parse(steps[0].workspace.interaction.config)
          if (c.mechanic !== 'simulador') throw Error(arquivo)
          const demo = roteiroDaDemonstracao(c)
          if (!demo) throw Error(c.title)
          const exemplo = FaiscaGameConfigSchema.parse(demo.exemplo)
          if (exemplo.mechanic !== 'simulador') throw Error(c.title)
          expect(exemplo.band).toBe(faixa)
          expect(exemplo.apps).toEqual(c.apps)
          expect(exemplo.steps).toBeUndefined()
          expect(exemplo.id).not.toBe(c.id)
          expect(demo.passos.length).toBeGreaterThan(0)
          expect(demo.passos.length).toBeLessThanOrEqual(3)
          expect(roteiroNaRodada(c)).toBeNull()
          if (area === 'digitacao') {
            const modelo = exemplo.typing?.phrase
            if (!modelo) throw Error(c.title)
            if (faixa === 'faisca')
              expect(modelo).toMatch(/\d/.test(c.typing?.phrase ?? '') ? /^[123]+$/ : /^[aeiou]+$/)
            for (const passo of steps)
              expect(modelo).not.toBe(passo.workspace.interaction.config.typing.phrase)
          } else {
            expect(exemplo.workshop).toBeDefined()
            for (const passo of steps)
              expect(exemplo.workshop).not.toEqual(passo.workspace.interaction.config.workshop)
          }
        }
      }
    })
  }

  test(`${faixa}: cada laboratório abre com um exemplo separado, na mesma ferramenta`, async () => {
    for (const area of ['computacao', 'matematica', 'educacao-financeira']) {
      for (const nivel of ['basico', 'intermediario', 'avancado']) {
        const arquivo = resolve(
          base,
          faixa,
          'simuladores/bibliotecas',
          `${area}-${faixa}-${nivel}.json`,
        )
        const { activities } = await Bun.file(arquivo).json()
        expect(activities).toHaveLength(3)
        for (const atividade of activities) {
          const passos = atividade.content.variants[0].steps
          const c = FaiscaGameConfigSchema.parse(passos[0].workspace.interaction.config)
          if (c.mechanic !== 'simulador') throw Error(arquivo)
          const demo = roteiroDaDemonstracao(c)
          if (!demo) throw Error(c.title)
          const exemplo = FaiscaGameConfigSchema.parse(demo.exemplo)
          if (exemplo.mechanic !== 'simulador') throw Error(c.title)
          expect(exemplo.band).toBe(faixa)
          expect(exemplo.apps).toEqual(c.apps.slice(0, 1))
          expect(exemplo.id).not.toBe(c.id)
          expect(exemplo.steps).toBeUndefined()
          expect(demo.passos.length).toBeGreaterThan(0)
          expect(demo.passos.length).toBeLessThanOrEqual(2)
          expect(roteiroNaRodada(c)).toBeNull()
          expect(roteiroDaDemonstracao({ ...c, id: 'aula-1' })).toBeNull()
        }
      }
    }
  })
}
