// Evidência do commit em execução. O resultado de uma bateria funcional
// nunca substitui conferência visual nem homologação dos dispositivos.
import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'

const { casos, criterios } = JSON.parse(
  readFileSync(new URL('./aceite-aventura.json', import.meta.url), 'utf8'),
)
const { GITHUB_SHA, GITHUB_STEP_SUMMARY, ENSAIOS, CONTROLES, PARQUE, REPETICAO, DESTINOS } =
  process.env
assert.equal(casos.length, 34)
assert.equal(new Set(casos.map((c) => c[0])).size, 34)
assert.equal(criterios.flatMap((c) => c[1]).length, 32)
const saida = []
const linha = (s = '') => saida.push(s)
function resultado(v) {
  switch (v) {
    case 'success':
      return 'Passou'
    case 'failure':
      return 'Falhou'
    case 'cancelled':
      return 'Cancelado'
    default:
      return 'Sem execução confirmada'
  }
}
linha('## Arquipélago • Ilha Faísca e Bosque dos Bichos')
linha('Versão de teste ' + (GITHUB_SHA ?? 'local'))
linha()
linha('| Bateria | Resultado |')
linha('|---|---|')
for (const [nome, v] of [
  ['Pacote e banco', ENSAIOS],
  ['Progresso e retomada sem cena', process.env.PROGRESSO],
  ['Teclado, toque e qualidade', CONTROLES],
  ['Parque, castelo e alternativa sem Worker', PARQUE],
  ['Referência das ilhas e repetição do movimento', REPETICAO],
  ['31 destinos, foco e rotação da câmera em Explorador', DESTINOS],
])
  linha('| ' + nome + ' | ' + resultado(v) + ' |')
linha()
const itens = casos.map(([id, titulo, criterio]) => [id, titulo, criterio])
let numero = 0
for (const [grupo, lista] of criterios)
  for (const criterio of lista)
    itens.push(['C' + String(++numero).padStart(2, '0'), grupo, criterio])
const evidencias = new Map()
if (process.env.ACEITE) {
  const lista = JSON.parse(readFileSync(process.env.ACEITE, 'utf8'))
  assert.ok(Array.isArray(lista), 'ACEITE exige uma lista de verificações')
  for (const item of lista) {
    const { id, resultado, versao } = item
    assert.ok(
      itens.some(([chave]) => chave === id),
      'ID desconhecido ' + id,
    )
    assert.ok(!evidencias.has(id), 'Resultado duplicado ' + id)
    assert.ok(
      ['aprovado', 'falhou', 'pendente', 'inaplicável'].includes(resultado),
      'Resultado desconhecido ' + id,
    )
    for (const campo of ['teste', 'dispositivo', 'versao', 'evidencia', 'justificativa']) {
      if (campo === 'justificativa' && resultado === 'aprovado') continue
      assert.ok(typeof item[campo] === 'string' && item[campo].trim(), id + ' exige ' + campo)
    }
    if (GITHUB_SHA) assert.equal(versao, GITHUB_SHA, 'Evidência de outra versão ' + id)
    evidencias.set(id, item)
  }
}
const escapar = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;')
    .replace(/[\r\n]+/g, ' ')
linha('### Verificações individuais')
linha(
  'A aprovação de uma bateria não aprova automaticamente nenhum caso. Cada linha requer evidência da mesma versão.',
)
linha()
linha(
  '| ID | Caso ou grupo | Critério | Teste | Resultado | Dispositivo | Versão | Evidência | Justificativa |',
)
linha('|---|---|---|---|---|---|---|---|---|')
for (const [id, titulo, criterio] of itens) {
  const item = evidencias.get(id) ?? {
    teste: '—',
    resultado: 'pendente',
    dispositivo: '—',
    versao: GITHUB_SHA ?? 'local',
    evidencia: '—',
    justificativa: 'Sem verificação individual registrada',
  }
  linha(
    '| ' +
      [
        id,
        titulo,
        criterio,
        item.teste,
        item.resultado,
        item.dispositivo,
        item.versao,
        item.evidencia,
        item.justificativa ?? '—',
      ]
        .map(escapar)
        .join(' | ') +
      ' |',
  )
}
const md = saida.join('\n') + '\n'
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, md)
else console.log(md)
