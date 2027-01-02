/** Confere os textos das atividades. node atividades/conferir.mjs */
import { A2, A4, A5, A6 } from './textos.mjs'

const erros = []
let n = 0,
  frases = 0
const anda = (x, onde) => {
  if (typeof x === 'string') {
    frases++
    if (/—|–|\{\{|\bpais\b|\balunos?\b|\bVivianne\b|resposta errada|você errou/i.test(x))
      erros.push(`${onde}: palavra proibida em “${x}”`)
    if (/ {2}|\bestá\b|\bpara o\b|\bpara a\b/.test(x))
      erros.push(`${onde}: tom ou espaço em “${x}”`)
    return
  }
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) anda(v, `${onde}.${k}`)
}
const escolha = (o, onde, cena = 1) => {
  n++
  const boas = o.l.filter((a) => a.boa).length
  if (boas !== 1) erros.push(`${onde}: ${boas} respostas boas`)
  for (const a of o.l) {
    if (!a.h || !a.p || (cena && typeof a.t === 'string' && !a.c))
      erros.push(`${onde}: falta reação em “${a.t}”`)
    if (a.p.length > 150) erros.push(`${onde}: explicação com ${a.p.length} letras em “${a.h}”`)
    if (a.h.length > 52) erros.push(`${onde}: título comprido “${a.h}”`)
  }
}
Object.entries({ A2, A4, A5, A6 }).forEach(([k, v]) => {
  anda(v, k)
})
A2.dias.forEach((d) => {
  escolha({ l: d.pistas }, `A2 ${d.dia}`, 0)
})
escolha(A4.elogio, 'A4 elogio')
A4.errou.forEach((e, i) => {
  escolha(e, `A4 errou ${i + 1}`)
})
A5.gente.forEach((g) => {
  g.passos.forEach((p, i) => {
    escolha(p, `A5 ${g.n} ${i + 1}`)
  })
})
A6.momentos.forEach((m, i) => {
  escolha(m, `A6 ${i + 1}`)
  if (m.depois) escolha(m.depois, `A6 ${i + 1}b`)
})
/* a espera do Beto: cada dia, tamanho e ajuda leva a um fim que tem texto, e dá tempo de ver o sinal */
for (const dia of ['bom', 'ruim'])
  A4.segundos[dia].forEach((p, i) => {
    if (!p) return
    A4.aguenta[dia].forEach((max, m) => {
      const t = [
        A4.conta.deu(p, m, p / max > A4.sinalEm[1]),
        A4.conta.parou(Math.floor(max * 0.8)),
        A4.conta.cedo(Math.floor(max * 0.3)),
        A4.conta.passou(Math.floor(max), p, m),
      ]
      for (const x of t) anda(x, `A4 conta ${dia} ${i} ${m}`)
      if (i === 0 && p / max > 0.7) erros.push(`A4 ${dia}: o primeiro tamanho fica apertado (${m})`)
      if (dia === 'bom' && max * (1 - A4.sinalEm[1]) < 2)
        erros.push(`A4 ${dia}: pouco tempo pra ver o sinal (${m})`)
    })
  })
for (const [nome, l, o] of [
  ['A4 depois', A4.casa.l2, A4.casa.depois],
  ['A4 frase', A4.casa.l1, A4.casa.frase],
  ['A5 frase', A5.casa.l1, A5.casa.frase],
  ['A5 depois', A5.casa.l1, A5.casa.depois],
  ['A5 outras', A5.casa.l1, A5.casa.outras],
  ['A5 como', A5.casa.l2, A5.casa.como],
])
  for (const k of l) if (!o[k]) erros.push(`${nome}: falta “${k}”`)
/* a resposta boa não pode ficar sempre no mesmo lugar */
const lugar = [0, 0, 0, 0]
;[
  ...A2.dias.map((d) => d.pistas),
  A4.elogio.l,
  ...A4.errou.map((e) => e.l),
  ...A5.gente.flatMap((g) => g.passos.map((p) => p.l)),
  ...A6.momentos.flatMap((m) => [m.l, ...(m.depois ? [m.depois.l] : [])]),
].forEach((l) => {
  lugar[l.findIndex((a) => a.boa)]++
})
console.log(`${n} escolhas, ${frases} frases, boa no lugar 1/2/3/4: ${lugar.join('/')}`)
console.log(erros.length ? erros.join('\n') : 'nenhum defeito')
process.exitCode = erros.length ? 1 : 0
