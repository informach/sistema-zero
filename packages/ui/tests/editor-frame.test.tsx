import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  EditorFrameBar,
  EditorFrameFooter,
  EditorFrameHeader,
  type EditorFrameInfo,
} from '../src/components/ui/editor-frame'

/**
 * A moldura dos editores do Família (lote D do Pensa do Família, 17/12/2026): a marcação das três
 * peças e o contrato da folha (`.sz-ed-*` em `tool-chrome.css`). O teclado do seletor e o lápis
 * são conferidos no navegador (`familia/tests/editor-frame-browser.mjs`).
 */
const FRAME: EditorFrameInfo = {
  tool: 'pinta',
  tools: [
    {
      key: 'pensa',
      nome: 'Pensa',
      descricao: 'Ideias e planos',
      href: '/pensa',
      colecao: 'Meus planos',
      acao: { nome: 'Montar plano de jogo', icone: 'plano' },
    },
    {
      key: 'pinta',
      nome: 'Pinta',
      descricao: 'Desenhos',
      href: '/pinta',
      colecao: 'Meus desenhos',
      acao: { nome: 'Ver desenho', icone: 'olho' },
    },
  ],
}

const nada = () => {}

describe('EditorFrameHeader', () => {
  const html = renderToStaticMarkup(
    <EditorFrameHeader
      frame={FRAME}
      back={{ label: 'Voltar para Criar', href: '/criar', onNavigate: nada }}
      title="Fundo da praia"
      onRename={nada}
      save={{ state: 'saved', text: 'Guardado na conta' }}
      onCollection={nada}
      prefs={<button type="button">Apoios</button>}
    />,
  )

  test('voltar, a ferramenta com o seletor, o título com o lápis, o estado, a coleção', () => {
    expect(html).toContain('href="/criar"')
    expect(html).toContain('aria-label="Voltar para Criar"')
    expect(html).toContain('aria-label="Trocar de ferramenta. Agora: Pinta"')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('Fundo da praia')
    expect(html).toContain('aria-label="Mudar o nome"')
    expect(html).toContain('Guardado na conta')
    expect(html).toContain('data-state="saved"')
    expect(html).toContain('Meus desenhos')
    expect(html).toContain('Apoios')
    expect(html).toContain('data-sz-ed-tool="pinta"')
  })

  test('sem `onRename` o título fica sem lápis; sem `onCollection`, sem coleção', () => {
    const quieto = renderToStaticMarkup(<EditorFrameHeader frame={FRAME} title="Tartaruga 3D" />)
    expect(quieto).toContain('Tartaruga 3D')
    expect(quieto).not.toContain('Mudar o nome')
    expect(quieto).not.toContain('Meus desenhos')
  })
})

describe('EditorFrameBar e EditorFrameFooter', () => {
  test('a barra é um grupo com nome; Desfazer e Refazer moram no fim', () => {
    const html = renderToStaticMarkup(
      <EditorFrameBar label="Comandos do Pinta" end={<button type="button">Desfazer</button>}>
        <button type="button">Baixar</button>
      </EditorFrameBar>,
    )
    expect(html).toContain('role="group"')
    expect(html).toContain('aria-label="Comandos do Pinta"')
    expect(html.indexOf('Baixar')).toBeLessThan(html.indexOf('sz-ed-bar__end'))
    expect(html.indexOf('sz-ed-bar__end')).toBeLessThan(html.indexOf('Desfazer'))
  })

  test('o rodapé dá a ação principal da ferramenta, com o texto trocável', () => {
    const html = renderToStaticMarkup(
      <EditorFrameFooter frame={FRAME} onAction={nada}>
        <span>100%</span>
      </EditorFrameFooter>,
    )
    expect(html).toContain('Ver desenho')
    expect(html).toContain('class="sz-ed-go"')
    const parado = renderToStaticMarkup(
      <EditorFrameFooter frame={{ ...FRAME, tool: 'pensa' }} onAction={nada} actionDisabled />,
    )
    expect(parado).toContain('Montar plano de jogo')
    expect(parado).toContain('disabled=""')
    const outro = renderToStaticMarkup(
      <EditorFrameFooter
        frame={FRAME}
        onAction={nada}
        actionLabel="Voltar a editar"
        actionIcon="pencil"
      />,
    )
    expect(outro).toContain('Voltar a editar')
    expect(outro).not.toContain('Ver desenho')
    expect(outro).not.toContain('aria-describedby')
  })

  test('o motivo da ação desligada fica escrito e vira a descrição do botão', () => {
    const html = renderToStaticMarkup(
      <EditorFrameFooter
        frame={FRAME}
        onAction={nada}
        actionDisabled
        actionHint="O jogo ainda está carregando."
      />,
    )
    const id = /<span id="([^"]+)" class="sz-ed-hint">O jogo ainda está carregando\.<\/span>/.exec(
      html,
    )?.[1]
    expect(Boolean(id)).toBe(true)
    expect(html).toContain(`aria-describedby="${id}"`)
  })
})

describe('tool-chrome.css: a moldura do Família', () => {
  test('as cores leem os papéis do Família e cada ferramenta tem a sua', async () => {
    const css = await Bun.file(join(import.meta.dir, '../src/styles/tool-chrome.css')).text()
    const i = css.indexOf('A MOLDURA DOS EDITORES DO FAMÍLIA')
    expect(i).toBeGreaterThan(-1)
    const bloco = css.slice(i, css.indexOf('A voluntary access support'))
    for (const papel of [
      '--sz-familia-dark',
      '--sz-familia-line',
      '--sz-familia-ink',
      '--sz-familia-action',
      '--sz-familia-card',
    ])
      expect(bloco).toContain(`var(${papel},`)
    for (const [tool, cor] of [
      ['pensa', '#d97a00'],
      ['pinta', '#6b3fd1'],
      ['molda', '#0e7c86'],
      ['estudio', '#1b5cf3'],
      ['sonora', '#c8246f'],
      ['meu-computador', '#0b7a54'],
    ])
      expect(bloco).toMatch(
        new RegExp(`\\[data-sz-ed-tool="${tool}"\\] \\{\\s*--sz-ed-tool: ${cor};`),
      )
    // Os nomes encolhidos ficam para o leitor de tela: recorte, nunca `display: none`.
    expect(bloco).not.toMatch(/\.sz-ed-(util__text|tool__name)[^{]*\{[^}]*display:\s*none/)
    // Nenhuma regra da moldura fora das classes dela (o Kids não muda).
    const seletores = [...bloco.matchAll(/^([^{}\n]*)\{/gm)]
      .map((m) => (m[1] ?? '').trim())
      .filter((s) => s && !s.startsWith('@'))
    expect(seletores.length).toBeGreaterThan(30)
    for (const s of seletores) expect(/sz-ed-|data-sz-ed-tool/.test(s)).toBe(true)
  })
})
