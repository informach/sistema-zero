import { describe, expect, test } from 'bun:test'
import { type CollectionMemoryRule, evaluatesCollectionMemory } from './collection-memory'
import { ProjectStructureAnalysisLimitError } from './project-analysis-limit'

const se = (cond: unknown, yes: unknown[], no: unknown[] = []) => ({
  type: 'if',
  cond,
  // biome-ignore lint/suspicious/noThenProperty: campo do IR.
  then: yes,
  else: no,
})
const variable = (name: string) => ({ type: 'var', name })
const bool = (value: boolean) => ({ type: 'bool', value })
const assign = (name: string, value: boolean) => ({ type: 'assign', name, value: bool(value) })
for (const dimension of ['2d', '3d'] as const)
  describe(`reação protegida depois da memória: ${dimension}`, () => {
    const rule: CollectionMemoryRule = {
      type: 'collectionMemory',
      dimension,
      actor: 'ator',
      item: 'item',
      destination: 'destino',
    }
    const reaction =
      dimension === '2d'
        ? { type: 'g2d:setImage', spriteVar: 'destino', image: 'aberta' }
        : { type: 'g3d:modelAnimation', objVar: 'destino', op: 'tocar', clip: 'abrir' }
    const encounter = (target: string, body: unknown[]) =>
      dimension === '2d'
        ? { type: 'g2d:onOverlap', aVar: 'ator', bVar: target, body }
        : { type: 'g3d:onTouch', objVar: 'ator', otherVar: target, body }
    const guard = (
      yes: unknown[] = [reaction, assign('terminou', true)],
      cond: unknown = { type: 'logicalNot', value: variable('terminou') },
    ) => se(cond, yes)
    const project = (success: unknown[], missing: unknown[] = [], extraStart: unknown[] = []) => ({
      ir: {
        behavior: {
          start: [
            { ...variable('pegou'), value: bool(false) },
            { ...variable('terminou'), value: bool(false) },
            ...extraStart,
          ],
          events: [
            encounter('item', [assign('pegou', true)]),
            encounter('destino', [se(variable('pegou'), success, missing)]),
          ],
          loops: [],
        },
      },
    })
    test('aceita animar uma vez dentro do Se pegou e Se não terminou', () => {
      expect(evaluatesCollectionMemory(rule, project([guard()]))).toBe(true)
    })
    test('aceita a guarda no senão de uma condição invertida', () => {
      const p = project([])
      p.ir.behavior.events[1]!.body = [
        se({ type: 'logicalNot', value: variable('pegou') }, [], [guard()]),
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(true)
    })
    test('recusa reação protegida também no caminho sem o item', () => {
      expect(evaluatesCollectionMemory(rule, project([guard()], [guard()]))).toBe(false)
    })
    test('recusa animação em ramo morto ou desativado', () => {
      expect(evaluatesCollectionMemory(rule, project([guard([reaction], bool(false))]))).toBe(false)
      expect(
        evaluatesCollectionMemory(rule, project([guard([{ ...reaction, disabled: true }])])),
      ).toBe(false)
      expect(evaluatesCollectionMemory(rule, project([{ ...guard(), enabled: false }]))).toBe(false)
      expect(
        evaluatesCollectionMemory(
          rule,
          project(
            [guard([reaction], variable('bloqueada'))],
            [],
            [{ ...variable('bloqueada'), value: bool(false) }],
          ),
        ),
      ).toBe(false)
    })
    test('reação em senão alcançável conta; reação morta no caminho sem item não conta', () => {
      expect(evaluatesCollectionMemory(rule, project([se(bool(false), [], [reaction])]))).toBe(true)
      expect(
        evaluatesCollectionMemory(rule, project([guard()], [se(bool(false), [reaction])])),
      ).toBe(true)
    })
    test('não aceita uma segunda guarda que depende da própria memória', () => {
      expect(evaluatesCollectionMemory(rule, project([guard([reaction], variable('pegou'))]))).toBe(
        false,
      )
      expect(
        evaluatesCollectionMemory(
          rule,
          project([guard([reaction], { type: 'logicalNot', value: variable('pegou') })]),
        ),
      ).toBe(false)
    })
    test('recusa reação em outro objeto', () => {
      const wrong =
        dimension === '2d' ? { ...reaction, spriteVar: 'outro' } : { ...reaction, objVar: 'outro' }
      expect(evaluatesCollectionMemory(rule, project([guard([wrong])]))).toBe(false)
    })
    test('profundidade excessiva fica inconclusiva sem reprovar a reação', () => {
      let body: unknown[] = [reaction]
      for (let i = 0; i < 6; i++) body = [se(bool(true), body)]
      expect(() => evaluatesCollectionMemory(rule, project(body))).toThrow(
        ProjectStructureAnalysisLimitError,
      )
    })
  })
