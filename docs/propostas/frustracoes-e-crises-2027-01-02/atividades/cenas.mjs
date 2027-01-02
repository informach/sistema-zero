/** Todas as cenas que as atividades mostram, uma vez cada. Nome do arquivo → [personagem, opções]. Serve de lista pros desenhos finais. */
import { A2, A4, A5, A6 } from './textos.mjs'

export const CENAS = {}
const vistas = new Map()
/** Onde cada lugar da atividade busca a cena dele: cenas iguais usam o mesmo arquivo. */
export const ONDE = {}
const poe = (nome, c) => {
  const [q, { alt, ...o }] = c,
    chave = JSON.stringify([q, Object.entries(o).sort()])
  /* No guia elas são iguais a outra, mas no desenho final cada uma mostra a sua coisa. */
  const propria = ['luna/quarta-depois', 'lia/momento-2-c'].includes(nome)
  if (propria || !vistas.has(chave)) {
    if (!propria) vistas.set(chave, nome)
    CENAS[nome] = c
  }
  ONDE[nome] = propria ? nome : vistas.get(chave)
}
const liso = (t) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
  letra = (i) => 'abcd'[i]
A2.dias.forEach((d) => {
  const n = `luna/${d.dia
    .normalize('NFD')
    .replace(/[^a-z]/gi, '')
    .toLowerCase()}`
  d.antes.forEach(([, c], i) => {
    poe(`${n}-antes-${i + 1}`, c)
  })
  poe(`${n}-ela-fez`, d.fez)
  poe(`${n}-depois`, d.depois[1])
})
A4.sinais.forEach(([t, o]) => {
  poe(`beto/espera-${liso(t.normalize('NFD').replace(/[̀-ͯ]/g, ''))}`, [
    'beto',
    { ...o, alt: `O Beto: ${t.toLowerCase()}` },
  ])
  poe(`beto/dormiu-mal-${liso(t.normalize('NFD').replace(/[̀-ͯ]/g, ''))}`, [
    'beto',
    { ...o, ruim: 1, alt: `O Beto, com sono: ${t.toLowerCase()}` },
  ])
})
poe('beto/dormiu-mal-comeco', ['beto', { cara: 'triste', ruim: 1, alt: 'O Beto com cara de sono' }])
poe('beto/recebeu-calmo', ['beto', { cara: 'calma', solta: 1, alt: 'O Beto recebe a bolha' }])
poe('beto/dormiu-mal-recebeu', [
  'beto',
  { cara: 'calma', ruim: 1, solta: 1, alt: 'O Beto com sono, brincando com a bolha' },
])
A4.elogio.l.forEach((a, i) => {
  poe(`beto/elogio-${letra(i)}`, a.c)
})
A4.errou.forEach((e, k) => {
  poe(`beto/derramou-${k + 1}`, e.c)
  e.l.forEach((a, i) => {
    poe(`beto/derramou-${k + 1}-${letra(i)}`, a.c)
  })
})
A5.gente.forEach((g) => {
  const n = g.n
    .normalize('NFD')
    .replace(/[^a-z]/gi, '')
    .toLowerCase()
  g.passos.forEach((p, k) => {
    poe(`${n}/passo-${k + 1}`, p.c)
    p.l.forEach((a, i) => {
      if (a.c) poe(`${n}/passo-${k + 1}-${letra(i)}`, a.c)
    })
  })
})
A6.momentos.forEach((m, k) => {
  for (const [s, x] of [
    ['', m],
    ['-pra-lia', m.depois],
  ])
    if (x) {
      poe(`lia/momento-${k + 1}${s}`, x.c)
      x.l.forEach((a, i) => {
        poe(`lia/momento-${k + 1}${s}-${letra(i)}`, a.c)
      })
    }
})
