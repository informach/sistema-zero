/** Monta todas as frases e aponta marca sobrando, texto vazio, travessão e figura sem texto. node ferramentas/conferir.mjs [--ver] */
import { MOMENTOS } from '../gen/figuras.mjs'
import * as T from './textos.mjs'

const ver = process.argv.includes('--ver'),
  ruim = [],
  tudo = new Set()
const usa = (t, onde) => {
  for (const filho of [{ nome: 'Theo' }, { nome: 'Nina', ela: 1 }]) {
    const x = T.fala(t, filho)
    if (!x || /[{}—–]|undefined|null|NaN| {2}|\.\.|!\.|^\s|\s$/.test(x)) ruim.push(`${onde}: ${x}`)
    tudo.add(x)
  }
}
const ids = MOMENTOS.flatMap(([, l]) => l),
  F = T.FIGURAS
for (const id of ids) if (!F[id]) ruim.push('figura sem texto: ' + id)
for (const id of Object.keys(F)) if (!ids.includes(id)) ruim.push('texto sem figura: ' + id)
const objetos = new Set()
for (const [id, f] of Object.entries(F)) {
  for (const k of ['dia', 'depois', 'fez', 'em']) usa(f[k], `${id}.${k}`)
  for (const p of f.paradas)
    for (const k of ['rotulo', 'aviso', 'fim']) usa(p[k] ?? '', `${id}.parada.${k}`)
  for (const b of f.boas) {
    objetos.add(b.desenho)
    usa(b.texto ?? '', `${id}.boa`)
  }
  if (!f.boas.length) ruim.push('sem coisa boa: ' + id)
  if (f.boas.every((b) => b.pequeno)) ruim.push('adolescente sem coisa boa: ' + id)
  for (const p of [...f.paradas, T.PARADA_LIVRE]) {
    for (const g of Object.values(F)) {
      usa(T.aviso(5, p, g.depois), 'aviso')
      usa(T.conseguiu(p, g.fez), 'conseguiu')
    }
  }
  for (const g of Object.values(F)) if (g !== f) usa(T.mudou('Choveu', f, g, F.lanche), 'mudou')
}
for (const m of [1, 2, 5, 10, 15, 60]) usa(T.aviso(m, F.blocos.paradas[0], F.banho.depois), 'aviso')
for (const m of Object.keys(T.MOTIVOS)) usa(T.mudou(m, F.parque, F.cabaninha), 'motivo')
usa(T.oDia([F.mercado, F.avo, F.casa]), 'dia')
for (const id of Object.keys(T.ESPERA))
  for (const s of T.TAMANHOS) for (const v of Object.values(T.espera(id, s))) usa(v, 'espera')
for (const s of Object.values(T.COMECO))
  if (!T.TAMANHOS.includes(s)) ruim.push('começo fora dos tamanhos')
for (const L of [T.CORPO, T.ANTES])
  for (const v of Object.values(L)) for (const x of v) usa(x, 'diário')
for (const L of [T.FEZ, T.DEPOIS, T.AJUDOU, T.PEDIU, T.ABRACO, T.ACOLHER, T.EMAIL])
  for (const v of Object.values(L)) usa(v, 'lista')
for (const [a, b] of Object.values(T.CERTO)) {
  usa(a, 'certo')
  if (b) usa(b, 'certo')
}
for (const k of Object.keys(T.ANTES)) if (!T.ACOLHER[k]) ruim.push('sem acolher: ' + k)
for (const P of [T.PEDIDO, T.OUTRO_JEITO])
  for (const f of Object.values(P)) for (const x of ['', 'pausa']) usa(f(x), 'pedido')
const a = Object.keys(T.AJUDA)
for (let n = 1; n < 1 << a.length; n++) usa(T.ajuda(a.filter((_, i) => n & (1 << i))), 'ajuda')
if (T.ajuda(['quarto', 'apertar'], 1)) ruim.push('ajuda de casa na rua')
if (ver) for (const x of tudo) console.log(x)
console.log(
  `${Object.keys(F).length} figuras, ${tudo.size} textos montados, ${objetos.size} objetos: ${[...objetos].sort().join(' ')}`,
)
if (ruim.length) {
  console.log([...new Set(ruim)].slice(0, 40).join('\n'))
  process.exit(1)
}
