import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { esperar, percorrerTelas } from './fixtures/percorrer-telas.mjs'

/**
 * As oficinas ao vivo nas sete faixas no Chromium. Confere o de sempre
 * (`fixtures/percorrer-telas.mjs`) e, com `--fotos`, guarda tudo em `.cache/fase1-familias/oficinas/`.
 */
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const ROTEIRO = [
  ['agenda', 'cheia', 'Oficinas', esperar('Vamos fazer um robô')],
  ['agenda', 'marcada', 'OficinasMarcada', esperar('O robô ganha uma missão')],
  ['agenda', 'vazia', 'OficinasVazio', esperar(/oficina (aparece|por|vai aparecer)/)],
  ['agenda', 'falha', 'OficinasNao', esperar('As oficinas não vieram agora')],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/oficinas-browser.tsx',
    artifacts: 'oficinas',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    percorrerTelas(
      navegador,
      FAIXAS.flatMap((faixa) => ROTEIRO.map((roteiro) => [faixa, ...roteiro])),
    ),
)
console.log('As oficinas conferidas no navegador.')
