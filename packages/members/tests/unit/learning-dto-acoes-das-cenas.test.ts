import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { type InteractiveBlock, isInteractiveBlock } from '@sistemazero/core/learning'
import {
  isSceneAction,
  JEITO_CENAS,
  JEITO_SCENE_IDS,
  SCENE_IDS,
  SCENE_PORTS,
  type SceneAction,
  type SceneId,
} from '@sistemazero/core/learning/scene'
import { Elysia, getSchemaValidator, t } from 'elysia'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../../docs/aulas-interativas-tecnico/qa/caminhos'
import { scenePaths } from '../../../core/tests/fixtures/exploration-paths'
import { InteractiveBlockSchema } from '../../src/interfaces/http/learning.dtos'

/**
 * ⚠️⚠️ Toda AÇÃO de cena que o conteúdo usa atravessa a borda do members sem ser recusada nem PODADA
 * (full review de 16/09/2026, M10).
 *
 * O `learning-dto-conformance.test.ts` confere ~16 blocos escritos à mão, e ação nova do core precisa
 * entrar no TypeBox (`learning.dtos.ts`) no mesmo commit. A lista à mão não cobra isso: uma ação nova
 * que ninguém lembrou de pôr num bloco de exemplo passava. Aqui a lista é GERADA: o roteiro de fábrica
 * das jornadas de exploração, cada porta ligada e desligada, e as ações dos casos dos manifestos v6. Cada
 * uma precisa passar no validador da borda e VOLTAR IGUAL de uma rota com o corpo tipado (o `normalize`
 * do Elysia apaga campo não declarado em silêncio).
 */

const validador = getSchemaValidator(InteractiveBlockSchema)
const app = new Elysia().post('/', ({ body }) => body, {
  body: t.Object({ content: InteractiveBlockSchema }),
})

test.each([
  { type: 'publish' },
  { type: 'open-mural' },
  { type: 'frame', index: 1 },
  { type: 'rate', perSecond: 2 },
  { type: 'mirror-mode', mode: 'x' },
  { type: 'recharge', seconds: 1 },
  { type: 'see-points', level: 'metade' },
])('a borda HTTP recusa o comando retirado $type mesmo em uma cena mantida', async (action) => {
  const content = {
    ...blocoCom('draw-loop', []),
    activity: { type: 'experimentation', scene: 'draw-loop', setup: { actions: [action] } },
  }
  const response = await app.handle(
    new Request('http://localhost/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content }),
    }),
  )
  expect(response.status).toBe(422)
})

/** Um bloco de experimentação que carrega as ações na configuração inicial da cena. */
function blocoCom(scene: SceneId, actions: SceneAction[]): InteractiveBlock {
  return {
    kind: 'interactive',
    title: 'Ações da cena',
    instructions: 'Olhe a cena.',
    hints: [],
    required: false,
    activity: {
      type: 'experimentation',
      scene,
      setup: { actions },
    },
  }
}

/** As ações conhecidas de cada cena: as jornadas, as portas e os manifestos atuais. */
function acoesConhecidas(): Map<SceneId, SceneAction[]> {
  const porCena = new Map<SceneId, SceneAction[]>(SCENE_IDS.map((scene) => [scene, []]))
  const somar = (scene: SceneId, acao: unknown) => {
    if (isSceneAction(acao, scene)) porCena.get(scene)?.push(acao)
  }
  // Os controles são ações reais e precisam atravessar a mesma borda tipada.
  const acoesDosControles: SceneAction[] = [
    { type: 'island-view', view: 'top' },
    { type: 'island-axis', axis: 'y', value: 1.5 },
    { type: 'island-hero', axis: 'x', value: -2.5 },
    { type: 'island-answer', answer: 'camera' },
    { type: 'island-test' },
    { type: 'island-restart' },
    { type: 'island-bounds', visible: true },
    { type: 'value-source', source: 'read' },
    { type: 'place-in-area', card: 'panel', area: 'start' },
    { type: 'command-target', subject: 'shot', target: 'group' },
    { type: 'shield', frames: 15 },
    { type: 'step-value', value: -5 },
    { type: 'export-file' },
    { type: 'touch-hiding-place', id: 0 },
    { type: 'touch-hiding-place', id: 1 },
    { type: 'other-hiding-place' },
    // A câmera lenta do Farol (01/11/2026).
    { type: 'walk-pace', pace: 'lenta' },
    { type: 'walk-pace', pace: 'real' },
    // A pergunta com o não da porta (Ilha do Farol, 02/11/2026).
    { type: 'door-question', not: true },
    { type: 'door-question', not: false },
    // A meta do jogo (Nave, Dia 5, 02/11/2026).
    { type: 'goal-op', op: '>' },
    { type: 'goal-op', op: '>=' },
    { type: 'goal-hit' },
    { type: 'goal-restart' },
    { type: 'goal-edit' },
    // O escudo temporário (28/11/2026).
    { type: 'pick-shield' },
    { type: 'tick-second' },
    { type: 'next-rock' },
    // O tiro triplo (28/11/2026): o interruptor, os três desvios, o disparo e a chegada.
    { type: 'spread-triple', on: true },
    { type: 'spread-triple', on: false },
    { type: 'spread-deviation', deviation: 0 },
    { type: 'spread-deviation', deviation: 1 },
    { type: 'spread-deviation', deviation: 2 },
    { type: 'spread-fire' },
    { type: 'spread-arrive' },
    // O inimigo que atira (28/11/2026): as duas origens, os três lugares da nave, o tempo e o recomeço.
    { type: 'enemy-origin', origin: 'middle' },
    { type: 'enemy-origin', origin: 'enemy' },
    { type: 'enemy-ship', x: 200 },
    { type: 'enemy-ship', x: 400 },
    { type: 'enemy-ship', x: 600 },
    { type: 'enemy-tick' },
    { type: 'enemy-next-shot' },
    { type: 'enemy-restart' },
    // O chefão com resistência (28/11/2026): o disparo, as duas guardas, o quadro e o recomeço.
    { type: 'boss-fire' },
    { type: 'boss-guard', on: true },
    { type: 'boss-guard', on: false },
    { type: 'boss-frame' },
    { type: 'boss-restart' },
    // A troca de arma (28/11/2026): o item, as duas teclas e a nova partida.
    { type: 'weapon-pickup' },
    { type: 'weapon-key-e' },
    { type: 'weapon-fire' },
    { type: 'weapon-new-match' },
  ]
  // ⭐ As cenas `jeito-*` (29/11/2026): todos os botões que cada cena declara no core (`botoes`),
  // com cada valor das escolhas. Cena nova entra aqui sozinha.
  for (const scene of JEITO_SCENE_IDS)
    for (const botao of JEITO_CENAS[scene].botoes) somar(scene, botao.value)
  for (const scene of SCENE_IDS) {
    for (const acao of acoesDosControles) somar(scene, acao)
    for (const acao of scenePaths[scene]) somar(scene, acao)
    for (const port of SCENE_PORTS)
      for (const enabled of [true, false]) somar(scene, { type: 'connect', port, enabled })
  }
  for (const nome of listarArquivosAulas().filter((name) => name.endsWith('.manifesto.json'))) {
    const texto = readFileSync(caminhoAula(nome), 'utf8')
    const visitar = (valor: unknown): void => {
      if (Array.isArray(valor)) {
        for (const item of valor) visitar(item)
        return
      }
      if (typeof valor !== 'object' || valor === null) return
      const registro = valor as Record<string, unknown>
      const atividade = registro.activity as Record<string, unknown> | undefined
      if (
        typeof atividade?.scene === 'string' &&
        (SCENE_IDS as readonly string[]).includes(atividade.scene)
      ) {
        const scene = atividade.scene as SceneId
        const setup = atividade.setup as { actions?: unknown[] } | undefined
        for (const acao of setup?.actions ?? []) somar(scene, acao)
      }
      for (const filho of Object.values(registro)) visitar(filho)
    }
    visitar(JSON.parse(texto))
  }
  return porCena
}

describe('toda ação de cena conhecida atravessa a borda do members', () => {
  const porCena = acoesConhecidas()

  test.each([
    { type: 'island-view', view: 'invalid' },
    { type: 'island-axis', axis: 'x', value: 4.1 },
    { type: 'island-axis', axis: 'x', value: '1' },
    { type: 'island-hero', axis: 'y', value: 1 },
    { type: 'island-bounds', visible: 'true' },
  ])('recusa ação 3D fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('island-3d', [action as unknown as SceneAction]))).toBe(false)
  })

  test.each([
    { type: 'spread-deviation', deviation: 3 },
    { type: 'spread-deviation', deviation: -1 },
    { type: 'spread-deviation', deviation: '1' },
    { type: 'spread-triple', on: 'sim' },
    { type: 'spread-triple' },
  ])('recusa ação do tiro triplo fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('spread-shot', [action as unknown as SceneAction]))).toBe(false)
  })

  test.each([
    { type: 'enemy-origin', origin: 'ship' },
    { type: 'enemy-origin' },
    { type: 'enemy-ship', x: 300 },
    { type: 'enemy-ship', x: '400' },
    { type: 'enemy-ship' },
  ])('recusa ação do inimigo que atira fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('enemy-fire', [action as unknown as SceneAction]))).toBe(false)
  })

  test.each([
    { type: 'boss-guard', on: 'sim' },
    { type: 'boss-guard' },
    { type: 'boss-guard', on: 1 },
  ])('recusa ação do chefão com resistência fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('boss-health', [action as unknown as SceneAction]))).toBe(false)
  })

  test.each([
    { type: 'jeito-folha-carregar', quadro: 48 },
    { type: 'jeito-folha-carregar', quadro: '32' },
    { type: 'jeito-folha-carregar' },
    { type: 'jeito-folha-qps', qps: 30 },
    { type: 'jeito-folha-animar', on: 'sim' },
    { type: 'jeito-folha-caixa' },
    { type: 'jeito-folha-inventada' },
  ])('recusa ação da folha de quadros fora do contrato: %j', (action) => {
    expect(
      validador.Check(blocoCom('jeito-folha-quadros', [action as unknown as SceneAction])),
    ).toBe(false)
  })

  test.each([
    { type: 'jeito-aparencia-nave', nave: 'disco' },
    { type: 'jeito-aparencia-nave' },
    { type: 'jeito-aparencia-cenario', cenario: 'praia' },
    { type: 'jeito-aparencia-titulo', titulo: 'MEU TÍTULO LIVRE' },
    { type: 'jeito-aparencia-meta', meta: 15 },
    { type: 'jeito-aparencia-meta', meta: '5' },
    { type: 'jeito-aparencia-caixa', on: 'sim' },
  ])('recusa ação da aparência e regra fora do contrato: %j', (action) => {
    expect(
      validador.Check(blocoCom('jeito-aparencia-regra', [action as unknown as SceneAction])),
    ).toBe(false)
  })

  test.each([
    { type: 'jeito-publicada-frase', frase: 'Qualquer frase' },
    { type: 'jeito-publicada-frase' },
    { type: 'jeito-publicada-inventada' },
  ])('recusa ação da versão publicada fora do contrato: %j', (action) => {
    expect(
      validador.Check(blocoCom('jeito-versao-publicada', [action as unknown as SceneAction])),
    ).toBe(false)
  })

  test.each([
    { type: 'jeito-pixel-espelho' },
    { type: 'jeito-pixel-espelho', on: 'sim' },
    { type: 'jeito-pixel-borda', buraco: 1 },
    { type: 'jeito-pixel-tamanho', tamanho: 'grande' },
    { type: 'jeito-pixel-tamanho' },
    { type: 'jeito-pixel-inventada' },
  ])('recusa ação da grade de pixels fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('jeito-pixel-grade', [action as unknown as SceneAction]))).toBe(
      false,
    )
  })

  test.each([
    { type: 'jeito-quadros-quadro2', quadro2: 'meio' },
    { type: 'jeito-quadros-quadro2' },
    { type: 'jeito-quadros-fps', fps: 12 },
    { type: 'jeito-quadros-fps', fps: '8' },
    { type: 'jeito-quadros-tocar', on: 'sim' },
    { type: 'jeito-quadros-inventada' },
  ])('recusa ação dos quadros da animação fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('jeito-quadros', [action as unknown as SceneAction]))).toBe(
      false,
    )
  })

  test.each([
    { type: 'jeito-pedras-nascer', segundos: 2 },
    { type: 'jeito-pedras-nascer', segundos: '3' },
    { type: 'jeito-pedras-nascer' },
    { type: 'jeito-pedras-qps', qps: 12 },
    { type: 'jeito-pedras-animar', on: 'sim' },
    { type: 'jeito-pedras-caixa', caixa: 75 },
    { type: 'jeito-pedras-mostrar-caixa' },
    { type: 'jeito-pedras-inventada' },
  ])('recusa ação das pedras animadas fora do contrato: %j', (action) => {
    expect(
      validador.Check(blocoCom('jeito-pedras-animadas', [action as unknown as SceneAction])),
    ).toBe(false)
  })

  test.each([
    { type: 'jeito-vetor-ponto', ponto: 7 },
    { type: 'jeito-vetor-ponto', ponto: '2' },
    { type: 'jeito-vetor-curva' },
    { type: 'jeito-vetor-caminho', aberto: 'sim' },
    { type: 'jeito-vetor-preenchimento', cor: 'roxo' },
    { type: 'jeito-vetor-contorno', cor: 'cinza' },
    { type: 'jeito-vetor-tamanho', tamanho: 100 },
  ])('recusa ação da pedra de vetor fora do contrato: %j', (action) => {
    expect(
      validador.Check(blocoCom('jeito-vetor-formas', [action as unknown as SceneAction])),
    ).toBe(false)
  })

  test.each([
    { type: 'jeito-camadas-escolher', forma: 'nave' },
    { type: 'jeito-camadas-escolher' },
    { type: 'jeito-camadas-quadro2', mudanca: 'tudo' },
    { type: 'jeito-camadas-previa', on: 1 },
    { type: 'jeito-camadas-inventada' },
  ])('recusa ação das camadas fora do contrato: %j', (action) => {
    expect(validador.Check(blocoCom('jeito-camadas', [action as unknown as SceneAction]))).toBe(
      false,
    )
  })

  test('as ações de cada cena jeito-* atravessam a borda', () => {
    for (const scene of JEITO_SCENE_IDS) {
      const botoes = JEITO_CENAS[scene].botoes
      expect(botoes.length, scene).toBeGreaterThan(0)
      for (const b of botoes)
        expect(validador.Check(blocoCom(scene, [b.value as SceneAction])), b.label).toBe(true)
    }
  })

  test.each([-1, 2, 0.5, '1', null])('recusa esconderijo fora do contrato: %j', async (id) => {
    const bloco = blocoCom('touch-response', [
      { type: 'touch-hiding-place', id } as unknown as SceneAction,
    ])
    expect(validador.Check(bloco)).toBe(false)
    const response = await app.handle(
      new Request('http://members.test/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: bloco }),
      }),
    )
    expect(response.status).toBe(422)
  })

  test.each<{ scene: SceneId; action: unknown }>([
    { scene: 'spread-shot', action: { type: 'spread-deviation', deviation: 999 } },
    { scene: 'enemy-fire', action: { type: 'enemy-origin', origin: 'inventado' } },
    { scene: 'boss-health', action: { type: 'boss-guard', on: 'sim' } },
    { scene: 'jeito-folha-quadros', action: { type: 'jeito-folha-carregar', quadro: 999 } },
    { scene: 'jeito-pixel-grade', action: { type: 'jeito-pixel-tamanho', tamanho: 'gigante' } },
    { scene: 'jeito-vetor-formas', action: { type: 'jeito-vetor-ponto', ponto: 999 } },
  ])('recusa valores fora do contrato das novas cenas: %j', async ({ scene, action }) => {
    const block = blocoCom(scene, [action as SceneAction])
    expect(validador.Check(block)).toBe(false)
    const response = await app.handle(
      new Request('http://members.test/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: block }),
      }),
    )
    expect(response.status).toBe(422)
  })

  test('⚠️ a varredura não passa vazia: todas as cenas e dezenas de tipos de ação', () => {
    const tipos = new Set([...porCena.values()].flat().map((a) => a.type))
    for (const scene of SCENE_IDS) expect(porCena.get(scene)?.length, scene).toBeGreaterThan(0)
    expect(tipos.size).toBeGreaterThan(50)
  })

  for (const scene of SCENE_IDS)
    test(`${scene}: o validador aceita e a rota tipada devolve cada ação igual`, async () => {
      const acoes = porCena.get(scene) ?? []
      // O caso inicial aceita até oito ações. Uma por bloco isola o contrato de cada comando.
      for (const acao of acoes) {
        const bloco = blocoCom(scene, [acao])
        expect(validador.Check(bloco), `${scene}: ${JSON.stringify(acao)}`).toBe(true)
        const resposta = await app.handle(
          new Request('http://members.test/', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ content: bloco }),
          }),
        )
        expect(resposta.status).toBe(200)
        const devolvido = (await resposta.json()) as { content: InteractiveBlock }
        expect(devolvido.content).toEqual(bloco)
      }
    })

  test('⚠️ anti-vácuo: ação desconhecida é recusada e campo a mais é podado pela rota', async () => {
    expect(validador.Check(blocoCom('world', [{ type: 'voar' } as unknown as SceneAction]))).toBe(
      false,
    )
    const comExtra = blocoCom('world', [
      { type: 'create', campoQueNaoExiste: 1 } as unknown as SceneAction,
    ])
    const resposta = await app.handle(
      new Request('http://members.test/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: comExtra }),
      }),
    )
    expect(resposta.status).toBe(200)
    const devolvido = (await resposta.json()) as { content: InteractiveBlock }
    expect(JSON.stringify(devolvido.content)).not.toContain('campoQueNaoExiste')
    // Sem relação com a borda: o domínio também recusa a ação desconhecida.
    expect(
      isInteractiveBlock(blocoCom('world', [{ type: 'voar' } as unknown as SceneAction])),
    ).toBe(false)
  })
})

test('free exploration configuration survives the typed authoring route', async () => {
  const block = blocoCom('lighthouse-walk', [{ type: 'movement-command', enabled: false }])
  if (block.activity.type !== 'experimentation') throw Error('Invalid test activity')
  block.activity.setup = {
    ...block.activity.setup,
    freeExploration: true,
    goals: ['no-movement-command', 'stopped-after-release'],
  }
  expect(isInteractiveBlock(block)).toBe(true)
  const response = await app.handle(
    new Request('http://localhost/', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: block }),
    }),
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ content: block })
})
