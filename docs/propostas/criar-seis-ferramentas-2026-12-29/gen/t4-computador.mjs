/** Meu Computador: a mesa aprovada (digitacao-e-oficina-2026-12-29), com a plaquinha das outras ferramentas e a entrada marcada no menu. */
import { TELAS as DELA } from '../../digitacao-e-oficina-2026-12-29/gen/base.mjs'
import '../../digitacao-e-oficina-2026-12-29/gen/t3-chegada.mjs'
import { pr, T, C8, V, cel, F, FX, desde } from './base.mjs'
const deles = Object.fromEntries(DELA.map((t) => [t.arq, t])), S = (f) => V(f, { faisca: 'Toque numa figura para começar.', construtor: 'Escolha um programa para começar.' })
/** Na tela larga, a estante e os quadros da sala do Realizador vêm para dentro, para nenhum livro aparecer cortado. */
const inteira = (h) => h.replace(/(<rect x="44" y="82" width="250"[\s\S]*?)(<rect x="842" y="24"[\s\S]*?)(<path d="M0 506h1160)/, '<g transform="translate(156 0)">$1</g><g transform="translate(-140 0)">$2</g>$3')
/** Marca "Meu Computador" no menu aberto, do Construtor em diante. */
const marca = (h) => h.replace(/<a href="#" aria-current="page"( style="[^"]*")>Minhas criações<\/a>/, '<a href="#"$1>Minhas criações</a>').replace(/<a href="#"( style="[^"]*")>Meu Computador<\/a>/, '<a href="#" aria-current="page"$1>Meu Computador</a>')
const mesa = (f, w) => { const c = cel(w), h = deles[c ? 'PcMesaC' : 'PcMesa'].html(f, w), topo = `<div style="padding:${c ? '6px 6px 2px' : '4px 0 6px'}">${C8.topG(f, 'computador', w, { t: 'Meu Computador', s: S(f), ok: 0 }).replace(/(<h1 class="d" style=")font-size:[^"]*(">)/, c && f === F ? '$1font-size:22px;line-height:1.15$2' : '$&')}</div>`
  const alvo = /<div class="linha" style="gap:14px">[\s\S]*?<\/p><\/div><\/div>/, x = c ? h.replace(/(<main[^>]*>\s*<div style="flex:1;display:flex;flex-direction:column;gap:12px;padding:[^"]*">)/, `$1${topo}`) : h.replace(alvo, topo)
  if (x === h) throw Error('alto do computador não achado em ' + f + ' ' + w); return desde(f, 'construtor') && !c ? inteira(marca(x)) : x }
pr('PcMesa', 'Meu Computador', 1440, mesa, { nota: {
  faisca: 'A mesa é a que já está no ar. Muda só o alto: Voltar para Criar, a plaquinha com o nome e Ouvir, como no Pinta e no Estúdio. A cor é o verde, porque o azul já é do Estúdio.',
  construtor: 'A mesa é a que já está no ar. Muda só o alto, com a plaquinha das outras ferramentas, em verde. No menu, “Meu Computador” aparece dentro de Criar e fica marcado.',
} })
pr('PcMesaC', 'Meu Computador no celular', 390, mesa)
