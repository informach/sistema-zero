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
    test('comparação da memória consigo mesma poda o ramo morto nos dois caminhos', () => {
      const impossible = {
        type: 'binop',
        op: '!==',
        left: variable('pegou'),
        right: variable('pegou'),
      }
      expect(evaluatesCollectionMemory(rule, project([se(impossible, [reaction])]))).toBe(false)
      expect(
        evaluatesCollectionMemory(rule, project([reaction], [se(impossible, [reaction])])),
      ).toBe(true)
      expect(
        evaluatesCollectionMemory(
          rule,
          project([reaction], [se(variable('pegou'), [], [reaction])]),
        ),
      ).toBe(false)
    })
    test('comparações desconhecidas que leem a memória não provam independência nem ausência', () => {
      const equal = { type: 'binop', op: '===', left: variable('pegou'), right: variable('outra') }
      const different = { ...equal, op: '!==' }
      const p = project(
        [se(equal, [se(different, [reaction])])],
        [],
        [{ ...variable('outra'), value: bool(false) }],
      )
      p.ir.behavior.events[0]!.body.push(assign('outra', true))
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
      p.ir.behavior.events[1]!.body = [se(variable('pegou'), [reaction], [se(equal, [reaction])])]
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
    })
    test('guardas independentes mantêm a mesma atribuição e atualizações dentro de cada caminho', () => {
      const p = project([guard([se(variable('terminou'), [reaction])])])
      p.ir.behavior.events[0]!.body.push(assign('terminou', false))
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
      p.ir.behavior.events[1]!.body = [
        se(variable('pegou'), [
          guard([
            assign('terminou', true),
            se({ type: 'logicalNot', value: variable('terminou') }, [reaction]),
          ]),
        ]),
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
      p.ir.behavior.events[1]!.body = [
        se(variable('pegou'), [
          guard([assign('terminou', true), se(variable('terminou'), [reaction])]),
        ]),
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(true)
    })
    test('a busca da decisão também poda guardas externas contraditórias', () => {
      const p = project([reaction])
      p.ir.behavior.events[0]!.body.push(assign('terminou', false))
      p.ir.behavior.events[1]!.body = [
        guard([se(variable('terminou'), [se(variable('pegou'), [reaction])])]),
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
    })
    test('atribuição desativada não torna uma constante falsa em guarda possível', () => {
      const p = project(
        [se(variable('bloqueada'), [reaction])],
        [],
        [{ ...variable('bloqueada'), value: bool(false) }],
      )
      p.ir.behavior.events[0]!.body.push({ ...assign('bloqueada', true), disabled: true })
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
    })
    test('comparações booleanas equivalentes e contrárias preservam o mesmo caminho', () => {
      const equalFalse = {
        type: 'binop',
        op: '===',
        left: variable('terminou'),
        right: bool(false),
      }
      const differentFalse = { ...equalFalse, op: '!==' }
      const p = project([se(equalFalse, [se(differentFalse, [reaction])])])
      p.ir.behavior.events[0]!.body.push(assign('terminou', false))
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
      p.ir.behavior.events[1]!.body = [
        se(variable('pegou'), [se(equalFalse, [se({ ...equalFalse, op: '==' }, [reaction])])]),
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(true)
    })
    test('guardas contraditórias no encontro do item não registram uma coleta impossível', () => {
      const p = project([reaction])
      p.ir.behavior.events[0]!.body = [guard([se(variable('terminou'), [assign('pegou', true)])])]
      p.ir.behavior.events[1]!.body = [assign('terminou', true), se(variable('pegou'), [reaction])]
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
    })
    test('elseif participa dos caminhos com e sem item, sem ocultar nem inventar a reação', () => {
      const p = project([])
      p.ir.behavior.events[1]!.body = [
        {
          ...se({ type: 'logicalNot', value: variable('pegou') }, []),
          // biome-ignore lint/suspicious/noThenProperty: the SZIR elseif clause stores its body in then.
          elseif: [{ cond: bool(true), then: [reaction] }],
        },
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(true)
    })
    test('elseif com reação sem item impede falso aceite da decisão', () => {
      const p = project([reaction])
      p.ir.behavior.events[1]!.body = [
        {
          ...se(variable('pegou'), [reaction]),
          // biome-ignore lint/suspicious/noThenProperty: the SZIR elseif clause stores its body in then.
          elseif: [{ cond: { type: 'logicalNot', value: variable('pegou') }, then: [reaction] }],
        },
      ]
      expect(evaluatesCollectionMemory(rule, p)).toBe(false)
    })
  })
