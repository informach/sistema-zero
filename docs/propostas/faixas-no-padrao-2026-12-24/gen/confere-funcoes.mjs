/** Aponta função que aparece numa faixa antes da hora. A regra é a do app: AGE_BAND_DEFAULT_CAPABILITIES (packages/core/src/age-bands/index.ts).
      node gen/confere-funcoes.mjs [--f faixas] */
import { TELAS } from './carrega.mjs'
import { FX } from './telas.mjs'
const i = process.argv.indexOf('--f'), fx = i > 0 ? process.argv[i + 1].split(',') : FX
const R = [ // [nome, faixa em que chega, o que procurar no texto visível]
  ['Ponte (inventor)', 'inventor', /(^|>)\s*Ponte\s*<|trocar? Blocos por Ponte|\bna Ponte\b/i],
  ['Zappy no Estúdio e no Pensa (construtor)', 'construtor', /<button(?![^>]*aria-pressed)[^>]*>(?:(?!<\/button>).)*(>|^)\s*(Zappy|Perguntar ao Zappy|Chamar o Zappy|Pedir ao Zappy|Gerar resumo com o Zappy)\s*(<|$)|aria-label="Zappy"/i],
  ['Pro, Python e JavaScript escrito (arquiteto)', 'arquiteto', /Estúdio Pro\b|profissional|Python|JavaScript|HTML|\bPygame/i],
  ['Pinta completo: camadas, quadros, pixel, mapas (construtor)', 'construtor', /\b(Camadas?|Quadros? de animação|Pixel|Tilemap|Mapa de peças)\b/],
  ['Molda profissional (arquiteto)', 'arquiteto', /\b(Vértices?|Extrudar|Chanfro|Rigging|Ossos)\b/i]]
const txt = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '')
for (const f of fx) for (const t of TELAS.filter((t) => t.faixas.includes(f))) { const h = txt(t.html(f, t.w))
  const avisa = /^(Criar|FaixaChegando)/.test(t.arq), gal = /^Gal/.test(t.arq) // a próxima faixa é anunciada; a galeria diz a linguagem do jogo, como no app
  for (const [n, desde, re] of R) if (!avisa && !(gal && n.startsWith('Pro')) && FX.indexOf(f) < FX.indexOf(desde)) { const m = h.match(re); if (m) console.log(f.padEnd(11), t.arq.padEnd(22), n, '|', h.slice(Math.max(0, m.index - 40), m.index + m[0].length + 50).replace(/<[^>]*>?/g, ' ').replace(/^[^<>]*>/, '').replace(/\s+/g, ' ').trim().slice(-120)) } }
