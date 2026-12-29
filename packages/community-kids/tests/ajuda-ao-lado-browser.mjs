import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * A ajuda e a missão ao lado do trabalho, nas sete faixas, no Chromium. `--fotos` guarda tudo em
 * `.cache/fase1-familias/ajuda-ao-lado/`; `--faixa=faisca` roda uma faixa.
 */
const soFaixa = process.argv.find((a) => a.startsWith('--faixa='))?.split('=')[1]

const COLUNA = ['explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
const abrir = (p) => p.getByRole('button', { name: /^(Me ajuda|Como fazer)$/ }).click()
const assunto = async (p) => {
  await abrir(p)
  await p.getByRole('button', { name: 'Trocar a carinha' }).click()
  await p.getByText('Toque em Carinhas').waitFor()
}

/** [nome da foto, endereço, faixas, toques] */
const TELAS = [
  ['EdAjuda', 'ferramenta=pinta', ['faisca', ...COLUNA], abrir],
  ['EdAjudaEstudio', 'ferramenta=estudio', ['faisca', 'explorador', 'realizador'], abrir],
  ['EdAjudaMolda', 'ferramenta=molda', ['faisca', 'explorador', 'inventor'], abrir],
  ['EdAjudaPensa', 'ferramenta=pensa', ['explorador', 'arquiteto'], abrir],
  ['EdAjudaSonora', 'ferramenta=sonora', ['faisca', 'explorador', 'inventor'], abrir],
  ['EdAjudaAssunto', 'ferramenta=pinta', ['explorador', 'inventor'], assunto],
  ['EdAjudaPresa', 'ferramenta=pinta&lugar=nao', ['explorador'], abrir],
  ['EdMissao', 'ferramenta=pinta&missao=aberta', COLUNA],
  ['EdMissaoPronta', 'ferramenta=pinta&missao=pronta', ['explorador', 'inventor']],
  ['EdMissaoFechada', 'ferramenta=pinta&missao=fechada', ['explorador', 'arquiteto']],
]

const ASSUNTOS = [
  ['pinta-carinha', 'Trocar a carinha', 'pinta'],
  ['pinta-camada', 'Usar uma camada nova', 'pinta'],
  ['pinta-tamanho', 'Trocar o tamanho do desenho', 'pinta'],
  ['estudio-gaveta', 'Achar um bloco', 'estudio-completo'],
  ['estudio-som', 'Pôr um som no jogo', 'estudio-completo'],
  ['molda-cone', 'Deitar o cone', 'molda'],
  ['molda-cor', 'Pintar uma peça', 'molda'],
  ['pensa-grupo', 'Juntar ideias num grupo', 'pensa'],
].map(([slug, title, toolRef], position) => ({
  id: slug,
  slug,
  title,
  toolRef,
  position,
  collectionId: 'c',
  collectionSlug: 'c',
  summary: 'O passo a passo com as telas da ferramenta.',
  keywords: [],
  searchText: title,
  updatedAt: '2026-12-25T12:00:00.000Z',
}))

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/ajuda-ao-lado-browser.tsx',
    artifacts: 'ajuda-ao-lado',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, url, send) => {
      const slug = url.pathname.split('/api/ajuda/assuntos')[1]
      if (slug === undefined) return send({ error: { code: 'NOT_USED' } }, 404)
      if (!slug) return send({ tutorials: ASSUNTOS })
      return send({
        ...ASSUNTOS.find((um) => `/${um.slug}` === slug),
        steps: [
          { id: 'a', title: 'Toque em Carinhas', body: 'O botão fica embaixo do desenho.' },
          { id: 'b', title: 'Escolha uma carinha', body: 'Feliz, triste ou brava.' },
        ],
      })
    },
  },
  (navegador) =>
    conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      roteiros: TELAS.flatMap(([nome, endereco, faixas, toques]) =>
        faixas
          .filter((faixa) => !soFaixa || faixa === soFaixa)
          .map((faixa) => ({
            nome: `${nome}-${faixa}`,
            endereco: `faixa=${faixa}&${endereco}`,
            toques,
          })),
      ),
    }),
)
console.log('A ajuda e a missão ao lado do trabalho conferidas no navegador.')
