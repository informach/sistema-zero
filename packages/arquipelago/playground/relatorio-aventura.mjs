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
  ['Teclado, toque e qualidade', CONTROLES],
  ['Parque, castelo e alternativa sem Worker', PARQUE],
  ['Referência das ilhas e repetição do movimento', REPETICAO],
  ['31 destinos, foco e rotação da câmera em Explorador', DESTINOS],
])
  linha('| ' + nome + ' | ' + resultado(v) + ' |')
linha()
linha('### Casos técnicos')
linha(
  'A tabela indica o alcance das baterias acima. Uma falha de bateria exige consultar o primeiro teste com erro no log. Os casos visuais continuam abertos até a conferência em aparelhos reais.',
)
linha()
linha('| ID | Caso | Evidência disponível | Condição de aceite |')
linha('|---|---|---|---|')
const grupos = [
  ['F01 F02 F03 F04 F06 F07 F08 F09 F16 F19 F20 R03', 'Laboratório de colisões, cápsula e relógio'],
  ['F05 R06', 'Apoios do parque e trajetória da escada. Conferir a pose em vídeo'],
  ['F10 F11 F12 F13 F14', 'Corpos do laboratório Rapier'],
  ['F15 R07', 'Margens, casco e estado de nado. Conferir a superfície em vídeo'],
  ['F17', 'Lotes, índice e alternativas de chegada'],
  ['F18 R09 R14', 'Controle e qualidade no navegador. Conferir a imagem em aparelho'],
  ['R01 R02 R04 R05 R08', 'Inspeção visual pendente. Exportar a sequência do modelo'],
  ['R10', 'Repetição e montagem. Medir entrada fria e quente em dispositivo'],
  ['R11 R12 R13', 'Execução de viagens com desenho e duração de 45 min fora da CI'],
]
for (const [id, titulo, criterio] of casos) {
  const gruposDoCaso = grupos.filter(([lista]) => lista.split(' ').includes(id))
  assert.equal(gruposDoCaso.length, 1, id)
  linha('| ' + [id, titulo, gruposDoCaso[0][1], criterio].join(' | ') + ' |')
}
linha()
linha('### Critérios para revisão em aparelhos')
linha(
  'O aceite exige anexar o aparelho, o navegador, a compilação e o registro de cada verificação.',
)
for (const [grupo, itens] of criterios) {
  linha()
  linha('#### ' + grupo)
  for (const item of itens) linha('- [ ] ' + item)
}
const md = saida.join('\n') + '\n'
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, md)
else console.log(md)
