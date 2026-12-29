/**
 * ⭐ O Molda do Visionário (18/12/2026): a tela do canvas "Pinta e Molda para o Visionário" com o
 * probe do palco (sem WebGL). Portão (ligado e desligado), as seis tarefas, os números em metros, a
 * escala do projeto e o escalar aplicado num desfazer, as vistas, as cotas e o pivô no guia, "Ver só
 * a peça escolhida", Pessoas com consentimento e registro, Custo, Coerência, a Proposta (com os
 * marcos), a Entrega, os Apoios (com o "O que eu quero aprender" e o "Como fazer" do host), o estudo
 * das Cotas, a dica pedida e a aula com a Proposta da parte e Pessoas a pedido.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { VISIONARIO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaHostChrome } from '../../../../core/hostChrome'
import { structuredBytes } from '../../../../core/structuredBytes'
import type { ExportForStudioResult } from '../../../../export/studioLibrary'
import { patchSceneArquitetoWork } from '../../../../scene/arquitetoFormat'
import { transformSceneNodes } from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { addScenePrimitiveStacked } from '../../../../scene/placement'
import { patchSceneVisionarioWork } from '../../../../scene/visionarioFormat'
import { createDocumentEditorStore, type EditorStore } from '../../../../state/editorStore'
import { createScenePersistence } from '../../../../state/scenePersistence'
import { nativeDatabase } from '../../../../testing/nativeDatabase'
import { sceneViewportProbe } from '../../../../testing/sceneViewportProbe'
import type { MoldaPlatformListen } from '../../../appContext'
import { MoldaHostChromeProvider } from '../../../hostChrome'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { SceneWorkshopHost } from '../SceneWorkshopHost'
import { arquitetoBounds } from './arquitetoScene'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'

const c = VISIONARIO_SCENE_COPY
const antes = {
  visionario: VISIONARIO_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  aula: FAIXA_NA_AULA.liga,
}
beforeEach(() => {
  VISIONARIO_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
  globalThis.localStorage?.removeItem('sz:molda:visionario:usadas')
})
afterEach(() => {
  VISIONARIO_FORMATO.grava = antes.visionario
  ARQUITETO_FORMATO.grava = antes.arquiteto
  INVENTOR_FORMATO.grava = antes.inventor
  FAIXA_NA_AULA.liga = antes.aula
})

/** Torre esquerda, porta e torre direita lado a lado (x de −3 a 3), um bloco cada. */
function portao(): MoldaSceneDocument {
  let doc = createSceneProject({ kind: 'empty', name: 'Portão da torre' })
  for (const name of ['torre esquerda', 'porta', 'torre direita'])
    doc = addScenePrimitiveStacked(doc, 'box', name, [])
  for (const [name, x] of [
    ['torre esquerda', -3],
    ['porta', -1],
    ['torre direita', 1],
  ] as const) {
    const id = doc.nodes.find((node) => node.name === name)!.id
    const b = arquitetoBounds(doc, [id])!
    const delta = identityMatrix()
    delta[12] = x - b.min[0]
    delta[13] = -b.min[1]
    delta[14] = -1 - b.min[2]
    doc = transformSceneNodes(doc, [id], delta)
  }
  return doc
}

const glbFalso = async (): Promise<ExportForStudioResult> =>
  ({ ok: true, asset: { bytes: 48 * 1024 } }) as unknown as ExportForStudioResult

function mount({
  asset = portao(),
  aula,
  proposta,
  listen,
  chrome = null,
}: {
  asset?: MoldaSceneDocument
  aula?: boolean
  proposta?: LessonBriefView
  listen?: MoldaPlatformListen
  chrome?: MoldaHostChrome | null
} = {}) {
  const editor = createDocumentEditorStore({
    asset,
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const oficina = (
    <FaiscaSceneWorkshop
      band="visionario"
      editor={editor}
      viewportFactory={probe.factory}
      exportGlb={glbFalso}
      {...(listen ? { listen } : {})}
    />
  )
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'visionario')}>
      <MoldaHostChromeProvider value={chrome}>
        {aula ? (
          <MoldaToolAccessProvider access={undefined}>
            <MoldaFaixaNaAulaProvider aoTerminar={async () => true} proposta={proposta}>
              {oficina}
            </MoldaFaixaNaAulaProvider>
          </MoldaToolAccessProvider>
        ) : (
          oficina
        )}
      </MoldaHostChromeProvider>
    </CreatorPresentationProvider>,
  )
  return {
    editor,
    probe,
    close: () => {
      view.unmount()
      editor.getState().dispose()
    },
  }
}

type Montada = ReturnType<typeof mount>
const doc = (editor: EditorStore<MoldaSceneDocument>) => editor.getState().content
const idOf = (editor: EditorStore<MoldaSceneDocument>, name: string) =>
  doc(editor).nodes.find((node) => node.name === name)!.id
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const tarefas = () => within(screen.getByRole('group', { name: c.tarefas.group }))
const tarefa = (name: string) => fireEvent.click(tarefas().getByRole('button', { name }))
const escolher = (f: Montada, name: string) =>
  act(() => f.probe.ports[0]!.callbacks.select(idOf(f.editor, name), false))
const numeros = () => [...document.querySelectorAll('.mld-numeros dd')].map((dd) => dd.textContent)
const guia = (f: Montada) => f.probe.ports[0]!.referenceGuide
const rodape = () => document.querySelector('.kz-rodape-da-ferramenta p')?.textContent ?? ''
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}
const pronto = async (f: Montada) => waitFor(() => expect(f.probe.ports.length).toBe(1))

describe('Molda do Visionário: quem escolhe a oficina', () => {
  for (const [nome, visionario, exitable, liga, esperado] of [
    ['passo B', true, true, false, true],
    ['passo A do Visionário', false, true, false, false],
    ['bloco de aula com o interruptor desligado', true, false, false, false],
    ['bloco de aula com o interruptor ligado', true, false, true, true],
  ] as const) {
    test(`${nome}: ${esperado ? 'a tela do Visionário' : 'outra oficina'}`, async () => {
      VISIONARIO_FORMATO.grava = visionario
      FAIXA_NA_AULA.liga = liga
      const db = await nativeDatabase({ name: `visionario-host-${nome}` })
      const probe = sceneViewportProbe()
      const source = createSceneProject({ kind: 'empty', name: 'Cena' })
      await createScenePersistence(db.store).save(source, null)
      const host = (
        <SceneWorkshopHost
          store={db.store}
          initialId={source.id}
          viewportFactory={probe.factory}
          exitable={exitable}
        />
      )
      const view = render(
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'visionario')}>
          {exitable ? host : <MoldaFaixaNaAulaProvider>{host}</MoldaFaixaNaAulaProvider>}
        </CreatorPresentationProvider>,
      )
      try {
        await screen.findByRole('heading', { level: 1, name: source.name })
        expect(document.querySelector('[data-mld-faixa="visionario"]') !== null).toBe(esperado)
        expect(
          document.querySelector('.mld-fx--inventor.mld-fx--arquiteto.mld-fx--visionario') !== null,
        ).toBe(esperado)
        expect(screen.queryByRole('group', { name: c.tarefas.group }) !== null).toBe(esperado)
      } finally {
        view.unmount()
        db.close()
      }
    })
  }
})

describe('Molda do Visionário: a tela', () => {
  test('as seis tarefas trocam a coluna e a barra tem Proposta, Decisões, Versões, Entrega e Apoios', async () => {
    const f = mount()
    try {
      await pronto(f)
      expect(
        tarefas()
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Montar', 'Escala', 'Vistas', 'Pintar', 'Animar', 'Testar'])
      for (const id of ['escala', 'vistas', 'pintar', 'animar', 'testar', 'montar'] as const) {
        tarefa(c.tarefas[id])
        expect(screen.getByRole('complementary', { name: c.coluna[id] }) !== null).toBe(true)
        expect(rodape()).toBe(c.frase[id])
      }
      for (const nome of ['Proposta', 'Decisões', 'Versões', 'Entrega', 'Apoios'])
        expect(button(nome)).toBeTruthy()
      // O Arquiteto continua por baixo: o Prever dele mora no Montar como uma chave.
      expect(screen.getByRole('switch', { name: new RegExp(c.prever.nome) })).toBeTruthy()
    } finally {
      f.close()
    }
  })

  test('Montar: os números em metros seguem a escala; o pivô e "ver só a escolhida" no palco', async () => {
    const f = mount()
    try {
      await pronto(f)
      escolher(f, 'torre esquerda')
      // O meio da torre esquerda está em −1 bloco: −1,00 m com 1 m por bloco.
      expect(numeros()).toEqual(['−1,00 m', '0,00 m', '0,00 m', '0°'])
      expect(guia(f)?.pivo).toBeTruthy()
      tarefa(c.tarefas.escala)
      expect(guia(f)?.pivo).toBeNull()
      fireEvent.click(button('0,50 m'))
      expect(doc(f.editor).visionario?.escala).toBe(0.5)
      tarefa(c.tarefas.montar)
      expect(numeros()).toEqual(['−0,50 m', '0,00 m', '0,00 m', '0°'])
      fireEvent.click(button(c.isolar.ver))
      expect(f.probe.ports[0]!.isolation).toEqual([idOf(f.editor, 'torre esquerda')])
      fireEvent.click(button(c.isolar.todas))
      expect(f.probe.ports[0]!.isolation).toBeNull()
    } finally {
      f.close()
    }
  })

  test('Escala: a Guardiã muda com o bloco; escalar ×2 é UM desfazer e não muda os triângulos', async () => {
    const f = mount()
    try {
      await pronto(f)
      tarefa(c.tarefas.escala)
      expect(screen.getByText(c.escala.nota['1'])).toBeTruthy()
      fireEvent.click(button('0,80 m'))
      expect(screen.getByText(c.escala.nota['0.8'])).toBeTruthy()
      expect(undoCount(f.editor)).toBe(1)
      escolher(f, 'porta')
      // A porta tem 1 bloco = 0,80 m; a Guardiã, 1,60 m: não passa.
      expect(screen.getByText(c.escala.naoPassa('0,80 m'))).toBeTruthy()
      fireEvent.click(button('×2'))
      const tabela = screen.getByRole('table')
      expect(tabela.querySelector('[data-crescer="area"]')?.textContent).toContain('×4,00')
      expect(tabela.querySelector('[data-crescer="volume"]')?.textContent).toContain('×8,00')
      const tri = doc(f.editor).nodes.length
      fireEvent.click(button(c.escala.aplicar('×2')))
      const todas = doc(f.editor)
        .nodes.filter((n) => n.kind === 'mesh')
        .map((n) => n.id)
      const b = arquitetoBounds(doc(f.editor), todas)!
      expect(b.max[0] - b.min[0]).toBeCloseTo(12)
      expect(b.min[1]).toBeCloseTo(0)
      expect(doc(f.editor).nodes.length).toBe(tri)
      expect(rodape()).toBe(c.escala.say.aplicado('×2'))
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('Vistas: isométrica e cônica na perspectiva, frente pelo palco, o cartão do que cada uma distorce', async () => {
    const f = mount()
    try {
      await pronto(f)
      tarefa(c.tarefas.vistas)
      const atual = () => document.querySelector('.mld-caixa[data-atual] b')?.textContent
      expect(atual()).toBe(c.vistas.cartao.iso.nome)
      expect(f.probe.ports[0]!.projection.at(-1)).toBe('orthographic')
      fireEvent.click(button(c.vistas.projecoes.conica))
      expect(atual()).toBe(c.vistas.cartao.conica.nome)
      // A Cônica de verdade: o palco troca para a câmera em perspectiva.
      expect(f.probe.ports[0]!.projection.at(-1)).toBe('perspective')
      expect(screen.getByRole('region', { name: c.vistas.distorce })).toBeTruthy()
      fireEvent.click(button('Frente'))
      expect(f.probe.ports[0]!.views.at(-1)).toBe('front')
      expect(atual()).toBe(c.vistas.cartao.frente.nome)
      expect(screen.getByRole('region', { name: c.vistas.naoMostra })).toBeTruthy()
      expect(screen.getByText(c.vistas.medir)).toBeTruthy()
      // Fora das Vistas o palco volta à ortográfica (mover e medir sem perspectiva).
      tarefa(c.tarefas.montar)
      expect(f.probe.ports[0]!.projection.at(-1)).toBe('orthographic')
    } finally {
      f.close()
    }
  })

  test('Cotas (K): nova nesta faixa, a cota entra num desfazer e vai ao guia em metros', async () => {
    const f = mount()
    try {
      await pronto(f)
      escolher(f, 'porta')
      expect(screen.getByText(c.cotas.nova)).toBeTruthy()
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="visionario"]')!, { key: 'k' })
      expect(screen.getByRole('region', { name: c.cotas.nome })).toBeTruthy()
      fireEvent.click(button(c.cotas.usar))
      expect(screen.queryByText(c.cotas.nova)).toBeNull()
      fireEvent.click(button(c.cotas.cotar.y))
      expect(doc(f.editor).visionario?.cotas).toEqual([
        { id: 'k1', peca: idOf(f.editor, 'porta'), eixo: 'y' },
      ])
      expect(guia(f)?.cotas?.map((cota) => cota.rotulo)).toEqual(['1,00 m'])
      expect(screen.getByText(c.cotas.item('porta', 'y', '1,00 m'))).toBeTruthy()
      fireEvent.click(button(c.cotas.cotar.y))
      expect(rodape()).toBe(c.cotas.say.repetida)
      expect(undoCount(f.editor)).toBe(1)
      // Fora da tarefa das medidas, as cotas saem do palco (o documento guarda).
      tarefa(c.tarefas.pintar)
      expect(guia(f)?.cotas).toBeNull()
    } finally {
      f.close()
    }
  })
})

describe('Molda do Visionário: o Corte', () => {
  test('Corte (C) nas Vistas: nova, eixos, régua, inverter e tirar chegam ao palco; nunca no documento', async () => {
    const f = mount()
    try {
      await pronto(f)
      const port = () => f.probe.ports[0]!
      const antes = doc(f.editor)
      tarefa(c.tarefas.vistas)
      // O selo "nova" até o primeiro uso; o botão com a letra do dicionário comum.
      const botao = button(new RegExp(`^${c.corte.nome}`))
      expect(botao.getAttribute('aria-keyshortcuts')).toBe('C')
      expect(botao.getAttribute('title')).toBe('Corte (C)')
      expect(within(botao).getByText(c.corte.nova)).toBeTruthy()
      expect(port().section.at(-1) ?? null).toBeNull()
      fireEvent.click(botao)
      expect(port().section.at(-1)).toEqual({ eixo: 'z', t: 0.5, invertido: false })
      expect(rodape()).toBe(c.corte.say.nova)
      // A carta da novidade: o que faz, quando usar e "Usar no modelo" (fica vista).
      const carta = screen.getByRole('region', { name: c.corte.nome })
      expect(within(carta).getByText(c.corte.faz)).toBeTruthy()
      fireEvent.click(within(carta).getByRole('button', { name: c.corte.usar }))
      expect(screen.queryByRole('region', { name: c.corte.nome })).toBeNull()
      expect(screen.queryByText(c.corte.nova)).toBeNull()
      expect(globalThis.localStorage?.getItem('sz:molda:visionario:usadas')).toContain('corte')
      // Frente | Lado | Cima trocam o eixo do plano.
      const eixos = within(screen.getByRole('group', { name: c.corte.eixos.group }))
      fireEvent.click(eixos.getByRole('button', { name: c.corte.eixos.y }))
      expect(port().section.at(-1)).toEqual({ eixo: 'y', t: 0.5, invertido: false })
      expect(rodape()).toBe(c.corte.say.eixo.y)
      fireEvent.click(eixos.getByRole('button', { name: c.corte.eixos.x }))
      expect(port().section.at(-1)?.eixo).toBe('x')
      // A régua de 0 a 100, com o valor à vista.
      const regua = screen.getByRole('slider', { name: c.corte.onde })
      fireEvent.change(regua, { target: { value: '30' } })
      expect(port().section.at(-1)).toEqual({ eixo: 'x', t: 0.3, invertido: false })
      expect(screen.getByText(c.corte.valor(30))).toBeTruthy()
      fireEvent.click(button(c.corte.inverter))
      expect(port().section.at(-1)).toEqual({ eixo: 'x', t: 0.3, invertido: true })
      expect(button(c.corte.inverter).getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button(c.corte.tirar))
      expect(port().section.at(-1)).toBeNull()
      expect(rodape()).toBe(c.corte.say.tirado)
      expect(screen.queryByRole('slider', { name: c.corte.onde })).toBeNull()
      // Só na tela: o documento é o mesmo e não há passo de desfazer.
      expect(doc(f.editor)).toBe(antes)
      expect(undoCount(f.editor)).toBe(0)
    } finally {
      f.close()
    }
  })

  test('o C liga e tira o Corte (levando às Vistas); Ctrl+C não; trocar de tarefa tira o corte', async () => {
    globalThis.localStorage?.setItem('sz:molda:visionario:usadas', JSON.stringify(['corte']))
    const f = mount()
    try {
      await pronto(f)
      const port = () => f.probe.ports[0]!
      const raiz = document.querySelector('[data-mld-faixa="visionario"]')!
      fireEvent.keyDown(raiz, { key: 'c', ctrlKey: true })
      expect(port().section.filter(Boolean)).toHaveLength(0)
      // Já usado: sem selo nem carta.
      fireEvent.keyDown(raiz, { key: 'c' })
      expect(
        tarefas().getByRole('button', { name: c.tarefas.vistas }).getAttribute('aria-pressed'),
      ).toBe('true')
      expect(port().section.at(-1)).toEqual({ eixo: 'z', t: 0.5, invertido: false })
      expect(screen.queryByText(c.corte.nova)).toBeNull()
      expect(screen.queryByRole('region', { name: c.corte.nome })).toBeNull()
      expect(rodape()).toBe(c.corte.say.on)
      fireEvent.keyDown(raiz, { key: 'C' })
      expect(port().section.at(-1)).toBeNull()
      // De novo, com a vista de cima: o corte nasce no eixo dela.
      fireEvent.click(button('Cima'))
      fireEvent.keyDown(raiz, { key: 'c' })
      expect(port().section.at(-1)).toEqual({ eixo: 'y', t: 0.5, invertido: false })
      // Sair das Vistas tira o corte; voltar não o traz de volta.
      tarefa(c.tarefas.montar)
      expect(port().section.at(-1)).toBeNull()
      tarefa(c.tarefas.vistas)
      expect(port().section.at(-1)).toBeNull()
      expect(button(new RegExp(`^${c.corte.nome}`)).getAttribute('aria-pressed')).toBe('false')
      // O atalho no rodapé, como o das Cotas.
      expect(
        document.querySelector('.kz-rodape-da-ferramenta__teclas')?.textContent ?? '',
      ).toContain(`${c.corte.tecla} ${c.rodape.atalhos.corte}`)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Visionário: o estudo das Cotas', () => {
  test('"Experimentar num estudo" abre o estudo das Cotas e o "Voltar ao modelo" tira as cotas dele', async () => {
    const f = mount()
    try {
      await pronto(f)
      escolher(f, 'porta')
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="visionario"]')!, { key: 'k' })
      const carta = screen.getByRole('region', { name: c.cotas.nome })
      fireEvent.click(within(carta).getByRole('button', { name: c.cotas.experimentar }))
      // O estudo abriu numa cópia, no Montar com as Cotas ligadas; a novidade ficou vista.
      expect(screen.getByText(c.estudo.faixa(c.apoios.estudos.cotas.nome))).toBeTruthy()
      expect(doc(f.editor).versions?.map((v) => v.name)).toEqual([
        c.estudo.nomeVersao(c.apoios.estudos.cotas.nome),
      ])
      expect(screen.queryByRole('region', { name: c.cotas.nome })).toBeNull()
      expect(screen.queryByText(c.cotas.nova)).toBeNull()
      expect(globalThis.localStorage?.getItem('sz:molda:visionario:usadas')).toContain('cotas')
      expect(
        tarefas().getByRole('button', { name: c.tarefas.montar }).getAttribute('aria-pressed'),
      ).toBe('true')
      fireEvent.click(button(c.cotas.cotar.x))
      expect(doc(f.editor).visionario?.cotas).toHaveLength(1)
      // Voltar: a cota do estudo sai junto, num passo só.
      fireEvent.click(button(c.estudo.voltar))
      expect(doc(f.editor).visionario?.cotas).toBeUndefined()
      expect(screen.queryByText(c.estudo.faixa(c.apoios.estudos.cotas.nome))).toBeNull()
      expect(rodape()).toBe(c.estudo.say.voltou)
      expect(undoCount(f.editor)).toBe(3)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Visionário: Testar', () => {
  test('Pessoas: só registra com o consentimento, sem nome, e o resumo conta quem achou', async () => {
    const f = mount()
    try {
      await pronto(f)
      tarefa(c.tarefas.testar)
      const p = c.testar.pessoas
      fireEvent.change(screen.getByRole('textbox', { name: p.tarefa }), {
        target: { value: 'Leve a Guardiã para dentro' },
      })
      expect(screen.queryByRole('form', { name: p.registrar })).toBeNull()
      fireEvent.click(screen.getByRole('switch', { name: p.topou }))
      fireEvent.click(screen.getByRole('switch', { name: p.podeParar }))
      fireEvent.change(screen.getByRole('textbox', { name: p.quem }), {
        target: { value: 'colega da turma' },
      })
      fireEvent.change(screen.getByRole('textbox', { name: p.fez }), {
        target: { value: 'tentou entrar pela janela' },
      })
      fireEvent.click(button(p.bates.nao))
      fireEvent.change(screen.getByRole('textbox', { name: p.barreira }), {
        target: { value: 'a janela chama mais atenção' },
      })
      fireEvent.click(button(p.registrar))
      const testes = doc(f.editor).visionario?.testes ?? []
      expect(testes).toHaveLength(1)
      expect(testes[0]).toMatchObject({
        quem: 'colega da turma',
        pergunta: 'tarefa',
        bate: 'nao',
        barreira: 'a janela chama mais atenção',
      })
      // O consentimento não fica guardado: a próxima pessoa confirma de novo.
      expect(screen.getByRole('switch', { name: p.topou }).getAttribute('aria-checked')).toBe(
        'false',
      )
      expect(JSON.stringify(doc(f.editor).visionario)).not.toContain('topou')
      expect(screen.getByText(p.resumo(0, 1))).toBeTruthy()
      expect(undoCount(f.editor)).toBe(1)
      // A barreira vira o começo de uma decisão no diário do Arquiteto.
      fireEvent.click(button(p.virar))
      expect(screen.getByRole('complementary', { name: 'Decisões e pendências' })).toBeTruthy()
      expect(
        (screen.getByRole('textbox', { name: 'O que vi' }) as HTMLInputElement).value,
      ).toContain('a janela chama mais atenção')
    } finally {
      f.close()
    }
  })

  test('Pessoas: a tarefa que repete a Proposta dá a resposta e fica fora da conta', async () => {
    const asset = patchSceneVisionarioWork(portao(), {
      proposta: {
        objetivo: 'A Guardiã entra pela porta da torre',
        publico: '',
        criterios: [],
        primeira: [],
        fora: [],
      },
    })
    const f = mount({ asset })
    try {
      await pronto(f)
      tarefa(c.tarefas.testar)
      const p = c.testar.pessoas
      fireEvent.change(screen.getByRole('textbox', { name: p.tarefa }), {
        target: { value: 'Entre pela porta' },
      })
      expect(screen.queryByText(p.induz('"porta"')) !== null).toBe(true)
      fireEvent.click(screen.getByRole('switch', { name: p.topou }))
      fireEvent.click(screen.getByRole('switch', { name: p.podeParar }))
      fireEvent.change(screen.getByRole('textbox', { name: p.quem }), {
        target: { value: 'alguém de casa' },
      })
      fireEvent.change(screen.getByRole('textbox', { name: p.fez }), {
        target: { value: 'foi direto' },
      })
      fireEvent.click(button(p.registrar))
      expect(doc(f.editor).visionario?.testes?.[0]?.pergunta).toBe('induz')
      expect(screen.getByText(new RegExp(p.induzidos(1)))).toBeTruthy()
    } finally {
      f.close()
    }
  })

  test('Custo: triângulos com a meta da Proposta e o peso do .glb pelo Conferir', async () => {
    const asset = patchSceneVisionarioWork(portao(), {
      proposta: {
        objetivo: '',
        publico: '',
        criterios: [{ id: 'c1', nome: 'Até 30 triângulos', origem: 'meu' }],
        primeira: [],
        fora: [],
      },
    })
    const f = mount({ asset })
    try {
      await pronto(f)
      tarefa(c.tarefas.testar)
      fireEvent.click(button(c.testar.abas.custo))
      const linha = (id: string) => document.querySelector(`[data-custo="${id}"]`)
      expect(linha('triangulos')?.textContent).toContain('36')
      expect(linha('triangulos')?.getAttribute('data-ok')).toBe('nao')
      expect(linha('pecas')?.textContent).toContain('3')
      await waitFor(() => expect(linha('peso')?.textContent).toContain('48 KB'), {
        timeout: 3000,
      })
      expect(screen.getByText(c.testar.custo.nota)).toBeTruthy()
    } finally {
      f.close()
    }
  })

  test('Coerência: as relações do Arquiteto, a quebrada contada na tarefa', async () => {
    const base = portao()
    const asset = patchSceneArquitetoWork(base, {
      relacoes: [
        {
          id: 'r1',
          tipo: 'encostadas',
          pecas: [
            base.nodes.find((n) => n.name === 'torre esquerda')!.id,
            base.nodes.find((n) => n.name === 'torre direita')!.id,
          ],
        },
      ],
    })
    const f = mount({ asset })
    try {
      await pronto(f)
      const testar = tarefas().getByRole('button', { name: /Testar/ })
      expect(testar.querySelector('.mld-conta')?.textContent).toBe('1')
      fireEvent.click(testar)
      fireEvent.click(button(c.testar.abas.coerencia))
      expect(screen.getByText(c.testar.coerencia.nota)).toBeTruthy()
      expect(screen.queryByText('Quebrou') !== null).toBe(true)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Visionário: painéis, dica e aula', () => {
  test('Proposta: objetivo e critério da pessoa, cada um num desfazer; um painel por vez', async () => {
    const f = mount()
    try {
      await pronto(f)
      fireEvent.click(button('Proposta'))
      const objetivo = screen.getByRole('textbox', { name: c.proposta.objetivo })
      fireEvent.change(objetivo, { target: { value: 'O portão da torre' } })
      fireEvent.blur(objetivo)
      expect(doc(f.editor).visionario?.proposta?.objetivo).toBe('O portão da torre')
      fireEvent.change(screen.getByRole('textbox', { name: c.proposta.novoCriterio }), {
        target: { value: 'Até 600 triângulos' },
      })
      fireEvent.click(button(c.proposta.guardarCriterio))
      expect(doc(f.editor).visionario?.proposta?.criterios).toEqual([
        { id: 'k1', nome: 'Até 600 triângulos', origem: 'meu' },
      ])
      // O MESMO critério no Arquiteto, no mesmo desfazer: as Alternativas votam nele.
      expect(doc(f.editor).arquiteto?.criterios?.map((k) => [k.id, k.estado])).toEqual([
        ['k1', 'hipotese'],
      ])
      expect(undoCount(f.editor)).toBe(2)
      fireEvent.click(button('Decisões'))
      expect(screen.queryByRole('complementary', { name: c.proposta.titulo })).toBeNull()
      fireEvent.click(button('Guardar esta como A'))
      fireEvent.click(
        within(screen.getByRole('group', { name: 'Voto em Até 600 triângulos' })).getByRole(
          'button',
          { name: 'A' },
        ),
      )
      expect(doc(f.editor).arquiteto?.comparacao?.notas).toEqual({ k1: 'A' })
      // O "Outro critério" das Decisões também entra na Proposta, com o mesmo id.
      fireEvent.click(button('Nova decisão'))
      fireEvent.change(screen.getByRole('textbox', { name: 'Decidi' }), {
        target: { value: 'Porta mais clara' },
      })
      fireEvent.change(screen.getByRole('combobox', { name: 'Por qual critério' }), {
        target: { value: '__outro__' },
      })
      fireEvent.change(screen.getByRole('textbox', { name: 'Outro critério' }), {
        target: { value: 'Lê de longe' },
      })
      fireEvent.click(button('Guardar a decisão'))
      const outro = doc(f.editor).arquiteto?.criterios?.find((k) => k.nome === 'Lê de longe')
      expect(outro).toBeTruthy()
      fireEvent.click(button('Proposta'))
      const lista = screen.getByRole('region', { name: c.proposta.criterios })
      expect(within(lista).getByText('Lê de longe')).toBeTruthy()
      fireEvent.click(button('Entrega'))
      expect(screen.queryByRole('complementary', { name: c.proposta.titulo })).toBeNull()
      expect(screen.getByRole('complementary', { name: c.entrega.titulo })).toBeTruthy()
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="visionario"]')!, { key: 'Escape' })
      expect(screen.queryByRole('complementary', { name: c.entrega.titulo })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('Entrega: a ficha com 1 bloco em metros e o crédito com licença e o que mudei', async () => {
    const f = mount()
    try {
      await pronto(f)
      fireEvent.click(button('Entrega'))
      expect(screen.getByText(c.entrega.uso('1,00 m', 36))).toBeTruthy()
      fireEvent.change(screen.getByRole('textbox', { name: c.entrega.novoNome }), {
        target: { value: 'Bandeira para trás' },
      })
      fireEvent.click(button(c.entrega.tipos.zappy))
      fireEvent.change(screen.getByRole('textbox', { name: c.entrega.mudei }), {
        target: { value: 'testei no Prever e não usei' },
      })
      fireEvent.click(button(c.entrega.guardarCredito))
      const ref = doc(f.editor).arquiteto?.referencias?.[0]
      expect(ref).toMatchObject({ nome: 'Bandeira para trás', tipo: 'zappy' })
      expect(doc(f.editor).visionario?.mudei?.[ref!.id]).toBe('testei no Prever e não usei')
      expect(screen.getByText(c.entrega.tipos.zappy, { selector: '.kz-selo' })).toBeTruthy()
      fireEvent.change(screen.getByRole('combobox', { name: c.entrega.licencaDe(ref!.nome) }), {
        target: { value: 'referencia' },
      })
      expect(doc(f.editor).visionario?.licencas?.[ref!.id]).toBe('referencia')
      expect(undoCount(f.editor)).toBe(2)
      expect(button(c.entrega.usar)).toBeTruthy()
    } finally {
      f.close()
    }
  })

  test('Proposta: marcos com Começar/Terminar, o real ±1 e Renegociar com recado, cada um num desfazer', async () => {
    const ouvidos: string[] = []
    const listen: MoldaPlatformListen = ({ textos }) => {
      ouvidos.push(...textos)
      return null
    }
    const f = mount({ listen })
    const m = c.marcos
    const marcos = () => doc(f.editor).visionario?.marcos ?? []
    try {
      await pronto(f)
      fireEvent.click(button('Proposta'))
      const bloco = () => within(screen.getByRole('region', { name: m.titulo }))
      expect(bloco().getByText(m.vazio)).toBeTruthy()
      expect(bloco().getByText(m.estimativas(null))).toBeTruthy()
      // Sem nome, nada muda.
      fireEvent.click(bloco().getByRole('button', { name: m.guardar }))
      expect(rodape()).toBe(m.say.semNome)
      fireEvent.change(bloco().getByRole('textbox', { name: m.nome }), {
        target: { value: 'Portão testado' },
      })
      fireEvent.click(bloco().getByRole('button', { name: m.guardar }))
      expect(marcos()).toEqual([
        {
          id: 'm1',
          nome: 'Portão testado',
          estimativa: 1,
          real: null,
          estado: 'afazer',
          recado: '',
        },
      ])
      fireEvent.click(bloco().getByRole('button', { name: m.de('Começar', 'Portão testado') }))
      expect(marcos()[0]?.estado).toBe('fazendo')
      fireEvent.click(bloco().getByRole('button', { name: m.de('Terminar', 'Portão testado') }))
      expect(marcos()[0]).toMatchObject({ estado: 'feito', real: 1 })
      fireEvent.click(bloco().getByRole('button', { name: m.de(m.levouMais, 'Portão testado') }))
      expect(marcos()[0]?.real).toBe(2)
      expect(bloco().getByText(m.conta(1, 2, 'feito'))).toBeTruthy()
      expect(bloco().getByText(m.estimativas(1))).toBeTruthy()
      // Renegociar o segundo: o recado é obrigatório.
      fireEvent.change(bloco().getByRole('textbox', { name: m.nome }), {
        target: { value: 'Arte da torre' },
      })
      fireEvent.change(bloco().getByRole('spinbutton', { name: m.estimativa }), {
        target: { value: '2' },
      })
      fireEvent.click(bloco().getByRole('button', { name: m.guardar }))
      expect(marcos()[1]).toMatchObject({ id: 'm2', estimativa: 2 })
      fireEvent.click(bloco().getByRole('button', { name: m.de(m.renegociar, 'Arte da torre') }))
      fireEvent.click(bloco().getByRole('button', { name: m.guardarRenegociacao }))
      expect(rodape()).toBe(m.say.semRecado)
      expect(marcos()[1]?.recado).toBe('')
      expect(
        (bloco().getByRole('spinbutton', { name: m.novaEstimativa }) as HTMLInputElement).value,
      ).toBe('3')
      fireEvent.change(bloco().getByRole('textbox', { name: m.recado }), {
        target: { value: 'chega no dia 22' },
      })
      fireEvent.click(bloco().getByRole('button', { name: m.guardarRenegociacao }))
      expect(marcos()[1]).toMatchObject({ estimativa: 3, recado: 'chega no dia 22' })
      expect(bloco().getByText('chega no dia 22')).toBeTruthy()
      expect(rodape()).toBe(m.say.renegociado)
      // Novo, Começar, Terminar, +1, novo e renegociar: seis passos de desfazer.
      expect(undoCount(f.editor)).toBe(6)
      // O nome do marco e o recado são da pessoa: nunca vão ao Ouvir.
      expect(ouvidos.some((t) => t.includes('Portão testado') || t.includes('dia 22'))).toBe(false)
    } finally {
      f.close()
    }
  })

  test('Apoios: "O que eu quero aprender" num desfazer; sem host não há "Como fazer"', async () => {
    const f = mount()
    const a = c.apoios
    try {
      await pronto(f)
      fireEvent.click(button('Apoios'))
      const bloco = () => within(screen.getByRole('region', { name: a.aprender }))
      expect(bloco().getByText(a.aprenderVazio)).toBeTruthy()
      fireEvent.change(bloco().getByRole('textbox', { name: a.aprender }), {
        target: { value: '  girar a porta  pela dobradiça ' },
      })
      fireEvent.click(bloco().getByRole('button', { name: a.anotar }))
      expect(doc(f.editor).visionario?.aprender).toEqual([
        { id: 'a1', texto: 'girar a porta pela dobradiça' },
      ])
      expect(rodape()).toBe(a.say.anotado)
      // Repetida (maiúsculas não contam): nada muda.
      fireEvent.change(bloco().getByRole('textbox', { name: a.aprender }), {
        target: { value: 'Girar a porta pela dobradiça' },
      })
      fireEvent.click(bloco().getByRole('button', { name: a.anotar }))
      expect(doc(f.editor).visionario?.aprender).toHaveLength(1)
      expect(bloco().queryByRole('link')).toBeNull()
      fireEvent.click(
        bloco().getByRole('button', { name: a.tirarAprender('girar a porta pela dobradiça') }),
      )
      expect(doc(f.editor).visionario).toBeUndefined()
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('Apoios: com o host, o "Como fazer" ao lado de cada coisa para aprender navega pelo host', async () => {
    const navegou: string[] = []
    const chrome: MoldaHostChrome = {
      askHelp: { href: '/como-fazer', label: 'Como fazer', onNavigate: () => navegou.push('x') },
      menu: null,
      status: null,
      back: null,
      account: null,
    }
    const asset = patchSceneVisionarioWork(portao(), {
      aprender: [{ id: 'a1', texto: 'Luz e sombra' }],
    })
    const f = mount({ asset, chrome })
    try {
      await pronto(f)
      fireEvent.click(button('Apoios'))
      const bloco = within(screen.getByRole('region', { name: c.apoios.aprender }))
      const link = bloco.getByRole('link', { name: 'Como fazer' })
      expect(link.getAttribute('href')).toBe('/como-fazer')
      fireEvent.click(link)
      expect(navegou).toEqual(['x'])
    } finally {
      f.close()
    }
  })

  test('a dica só quando pedida; o nome da peça nunca vai ao Ouvir da plataforma', async () => {
    const ouvidos: string[] = []
    const listen: MoldaPlatformListen = ({ textos }) => {
      ouvidos.push(...textos)
      return null
    }
    const f = mount({ listen })
    try {
      await pronto(f)
      expect(document.querySelector('.kz-rodape-da-ferramenta .kz-figura')).toBeNull()
      escolher(f, 'porta')
      expect(rodape()).toContain('porta')
      expect(ouvidos.some((t) => t.includes('porta'))).toBe(false)
      fireEvent.click(button(c.rodape.pedir))
      expect(rodape()).toBe(c.dica.montar)
      expect(button(c.rodape.fechar)).toBeTruthy()
    } finally {
      f.close()
    }
  })

  test('aula: a Proposta da parte só para ler, critério meu acrescentado, Pessoas a pedido', async () => {
    FAIXA_NA_AULA.liga = true
    const proposta: LessonBriefView = {
      objetivo: 'O portão da torre',
      publico: 'a turma do 7º ano',
      criterios: ['A Guardiã passa pela porta'],
      pedirTeste: false,
    }
    const f = mount({ aula: true, proposta })
    try {
      await pronto(f)
      tarefa(c.tarefas.testar)
      const abas = within(screen.getByRole('group', { name: c.testar.group }))
      expect(abas.queryByRole('button', { name: c.testar.abas.pessoas })).toBeNull()
      fireEvent.click(button('Proposta'))
      expect(screen.getByText(c.proposta.daParte)).toBeTruthy()
      expect(screen.queryByRole('textbox', { name: c.proposta.objetivo })).toBeNull()
      expect(screen.getByText('O portão da torre')).toBeTruthy()
      expect(
        screen.queryByRole('button', { name: c.proposta.tirar('A Guardiã passa pela porta') }),
      ).toBeNull()
      fireEvent.change(screen.getByRole('textbox', { name: c.proposta.novoCriterio }), {
        target: { value: 'Acha a entrada em 5 segundos' },
      })
      fireEvent.click(button(c.proposta.guardarCriterio))
      expect(doc(f.editor).visionario?.proposta?.criterios.map((k) => k.origem)).toEqual([
        'parte',
        'meu',
      ])
      // Os da parte também viram critérios do Arquiteto (mesmo id `parte-N`) para serem votados.
      expect(doc(f.editor).arquiteto?.criterios?.map((k) => k.id)).toEqual(
        doc(f.editor).visionario?.proposta?.criterios.map((k) => k.id),
      )
      expect(doc(f.editor).arquiteto?.criterios?.[0]?.id).toBe('parte-0')
      // Na aula não há estudo nem "Usar no jogo".
      fireEvent.click(button('Apoios'))
      expect(screen.queryByRole('region', { name: c.apoios.comecar })).toBeNull()
      // Marcos e "O que eu quero aprender" seguem na aula (são do trabalho da pessoa).
      expect(screen.getByRole('region', { name: c.apoios.aprender })).toBeTruthy()
      fireEvent.click(button('Proposta'))
      expect(screen.getByRole('region', { name: c.marcos.titulo })).toBeTruthy()
      // A carta das Cotas sem o "Experimentar num estudo".
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="visionario"]')!, { key: 'k' })
      const carta = screen.getByRole('region', { name: c.cotas.nome })
      expect(within(carta).queryByRole('button', { name: c.cotas.experimentar })).toBeNull()
    } finally {
      f.close()
    }
    const g = mount({ aula: true, proposta: { ...proposta, pedirTeste: true } })
    try {
      await pronto(g)
      tarefa(c.tarefas.testar)
      expect(button(c.testar.abas.pessoas)).toBeTruthy()
    } finally {
      g.close()
    }
  })
})
