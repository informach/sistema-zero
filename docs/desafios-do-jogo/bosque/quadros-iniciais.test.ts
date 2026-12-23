import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { ManifestoDeDesafiosSchema } from '../../../packages/arquipelago-contracts/src/desafios'
import {
  executionRuleBudgetMs,
  isSectionExecutionRule,
} from '../../../packages/core/src/learning/project-execution'
import { isSectionCompletion } from '../../../packages/core/src/learning/section-progression'
import { evaluateStudioProjectStructure } from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { SZIRV2Schema } from '../../../packages/studio/src/ir/schema'
import { desafiosIniciaisDoBosque } from './quadros-iniciais'

function tipos(value: unknown): string[] {
  if (!value || typeof value !== 'object') return []
  if (Array.isArray(value)) return value.flatMap(tipos)
  const o = value as Record<string, unknown>
  return [
    ...(typeof o.type === 'string' && o.type.startsWith('sz_') ? [o.type] : []),
    ...Object.values(o).flatMap(tipos),
  ]
}
const blocos = (curso: string): string[] => {
  const dados = JSON.parse(
    readFileSync(new URL(`../../aulas-interativas/${curso}/blocos.json`, import.meta.url), 'utf8'),
  )
  return dados.allowBlocks ?? dados.blocks ?? dados['2d']
}
const faisca = new Set([
  ...blocos('arquivados/desafio-primeiro-jogo'),
  ...blocos('arquivados/o-jardim-secreto'),
])
// A42 (31/10/2026): os cinco quadros são a chuva de pinhas, com o repertório da Nave.
const construtor = new Set([...faisca, ...blocos('construtor/nave-contra-asteroides')])

test('os cinco quadros são determinísticos, por público, e só usam o repertório até o Construtor', () => {
  for (const publico of ['kids', 'adulto'] as const) {
    const desafios = desafiosIniciaisDoBosque(publico)
    expect(desafios).toEqual(desafiosIniciaisDoBosque(publico))
    expect(
      ManifestoDeDesafiosSchema.safeParse({
        formato: 'arquipelago-desafios',
        versao: 1,
        escopo: 'ilha',
        desafios,
      }).success,
    ).toBe(true)
    expect(desafios.map((d) => d.quadro)).toEqual([1, 2, 3, 4, 5])
    for (const d of desafios) {
      expect(d.publico).toBe(publico)
      expect(d.publicar).toBe(true)
      expect(d.conteudo.blocosManuais).toEqual({ acrescentar: [], retirar: [] })
      for (const raw of [d.conteudo.projetoInicial, d.conteudo.gabarito]) {
        const p = raw as { ir: unknown; blocksState: unknown }
        expect(SZIRV2Schema.safeParse(p.ir).success, d.slug).toBe(true)
        const repertorio = construtor
        expect(
          [...new Set(tipos(p.blocksState))].filter((t) => !repertorio.has(t)),
          d.slug,
        ).toEqual([])
        expect(
          tipos(p.blocksState).filter((t) => /sz_(?:html|css|canvas|adv_raw|js_object)/.test(t)),
        ).toEqual([])
      }
      expect(
        isSectionCompletion({ version: 1, blockIds: [], projectChecks: d.conteudo.objetivos }),
        d.slug,
      ).toBe(true)
      // Cada quadro tem uma regra que roda o jogo; as de estrutura passam no gabarito e reprovam
      // no inicial.
      expect(d.conteudo.objetivos.some((c) => isSectionExecutionRule(c.rule))).toBe(true)
      for (const c of d.conteudo.objetivos) {
        if (isSectionExecutionRule(c.rule)) continue
        expect(evaluateStudioProjectStructure(c.rule, d.conteudo.gabarito), c.id).toBe(true)
        expect(evaluateStudioProjectStructure(c.rule, d.conteudo.projetoInicial), c.id).toBe(false)
      }
      expect(
        d.conteudo.objetivos.reduce(
          (n, c) => n + (isSectionExecutionRule(c.rule) ? executionRuleBudgetMs(c.rule) : 0),
          0,
        ),
      ).toBeLessThanOrEqual(40000)
      expect(
        [d.conteudo.enunciado, ...d.conteudo.dicas, d.conteudo.desafioExtra?.texto].join(' '),
      ).not.toMatch(/[—!]/)
    }
  }
})
