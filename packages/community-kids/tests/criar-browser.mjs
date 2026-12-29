import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Criar, Minhas criações e as portas das ferramentas, nas sete faixas, no Chromium. `--fotos` guarda
 * tudo em `.cache/fase1-familias/criar/`; `--so=criar` roda uma tela e `--faixa=faisca`, uma faixa.
 */
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const so = valor('so')
const soFaixa = valor('faixa')

const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const tocar = (nome) => (p) => p.getByRole('button', { name: nome, exact: true }).first().click()

/** [tela, cena, nome da foto, faixas, toques] */
const TELAS = [
  ['criar', 'cheia', 'Criar', FAIXAS],
  ['criar', 'vazia', 'CriarVazio', FAIXAS],
  ['criar', 'fechada', 'CriarFechada', FAIXAS],
  ['criar', 'falha', 'CriarNao', FAIXAS.slice(0, 5)],
  ['criar', 'algumas', 'CriarFaltou', FAIXAS.slice(0, 5)],
  ['criar', 'cheia', 'CriarOpcoes', ['explorador'], tocar('Mais opções de Dragao verde')],
  ['todas', 'cheia', 'CriarTodas', ['explorador']],
  ['todas', 'vazia', 'CriarTodasVazio', ['explorador']],
  ['todas', 'falha', 'CriarTodasNao', ['explorador']],
  ['ferramentas', 'cheia', 'CriarPorFerramenta', ['construtor', 'inventor', 'arquiteto']],
  ['ferramentas', 'falha', 'CriarPorFerramentaNao', ['construtor']],
  ['porta', 'acesso', 'FerFechada', FAIXAS],
  ['porta', 'guardada', 'FerGuardada', ['explorador', 'construtor', 'realizador']],
  ['porta', 'faixa', 'FerFaixa', ['explorador', 'construtor', 'inventor']],
  ['porta', 'semblocos', 'FerSemBlocos', ['explorador', 'construtor']],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/criar-browser.tsx',
    artifacts: 'criar',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      roteiros: TELAS.filter(([tela]) => !so || tela === so).flatMap(
        ([tela, cena, nome, faixas, toques]) =>
          faixas
            .filter((faixa) => !soFaixa || faixa === soFaixa)
            .map((faixa) => ({
              nome: `${nome}-${faixa}`,
              endereco: `faixa=${faixa}&tela=${tela}&cena=${cena}`,
              toques,
            })),
      ),
    }),
)
console.log('Criar e Minhas criações conferidos no navegador.')
