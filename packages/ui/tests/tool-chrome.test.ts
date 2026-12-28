/**
 * Contrato de `src/styles/tool-chrome.css` (07/09/2026), lido como TEXTO (o pacote não tem DOM
 * de teste, e uma folha de tokens se prova pela forma): os tokens do escuro são os mesmos do
 * claro, os cinco escopos de tema de cada ferramenta estão nos dois blocos, o escuro vem DEPOIS
 * do claro (empate de especificidade no `html.dark`), todo token usado está declarado, nada de
 * `in oklch`/`!important`, uma camada `components` só, e quem embarca ferramentas importa a
 * folha DEPOIS dos primitivos e ANTES do CSS dos pacotes.
 *
 * Desde 11/09/2026 (o desenho das telas-modelo): as faixas existem nos dois temas, as cores de
 * assinatura moram só nas constantes, as pílulas são chapadas nos editores e têm o 3D do
 * Brilliant só nas galerias, o alvo cresce para 44px no toque e o botão do menu é um quadrado
 * dentro do conteúdo, não mais a aba colada.
 */
import { describe, expect, it } from 'bun:test'
import { join } from 'node:path'

const HERE = import.meta.dir
const css = await Bun.file(join(HERE, '../src/styles/tool-chrome.css')).text()
const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '')

function bloco(ancora: string): { seletor: string; corpo: string } {
  const i = semComentarios.indexOf(ancora)
  if (i < 0) throw new Error(`âncora não encontrada: ${ancora}`)
  const abre = semComentarios.indexOf('{', i)
  const fecha = semComentarios.indexOf('}', abre)
  const anterior = semComentarios.lastIndexOf('}', i)
  return {
    seletor: semComentarios.slice(anterior + 1, abre).trim(),
    corpo: semComentarios.slice(abre + 1, fecha),
  }
}

const tokensDe = (corpo: string): string[] =>
  [...corpo.matchAll(/(--sz-tool-[\w-]+)\s*:/g)].map((m) => m[1] ?? '').sort()

const ESCOPOS_CLAROS = [
  ':root',
  '[data-sz-theme="light"]',
  '[data-pinta-theme="light"]',
  '[data-molda-theme="light"]',
  '.pensa-theme-light',
]
const ESCOPOS_ESCUROS = [
  '.dark',
  '[data-sz-theme="dark"]',
  '[data-pinta-theme="dark"]',
  '[data-molda-theme="dark"]',
  '.pensa-theme-dark',
]

describe('tool-chrome.css: tokens', () => {
  const claro = bloco('.pensa-theme-light {')
  const escuro = bloco('.pensa-theme-dark {')
  const geometria = bloco(':root {')

  it('o escuro declara EXATAMENTE os tokens do claro (derivados inclusive)', () => {
    expect(tokensDe(escuro.corpo)).toEqual(tokensDe(claro.corpo))
    expect(tokensDe(claro.corpo).length).toBeGreaterThan(15)
  })

  it('os cinco escopos de tema de cada ferramenta estão nos dois blocos', () => {
    for (const s of ESCOPOS_CLAROS) expect(claro.seletor).toContain(s)
    for (const s of ESCOPOS_ESCUROS) expect(escuro.seletor).toContain(s)
  })

  it('o escuro vem DEPOIS do claro (no html.dark vence a ordem)', () => {
    expect(semComentarios.indexOf('.pensa-theme-dark {')).toBeGreaterThan(
      semComentarios.indexOf('.pensa-theme-light {'),
    )
  })

  it('todo token usado no arquivo está declarado (claro + geometria)', () => {
    const declarados = new Set([...tokensDe(claro.corpo), ...tokensDe(geometria.corpo)])
    const usados = new Set(
      [...semComentarios.matchAll(/var\(\s*(--sz-tool-[\w-]+)/g)].map((m) => m[1] ?? ''),
    )
    expect(usados.size).toBeGreaterThan(20)
    for (const u of usados) expect(declarados.has(u)).toBe(true)
  })

  it('sem `in oklch`, sem !important, sem bloco de tema do Tailwind', () => {
    expect(semComentarios).not.toMatch(/color-mix\(in oklch/)
    expect(semComentarios).not.toContain('!important')
    expect(semComentarios).not.toContain('@theme')
  })

  it('as três faixas existem nos DOIS temas, e o escuro é literal (o kids já mediu)', () => {
    for (const faixa of ['creme', 'ceu', 'lilas']) {
      expect(claro.corpo).toContain(`--sz-tool-band-${faixa}: var(--sz-kids-`)
      expect(escuro.corpo).toMatch(new RegExp(`--sz-tool-band-${faixa}: oklch\\(`))
    }
    // O fio do cartão some no claro e aparece no escuro (a `--borda-carta` do kids).
    expect(claro.corpo).toContain('--sz-tool-card-edge: transparent')
    expect(escuro.corpo).toContain('--sz-tool-card-edge: var(--sz-tool-line)')
  })

  it('as cores de assinatura e o amarelo do novo moram SÓ nas constantes (fundo não troca de tema)', () => {
    for (const nome of ['sig-estudio', 'sig-pinta', 'sig-pensa', 'sig-molda', 'new', 'on-new']) {
      expect(geometria.corpo).toContain(`--sz-tool-${nome}:`)
      expect(claro.corpo).not.toContain(`--sz-tool-${nome}:`)
      expect(escuro.corpo).not.toContain(`--sz-tool-${nome}:`)
    }
  })

  it('o alvo das receitas novas é 40px no mouse e 44px com o dedo, ou o toque da faixa', () => {
    // Sem host com faixa, os 40px de sempre; com faixa, o `--fx-toque` dela (12/12/2026).
    expect(geometria.corpo).toContain('--sz-tool-hit: var(--fx-toque, 2.5rem)')
    const i = semComentarios.indexOf('@media (any-pointer: coarse)')
    expect(i).toBeGreaterThan(-1)
    // Fora da camada: é token, e o bloco de constantes também é sem camada.
    expect(i).toBeLessThan(semComentarios.indexOf('@layer components {'))
    // Com o dedo, nunca menos de 44px, mesmo no Realizador (40px).
    expect(semComentarios.slice(i)).toMatch(
      /^@media \(any-pointer: coarse\) \{\s*:root \{\s*--sz-tool-hit: max\(var\(--fx-toque, 0px\), 2\.75rem\);\s*\}/,
    )
  })

  it('o raio dos cartões das galerias e a altura do degrau seguem a faixa', () => {
    expect(geometria.corpo).toContain('--sz-tool-radius-card-md: var(--fx-raio, 1.25rem)')
    expect(semComentarios).toContain('--sz-3d-altura: var(--fx-relevo, 4px)')
    expect(semComentarios).toContain('--sz-3d-altura: calc(var(--fx-relevo, 4px) + 1px)')
  })
})

describe('tool-chrome.css: receitas', () => {
  it('uma camada components só, e nenhuma receita fora dela', () => {
    const camadas = semComentarios.match(/@layer components \{/g) ?? []
    expect(camadas.length).toBe(1)
    expect(semComentarios.indexOf('.sz-tool-')).toBeGreaterThan(
      semComentarios.indexOf('@layer components {'),
    )
  })

  it('o botão do menu é o QUADRADO da imagem, com a mesma forma da seta de voltar', () => {
    // Um bloco só para os três: menu, voltar e os outros quadrados de ícone.
    const quadrado = bloco('.sz-tool-back {')
    expect(quadrado.seletor).toContain('.sz-tool-btn-menu')
    expect(quadrado.seletor).toContain('.sz-tool-icon-btn')
    expect(quadrado.corpo).toContain('width: var(--sz-tool-hit)')
    expect(quadrado.corpo).toContain('height: var(--sz-tool-hit)')
    expect(quadrado.corpo).toContain('border-radius: var(--sz-tool-radius-control)')
    // Branco dentro da faixa, céu diluído sobre barra branca (a mesma variável).
    expect(quadrado.corpo).toContain('background: var(--sz-tool-quiet)')
    expect(bloco('.sz-tool-band {').corpo).toContain('--sz-tool-quiet: var(--sz-tool-surface)')
    const pressionado = bloco('.sz-tool-btn-menu[aria-pressed="true"] {')
    expect(pressionado.corpo).toContain('var(--sz-tool-accent-tint)')
    expect(pressionado.corpo).toContain('var(--sz-tool-accent-line)')
    expect(pressionado.corpo).toContain('color: var(--sz-tool-accent)')
    expect(bloco('.sz-tool-btn-menu[data-tooltip]::after {').corpo).toContain(
      'content: attr(data-tooltip)',
    )
    expect(
      bloco('.sz-tool-btn-menu[data-tooltip]:is(:hover, :focus-visible)::after {').corpo,
    ).toContain('visibility: visible')
  })

  it('o botão do menu deixou de ser a ABA colada na barra lateral (11/09/2026)', () => {
    expect(semComentarios).not.toContain('--sz-tool-inset')
    expect(semComentarios).not.toContain('border-start-start-radius: 0')
    expect(semComentarios).not.toContain('border-end-start-radius: 0')
    expect(semComentarios).not.toMatch(/margin-inline-start:\s*calc\(-1/)
  })

  it('a legend dos chips flutua (inline com os chips, não numa linha acima)', () => {
    expect(bloco('.sz-tool-chips > legend {').corpo).toContain('float: left')
  })

  it('as pílulas, os chips, a busca, o ordenar e o selo são pílulas no alvo novo', () => {
    // `.sz-tool-select {` casa primeiro com o bloco que ele divide com a busca.
    for (const ancora of [
      '.sz-tool-pill {',
      '.sz-tool-chip {',
      '.sz-tool-select {',
      '.sz-tool-status {',
    ]) {
      const { corpo } = bloco(ancora)
      expect(corpo).toContain('min-height: var(--sz-tool-hit)')
      expect(corpo).toContain('border-radius: var(--sz-tool-radius-pill)')
    }
  })

  it('as pílulas são CHAPADAS, e o 3D do Brilliant (11/09/2026) mora SÓ nas galerias', () => {
    // Cada regra com o seletor INTEIRO (do fim da anterior até a chave): é o seletor que diz
    // se ela vale dentro das faixas das galerias ou em qualquer lugar (os editores).
    const regras = [...semComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(([, seletor = '', corpo = '']) => ({ seletor: seletor.trim(), corpo }))
      .filter(({ seletor }) => seletor.includes('.sz-tool-pill'))
    expect(regras.length).toBeGreaterThanOrEqual(8) // anti-vácuo: base, variantes e hovers
    for (const { seletor, corpo } of regras) {
      expect(corpo).not.toContain('gradient')
      // Fora das faixas, nenhuma sombra: os editores ficam planos (decisão dela).
      if (!seletor.includes('.sz-tool-bands')) expect(corpo).not.toContain('box-shadow')
    }
    // Anti-vácuo do relevo: existe, é das galerias, e a pílula primária desce no degrau da ação.
    const relevo = regras.filter(
      ({ seletor, corpo }) => seletor.includes('.sz-tool-bands') && corpo.includes('box-shadow'),
    )
    expect(relevo.length).toBe(1)
    expect(relevo[0]?.corpo).toContain('var(--sz-3d-degrau)')
    expect(bloco('.sz-tool-bands .sz-tool-pill--primary {').corpo).toContain(
      '--sz-3d-degrau: var(--sz-tool-cta-degrau)',
    )
    // Os chips de filtro são abas: planos até dentro das galerias.
    for (const { seletor, corpo } of relevo) {
      expect(seletor).not.toContain('.sz-tool-chip')
      expect(corpo).not.toContain('.sz-tool-chip')
    }
  })

  it('o cartão "novo" NÃO anda no hover nem no aperto: cartão de grade não pode tremer', () => {
    // 14/09/2026: o cartão é a única peça de GRADE com relevo, e grade tem aresta longa. Com
    // 1px de movimento, o ponteiro parado na borda de baixo entra e sai do hover várias vezes
    // por segundo — é o "cursor tremendo" que ela relatou no Pensa. A sombra e a borda ficam.
    const regras = [...semComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
      ([, seletor = '', corpo = '']) => ({ seletor: seletor.trim(), corpo }),
    )
    const trava = regras.findIndex(
      ({ seletor, corpo }) =>
        seletor.includes('.sz-tool-card--new') &&
        seletor.includes(':hover') &&
        /translate:\s*none/.test(corpo),
    )
    expect(trava).toBeGreaterThanOrEqual(0)
    expect(regras[trava]?.corpo).toMatch(/transform:\s*none/)
    // E ela vence: vem DEPOIS de toda regra que dá `translate` ao cartão (mesma especificidade).
    const ultimoMovimento = regras.reduce(
      (indice, { seletor, corpo }, atual) =>
        seletor.includes('.sz-tool-card--new') && /translate:\s*0/.test(corpo) ? atual : indice,
      -1,
    )
    expect(trava).toBeGreaterThan(ultimoMovimento)
  })

  it('as receitas ANTIGAS saíram na limpeza do lote (11/09/2026), com os tokens que só elas liam', () => {
    // O secundário de borda 2px com sombra dura, a pílula 3D, o painel e o pulo no hover.
    expect(semComentarios).not.toMatch(/\.sz-tool-btn(?!-menu)/)
    expect(semComentarios).not.toContain('.sz-tool-panel')
    expect(semComentarios).not.toContain('.sz-tool-pop')
    for (const token of [
      '--sz-tool-control:',
      '--sz-tool-shadow-control',
      '--sz-tool-shadow-card',
      '--sz-tool-shadow-cta',
      '--sz-tool-cta-shade',
      '--sz-tool-line-shade',
    ]) {
      expect(semComentarios).not.toContain(token)
    }
    // Anti-vácuo: o botão do menu (o único `sz-tool-btn-*` que ficou) continua de pé.
    expect(semComentarios).toContain('.sz-tool-btn-menu')
  })

  it('o chip ativo é o azul da marca cheio, e continua cheio no hover', () => {
    const ativo = bloco('.sz-tool-chip[aria-pressed="true"],')
    expect(ativo.seletor).toContain(':hover')
    expect(ativo.corpo).toContain('background: var(--sz-tool-cta)')
    expect(ativo.corpo).toContain('color: var(--sz-tool-on-cta)')
  })
})

describe('nenhum pacote usa uma receita que a folha não tem mais', () => {
  // Classe sem receita não quebra nada em teste nenhum: o botão só aparece sem desenho. Por isso
  // a varredura lê o código-fonte de quem consome a folha (como texto, sem importar nada).
  const PACOTES = ['studio', 'pinta', 'pensa', 'molda', 'community-kids']
  const REMOVIDAS = [/\bsz-tool-btn(?!-menu)\b/, /\bsz-tool-panel\b/, /\bsz-tool-pop\b/]
  for (const pacote of PACOTES) {
    it(`${pacote}: sem .sz-tool-btn, -3d, .sz-tool-panel nem .sz-tool-pop`, async () => {
      const raiz = join(HERE, '../..', pacote, 'src')
      const achados: string[] = []
      let lidos = 0
      for await (const arquivo of new Bun.Glob('**/*.{ts,tsx,css}').scan({ cwd: raiz })) {
        // Teste não é consumidor de estilo (e é lá que se confere a AUSÊNCIA da classe).
        if (/\.test\.tsx?$/.test(arquivo)) continue
        lidos++
        // Comentário também não (a história de uma receita que saiu pode citar o nome dela).
        const texto = (await Bun.file(join(raiz, arquivo)).text())
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/(^|[^:])\/\/.*$/gm, '$1')
        for (const re of REMOVIDAS) {
          if (re.test(texto)) achados.push(`${pacote}/src/${arquivo} (${re.source})`)
        }
      }
      expect(lidos).toBeGreaterThanOrEqual(5) // anti-vácuo: a pasta existe e tem código (o pensa tem 10)
      expect(achados).toEqual([])
    })
  }
})

describe('quem embarca ferramentas importa a folha na ordem certa', () => {
  const hosts: Array<[string, string]> = [
    ['../../community-kids/src/app/globals.css', 'studio/src/styles/studio.css'],
    ['../../pinta/playground/styles.css', 'pinta.css'],
    ['../../studio/playground/styles.css', 'studio.css'],
    ['../../molda/playground/styles.css', 'molda.css'],
    ['../../pensa/playground/styles.css', 'pensa.css'],
  ]
  for (const [arquivo, cssDoPacote] of hosts) {
    it(`${arquivo}: theme-kids -> tool-chrome -> ${cssDoPacote}`, async () => {
      const texto = await Bun.file(join(HERE, arquivo)).text()
      const iKids = texto.indexOf('theme-kids.css')
      const iTool = texto.indexOf('tool-chrome.css')
      const iPacote = texto.indexOf(cssDoPacote)
      expect(iKids).toBeGreaterThan(-1)
      expect(iTool).toBeGreaterThan(iKids)
      expect(iPacote).toBeGreaterThan(iTool)
    })
  }
})

describe('a missão do Pensa é a mesma peça nas três oficinas', () => {
  // Texto, sem importar nada: um painel que volta a ter casca própria não quebra teste nenhum.
  const OFICINAS = [
    '../../pinta/src/components/TaskBriefPanel.tsx',
    '../../studio/src/studio/TaskGuidePanel.tsx',
    '../../member-shell/src/components/creator/molda-mission-guide.tsx',
  ]
  for (const arquivo of OFICINAS) {
    it(arquivo, async () => {
      const texto = await Bun.file(join(HERE, arquivo)).text()
      expect(texto).toContain('<PensaMissionPanel')
      expect(texto).not.toMatch(/sz-tool-(mission|guide)/)
    })
  }
  it('a folha das ferramentas não tem mais a casca antiga', () => {
    expect(semComentarios).not.toMatch(/sz-tool-(mission|guide)/)
  })
  it('o Molda usa o guia compartilhado sem uma cópia no Kids', async () => {
    const cliente = await Bun.file(
      join(HERE, '../../member-shell/src/components/creator/molda-client.tsx'),
    ).text()
    expect(cliente).toContain("from './molda-mission-guide'")
    expect(cliente).toContain('<MoldaMissionGuide')
    expect(
      await Bun.file(
        join(HERE, '../../community-kids/src/components/kids/molda-mission-guide.tsx'),
      ).exists(),
    ).toBe(false)
  })
})
