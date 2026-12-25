import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { depois, esperar, percorrerTelas, tocar } from './fixtures/percorrer-telas.mjs'

/**
 * O Meu espaço nas sete faixas no Chromium: a página, conquistas, dias seguidos, do meu jeito, o
 * diário, os certificados e o ranking. Confere o de sempre (`fixtures/percorrer-telas.mjs`) e, com
 * `--fotos`, guarda tudo em `.cache/fase1-familias/espaco/`.
 */
const mudarNome = depois(tocar(/mudar .*nome/i), (p) => p.getByRole('dialog').waitFor())

const CERTIFICADOS = [
  ['certificados', 'cheia', 'Certificados', esperar('O robô explorador')],
  ['certificados', 'um', 'CertificadosUm', esperar('O robô explorador')],
  ['certificados', 'conferindo', 'CertificadosConferindo', esperar('O robô explorador')],
  ['certificados', 'vazia', 'CertificadosVazio', esperar('O primeiro vai aparecer aqui!')],
  ['certificados', 'falha', 'CertificadosNao', esperar('Os certificados não vieram agora')],
  [
    'certificados',
    'cheia',
    'CertificadoAberto',
    depois(tocar('Mostrar o certificado de O robô explorador'), esperar('terminou o curso')),
  ],
]
const RANKING = [
  ['ranking', 'cheia', 'Ranking'],
  [
    'ranking',
    'cheia',
    'RankingMes',
    depois((p) => p.getByRole('tab', { name: 'Ranking do mês' }).click(), esperar('980 XP')),
  ],
  ['ranking', 'vazia', 'RankingVazio'],
  ['ranking', 'falha', 'RankingPausa'],
  ['ranking', 'desligado', 'RankingDesligado'],
  ['ranking', 'fora', 'RankingFora'],
  ['ranking', 'conferir', 'RankingConferir'],
]
const DO_EXPLORADOR = [
  ['espaco', 'cheia', 'Espaco'],
  ['espaco', 'vazia', 'EspacoNovo'],
  ['espaco', 'cheia', 'MeuNome', mudarNome],
  ['conquistas', 'cheia', 'Conquistas'],
  ['conquistas', 'vazia', 'ConquistasVazio'],
  ['dias', 'cheia', 'Dias'],
  ['dias', 'ferias', 'Ferias'],
  ['jeito', 'cheia', 'Jeito'],
  ...CERTIFICADOS,
  ...RANKING,
]
const COM_DIARIO = [
  ...DO_EXPLORADOR,
  ['diario', 'cheia', 'Diario'],
  ['diario', 'vazia', 'DiarioVazio'],
]
const ROTEIROS = {
  faisca: [
    ['espaco', 'cheia', 'Espaco'],
    ['espaco', 'vazia', 'EspacoNovo'],
    ['espaco', 'ferias', 'Ferias'],
    ['espaco', 'cheia', 'MeuNome', mudarNome],
    ...CERTIFICADOS,
    ...RANKING,
  ],
  explorador: DO_EXPLORADOR,
  construtor: DO_EXPLORADOR,
  inventor: COM_DIARIO,
  arquiteto: COM_DIARIO,
  visionario: COM_DIARIO,
  realizador: COM_DIARIO,
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/espaco-browser.tsx',
    artifacts: 'espaco',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    percorrerTelas(
      navegador,
      Object.entries(ROTEIROS).flatMap(([faixa, lista]) =>
        lista.map((roteiro) => [faixa, ...roteiro]),
      ),
    ),
)
console.log('O Meu espaço conferido no navegador.')
