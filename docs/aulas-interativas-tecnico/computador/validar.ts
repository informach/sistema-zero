/**
 * Confere o conteúdo gerado: `bun docs/aulas-interativas-tecnico/computador/validar.ts [faixa…]`.
 *
 * Em cada rodada: o formato, o exemplo que passa, a tentativa vazia que não passa, cada resposta
 * errada com um recado próprio, os passos na ordem e a conta refeita pelos dados da tela.
 */
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { evaluateActivityInteraction } from '../../../packages/core/src/activity-interactions/evaluate'
import { ActivityInteractionDefinitionSchema } from '../../../packages/core/src/activity-interactions/schemas'
import { ActivityManifestSchema } from '../../../packages/core/src/activity-manifests'
import { publicFaiscaGameActivity } from '../../../packages/core/src/learning/faisca-game-activity'
import { isFaiscaGameActivityCompleta } from '../../../packages/core/src/learning/faisca-game-server'
import { FAIXAS_COM_AULAS } from './aulas'
import { AULAS_DA_FAIXA, FAIXAS } from './bibliotecas'
import { missoesDa } from './gerar'
import { contasDe, type Faixa, type Missao, reais } from './missao'
import { fatos, passosDaMissao, reproduzir } from './nucleo'

type Acao = [string, string]
const problemas: string[] = []
const diz = (onde: string, oque: string) => problemas.push(`${onde}: ${oque}`)

/** Uma resposta como número ou como a frase que aparece na opção. */
const mesmaResposta = (conta: number | string, resposta: string) => {
  if (typeof conta === 'string') return conta === resposta
  // O sinal de menos da tela é o tipográfico, como nos termômetros.
  const n = String(Math.round(conta * 100) / 100)
    .replace('.', ',')
    .replace('-', '−')
  return (
    [n, reais(conta), `${n} graus`, `${n}%`, `${n} vezes`].includes(resposta) ||
    new RegExp(`^(R\\$ )?${n}( |$)`).test(resposta)
  )
}

function rodada(input: unknown, missao: Missao, materia: number) {
  const lido = ActivityInteractionDefinitionSchema.safeParse(input)
  const onde = `${(input as { config: { id: string } }).config.id} "${missao.nome}"`
  if (!lido.success) {
    diz(
      onde,
      lido.error.issues
        .map((i) => `${i.path.join('.')} ${i.message}`)
        .join('; ')
        .slice(0, 600),
    )
    return
  }
  const t = lido.data
  if (
    t.kind !== 'faisca_game' ||
    t.config.mechanic !== 'simulador' ||
    t.solution.mechanic !== 'simulador'
  )
    return diz(onde, 'não é uma missão do computador')
  const { config, solution } = t
  const exemplo = solution.example as unknown as Acao[]
  const avaliar = (steps: Acao[]) =>
    evaluateActivityInteraction(t, {
      kind: 'faisca_game',
      play: { mechanic: 'simulador', id: solution.id, steps },
    })
  if (avaliar(exemplo).result !== 'passed')
    diz(onde, `o exemplo não passa: ${avaliar(exemplo).feedback}`)
  if (avaliar([]).result !== 'not_yet') diz(onde, 'passa sem fazer nada')
  assert.throws(() => avaliar([['ganhou', 'sim']]))

  // Cada ação tirada do exemplo muda o resultado, ou é caminho livre: nunca quebra a conferência.
  const semRespostas = exemplo.filter(([k]) => !k.startsWith('campo:'))
  if (avaliar(semRespostas).result === 'passed' && config.fields.length)
    diz(onde, 'passa sem responder')

  // As respostas erradas: não passam, e cada uma traz um recado que não é a resposta.
  missao.perguntas?.forEach((p, i) => {
    const id = p.id ?? (i ? `p${i}` : 'fim')
    const certa = p.opcoes[p.certa] ?? ''
    for (const errada of p.opcoes) {
      if (errada === certa) continue
      const r = avaliar(exemplo.map(([k, v]) => (k === `campo:${id}` ? [k, errada] : [k, v])))
      if (r.result === 'passed') diz(onde, `aceita a resposta errada "${errada}"`)
    }
    for (const engano of Object.keys(p.enganos ?? {}))
      if (!p.opcoes.includes(engano)) diz(onde, `o recado de "${engano}" não é de nenhuma opção`)
      else if (engano === certa) diz(onde, 'há um recado de engano para a resposta certa')
    if (new Set(p.opcoes).size !== p.opcoes.length) diz(onde, 'opções repetidas')
    const maquina = reproduzir(config, exemplo)
    if (p.conta && maquina) {
      const conta = p.conta(contasDe(config, fatos(config, maquina)))
      if (!mesmaResposta(conta, certa))
        diz(onde, `a conta dá "${conta}", e a resposta é "${certa}"`)
    } else if (materia && /\d/.test(certa)) diz(onde, `falta a conta que confere "${certa}"`)
  })

  // Os passos: cada um só fica pronto depois do trabalho dele, e no fim estão todos feitos.
  if (!config.steps) return diz(onde, 'sem passos')
  // Na Faísca e no Explorador o título do passo vira convite: "Vamos guardar o passarinho."
  if (config.band === 'faisca' || config.band === 'explorador')
    for (const { title } of config.steps)
      if (!/^\p{L}+r( |$)/u.test(title)) diz(onde, `o passo "${title}" não começa pela ação`)
  let antes = -1
  for (let n = 0; n <= exemplo.length; n++) {
    const maquina = reproduzir(config, exemplo.slice(0, n))
    if (!maquina)
      return diz(onde, `a ação ${n} do exemplo não funciona: ${exemplo[n - 1]?.join(' ')}`)
    const { atual } = passosDaMissao(config, maquina)
    if (atual < antes) diz(onde, `o passo volta de ${antes + 1} para ${atual + 1} na ação ${n}`)
    antes = atual
  }
  if (antes !== config.steps.length) diz(onde, `termina no passo ${antes + 1}`)
  const textos = [
    missao.fala,
    missao.dica,
    missao.fim,
    ...(missao.passos ?? []).flatMap((p) => [p[0], p[2], p[3]]),
  ]
  for (const regra of solution.rules)
    textos.push(regra.hint, ...(regra.when ?? []).map((w) => w.say))
  for (const texto of textos) {
    if (/—|–/.test(texto)) diz(onde, `travessão em "${texto}"`)
    if (/\bpais\b/i.test(texto)) diz(onde, `"pais" em "${texto}"`)
    // Dedé, Debinha e Zappy vão sem artigo: "Dedé tem 4 moedas", "o presente de Debinha".
    if (/(^|[\s("])(o|a|do|da|no|na|ao|à|pelo|pela) (Dedé|Debinha|Zappy)\b/i.test(texto))
      diz(onde, `nome com artigo em "${texto}"`)
    if (/ {2}|\s$|^\s/.test(texto)) diz(onde, `espaço sobrando em "${texto}"`)
  }
  for (const regra of solution.rules)
    if (regra.hint.length < 12) diz(onde, `dica curta demais: "${regra.hint}"`)
}

const lerJson = (caminho: string) => JSON.parse(readFileSync(caminho, 'utf8'))
const pedidas = process.argv.slice(2) as Faixa[]
let rodadas = 0
for (const faixa of pedidas.length ? pedidas : FAIXAS) {
  const materias = await missoesDa(faixa)
  if (!materias) continue
  const pasta = resolve(AULAS_DA_FAIXA(faixa), 'simuladores')
  const lotes = readdirSync(resolve(pasta, 'bibliotecas')).filter((f) => f.endsWith('.json'))
  if (lotes.length !== 9) diz(faixa, `${lotes.length} lotes, e são 9`)
  const vistos = new Set<string>()
  for (const f of lotes) {
    const lote = lerJson(resolve(pasta, 'bibliotecas', f))
    const manifesto = ActivityManifestSchema.safeParse(lote)
    if (!manifesto.success) diz(f, JSON.stringify(manifesto.error.issues.slice(0, 2)).slice(0, 900))
    if (lote.activities.length !== 3) diz(f, `${lote.activities.length} paradas, e são 3`)
    for (const x of lote.activities)
      for (const { workspace } of x.content.variants[0].steps) {
        const id: string = workspace.interaction.config.id
        const [k = 0, j = 0, i = 0, r = 0] = id.split('-').slice(1).map(Number)
        const missao = materias[k]?.[i]?.niveis[j]?.[r]
        if (!missao) diz(id, 'não está nas missões da faixa: gere de novo')
        else rodada(workspace.interaction, missao, k)
        if (vistos.has(id)) diz(id, 'repetido')
        vistos.add(id)
        rodadas++
      }
  }
  if (vistos.size !== 81) diz(faixa, `${vistos.size} rodadas, e são 81`)
  // Dentro de uma parada, nenhuma rodada repete o nome de outra.
  materias.flat().forEach((p) => {
    const nomes = p.niveis.flat().map((m) => m.nome)
    if (new Set(nomes).size !== nomes.length) diz(p.nome, 'duas rodadas com o mesmo nome')
  })
}

/* ── as aulas com missões ── */
for (const faixa of ['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'] as const) {
  if (pedidas.length && !pedidas.includes(faixa)) continue
  const { missoes: lista, prefixo, totais } = FAIXAS_COM_AULAS[faixa]
  const pasta = resolve(AULAS_DA_FAIXA(faixa), 'simuladores/cursos')
  let aulas = 0
  let missoes = 0
  for (const [k, [curso, delas]] of Object.entries(lista).entries()) {
    for (const f of existsSync(resolve(pasta, curso)) ? readdirSync(resolve(pasta, curso)) : []) {
      const { content } = lerJson(resolve(pasta, curso, f)).blocks.find(
        (b: { key: string }) => b.key === 'faca-voce',
      )
      if (!content.required || !isFaiscaGameActivityCompleta(content.activity)) diz(f, 'incompleta')
      for (const m of publicFaiscaGameActivity(content.activity).momentos)
        if ('solution' in m.interaction) diz(f, 'a resposta vai para a tela')
      for (const m of content.activity.momentos) {
        const id: string = m.interaction.config.id ?? ''
        if (!id.startsWith(`${prefixo}-`)) continue
        const missao = delas[id.split('-').slice(2).join('-')]
        if (!missao) diz(id, 'não está em aulas.ts')
        else rodada(m.interaction, missao, k)
        missoes++
      }
      aulas++
    }
  }
  const total = Object.values(lista).reduce((s, a) => s + Object.keys(a).length, 0)
  const cobertas =
    faixa === 'arquiteto' || faixa === 'visionario' || faixa === 'realizador'
      ? Object.values(totais).reduce<number>((a, b) => a + b, 0)
      : Object.values(lista).reduce(
          (s, a) => s + new Set(Object.keys(a).map((k) => k.split('-')[0])).size,
          0,
        )
  if (aulas !== cobertas || missoes !== total) diz('aulas', `${aulas} aulas e ${missoes} missões`)
  rodadas += missoes
}
if (problemas.length) {
  console.error(problemas.join('\n'))
  console.error(`\n${problemas.length} problemas em ${rodadas} rodadas`)
  process.exit(1)
}
console.log(`${rodadas} rodadas conferidas`)
