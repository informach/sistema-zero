/** Dedé e Debinha na idade de cada faixa. node gen/elenco.mjs [faixa ...]
    Sai do elenco oficial (art/aulas/flat-2d/prototipos): criança até o Construtor, uma versão no Inventor, uma no Arquiteto e uma no
    Visionário; no Realizador, André e Débora. Regra de origem: docs/propostas/aulas-animadas-2026-12-21 (DIRECAO-DE-ARTE.md e STORYBOARD-EDISVG.md).
    Cada arte sai com o nome da arte comum mais a faixa ("rosto-dede-inventor"); telas.mjs troca sozinho. */
import { createRequire } from 'node:module'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { P, conf, estrela, tela, sombra, nuvem, chao, desenha } from '../../faisca-uniformizacao-2026-12-24/gen/flat.mjs'
const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), OUT = RAIZ + 'out/elenco'
/** quem = os dois desenhos; pe = altura do pé no desenho; e = escala perto dos adultos; cabeça = [centro x, centro y, zoom] do rosto redondo; roupa = a cor principal dela. */
export const ELENCO = {
  inventor: { quem: ['dede-inventor', 'debinha-inventor'], pe: 712, e: .84, dede: [240, 124, 1.08], debinha: [240, 134, 1], roupa: '#8eaccb' },
  arquiteto: { quem: ['dede-arquiteto', 'debinha-arquiteto'], pe: 712, e: .89, dede: [240, 122, 1.12], debinha: [240, 132, 1.04], roupa: '#d98fa0' },
  visionario: { quem: ['dede-visionario', 'debinha-visionario'], pe: 712, e: .92, dede: [240, 121, 1.18], debinha: [240, 131, 1.08], roupa: '#c77f92' },
  realizador: { quem: ['andre', 'debora'], pe: 724, e: .94, dede: [240, 122, 1.2], debinha: [240, 131, 1.12], roupa: '#e28f9d' },
}
const rosto = (n, [cx, cy, z], cor) => [256, 256, '0 0 256 256', `<clipPath id="c${n}"><circle cx="128" cy="128" r="128"/></clipPath><g clip-path="url(#c${n})"><rect width="256" height="256" fill="${cor}"/>${P(n, 128 - cx * z, 132 - cy * z, z)}</g>`]
/** Adolescente e adulto têm gesto contido: um braço só, sem pular e sem dar a mão. */
const cenas = (f) => { const { quem: [d, b], pe, e, roupa } = ELENCO[f], y = (chaoY, s) => chaoY - pe * s, em = (n, cx, chaoY, s, o) => P(n, cx - 240 * s, y(chaoY, s), s, o)
  const acena = { be: 138, bd: 12, ae: -14, me: 'alto' }, mostra = { be: 14, bd: 58, ad: -32, md: 'alto' }, mostraE = { be: 58, bd: 14, ae: 32, me: 'alto' }, quieto = { be: 12, bd: 12 }
  return {
    'rosto-dede': rosto(d, ELENCO[f].dede, '#d8e8ff'), 'rosto-debinha': rosto(b, ELENCO[f].debinha, '#ffdbe8'),
    'dede-corpo': [192, 640, '127 20 226 716', P(d, 0, 0, 1)], corpo: [247, 640, '110 12 268 716', P(b, 0, 0, 1)],
    'esp-corpo-verde': [247, 640, '110 12 268 716', P(b, 0, 0, 1).replaceAll(roupa, '#3f9f7f')],
    'cena-familia': [1120, 740, '-130 -46 1230 813', sombra(500, 700, 470) + P('julio', 130, 20, 1, { be: 14, bd: 14, boca: 'E' }) + P('helena', 390, 20, 1, { be: 14, bd: 14, boca: 'E' }) + em(d, 130, 700, e, acena) + em(b, 868, 700, e, { be: 12, bd: 138, ad: 14, md: 'alto' })],
    'cena-adulto': [760, 680, '0 0 760 680', sombra(390, 662, 300) + P('helena', -30, 0, 1, { bd: 58, ad: -40, md: 'alto', boca: 'E' }) + em(b, 560, 662, e, { be: 14, bd: 40, ad: -46 })],
    'cena-noite': [1200, 560, '0 0 1200 560', chao('#5a74b8', '#33467c', 1200, 560) + '<circle cx="1010" cy="120" r="62" fill="#fff3c4"/><circle cx="1036" cy="104" r="54" fill="#5a74b8"/>' + [[180, 100, 2.2], [560, 60, 1.6], [860, 90, 1.8], [1100, 250, 1.5]].map((q) => estrela(...q, '#fff3c4')).join('') + em(d, 400, 546, .7, acena) + em(b, 720, 546, .7, quieto)],
    'cena-brincar': [1200, 560, '0 0 1200 560', chao('#bfe3ff', '#8fd6a5', 1200, 560) + nuvem(90, 120, .9) + nuvem(600, 100, .8) + '<circle cx="1090" cy="100" r="44" fill="#ffd45e"/>' + '<rect x="560" y="430" width="80" height="60" fill="#26324c"/><rect x="500" y="486" width="200" height="18" rx="9" fill="#26324c"/>' + tela(430, 214, 340, 226) + `<g fill="#1b5cf3"><rect x="486" y="352" width="62" height="16" rx="6"/><rect x="566" y="318" width="62" height="16" rx="6"/></g>${estrela(690, 290, 2.6)}${estrela(597, 296, 1.6)}` + em(d, 250, 546, .7, mostra) + em(b, 950, 546, .7, mostraE)],
    'cena-premio': [900, 680, '0 0 900 680', conf([[90, 120, '#c8246f', 20], [380, 60, '#0b7a54', -30], [520, 90, '#1b5cf3', 35], [820, 140, '#ffc02e', -20], [60, 330, '#1b5cf3', 60], [850, 350, '#c8246f', 10]]) + sombra(450, 662, 360) + em(d, 212, 662, .88, { be: 12, bd: 24 }) + em(b, 688, 662, .88, { be: 24, bd: 140, ad: 12, md: 'alto' }) + `<g transform="translate(450 330)"><rect x="-120" y="-90" width="240" height="180" rx="18" fill="#fff" stroke="#ffc02e" stroke-width="12"/><path d="M-70-46H70M-46-18H46" stroke="#b9c6d9" stroke-width="12" stroke-linecap="round"/><circle cy="38" r="34" fill="#1b5cf3"/>${estrela(0, 38, 2.6)}</g>`],
    'cena-ferias': [1200, 560, '0 0 1200 560', '<rect width="1200" height="560" fill="#a8dcff"/><circle cx="1040" cy="110" r="60" fill="#ffd45e"/><path d="M0 330H1200V420H0Z" fill="#4db7ec"/><path d="M0 400Q300 372 620 402T1200 396V560H0Z" fill="#f5d58d"/>' + nuvem(120, 90, .9) + em(d, 390, 546, .7, acena) + em(b, 660, 546, .7, quieto) + '<g transform="translate(900 430)"><path d="M-34-74v-30h68v30" fill="none" stroke="#7a3c00" stroke-width="13" stroke-linejoin="round"/><rect x="-90" y="-74" width="180" height="140" rx="22" fill="#c8246f"/><path d="M-50-74v140M50-74v140" stroke="#8f1a50" stroke-width="12"/></g>'],
  } }
/** A fileira da evolução, para o design system: os dois lado a lado, na mesma escala. */
const DUPLA = { crianca: ['dede-crianca', 'debinha-crianca', 680, .84], ...Object.fromEntries(Object.entries(ELENCO).map(([f, x]) => [f, [...x.quem, x.pe, x.e / .94]])) }
const evolucao = Object.fromEntries(Object.entries(DUPLA).map(([k, [d, b, pe, s]]) => ['elenco-' + k, [560, 760, '0 0 560 760', sombra(280, 742, 230) + P(d, 150 - 240 * s, 742 - pe * s, s) + P(b, 410 - 240 * s, 742 - pe * s, s)]]))
/** Colegas do Mural, do Clube e da turma: o personagem que cada um montou no app. São retratos de exemplo, com pele, cabelo, roupa e óculos
    diferentes, na idade da faixa. Dedé e Debinha são personagens da casa e não fazem papel de colega. */
const PELE = ['#edb38b', '#e3a47d', '#c48662', '#d69972', '#bc7757', '#b97350', '#bc7c5b', '#b8755d', '#dd8c7b', '#925940', '#9b584c'], CABELO = ['#1f1814', '#3d2a20', '#2c221c', '#54433a', '#483022', '#4b342d', '#593a29', '#805334', '#7a4b2b', '#36261f']
const tom = (h, m) => '#' + [1, 3, 5].map((k, i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(k, k + 2), 16) * m[i]))).toString(16).padStart(2, '0')).join('')
const PES = { crianca: { quem: ['dede-crianca', 'debinha-crianca'], dede: [240, 134, 1], debinha: [240, 138, .96], roupas: ['#213c61', '#ec97a6'] } }
/** [de quem é o corpo, pele, cabelo, roupa, óculos, fundo] */
const COLEGAS = [[0, [.62, .56, .52], [.9, .8, .75], '#0b7a54', 0, '#ffe9b0'], [1, [1.03, 1.05, 1.08], [2.35, 1.55, .7], '#1b5cf3', 0, '#d9f1e4'], [0, [1.04, 1.06, 1.08], [2.6, 1.75, 1], '#b55a00', 0, '#ffdbe8'], [1, [.72, .66, .62], [.55, .5, .55], '#0e7c86', 1, '#e6dcff'], [0, [.86, .82, .78], [1.7, 1.1, .8], '#6a3df0', 1, '#d8e8ff'], [1, [.55, .49, .46], [.45, .42, .45], '#ffc02e', 0, '#ffdcc2']]
const colegas = (id) => { const q = PES[id] ?? ELENCO[id], suf = id === 'crianca' ? '' : '-' + id
  return Object.fromEntries(COLEGAS.map(([g, pele, cab, roupa, oculos, fundo], i) => { const s = rosto(q.quem[g], g ? q.debinha : q.dede, fundo); let x = s[3]
    if (!oculos) x = x.replace(/<g data-part="oculos">[\s\S]*?<\/g>/, '')
    x = x.replace(/#[0-9a-f]{6}/gi, (h) => PELE.includes(h.toLowerCase()) ? tom(h, pele) : CABELO.includes(h.toLowerCase()) ? tom(h, cab) : (q.roupas?.[g] ?? (g ? q.roupa : '')) === h.toLowerCase() ? roupa : h)
    return [`rosto-colega-${i + 1}${suf}`, [s[0], s[1], s[2], x]] })) }
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/elenco.mjs')) {
  const sharp = createRequire(RAIZ + '../../../package.json')('sharp'), quer = process.argv.slice(2); mkdirSync(OUT, { recursive: true })
  const tudo = { ...evolucao }; for (const f of Object.keys(ELENCO)) if (!quer.length || quer.includes(f)) for (const [n, c] of Object.entries(cenas(f))) tudo[`${n}-${f}`] = c
  if (quer[0] === 'colegas') for (const k of Object.keys(tudo)) delete tudo[k]
  for (const f of ['crianca', ...Object.keys(ELENCO)]) if (!quer.length || quer[0] === 'colegas' || quer.includes(f)) Object.assign(tudo, colegas(f))
  const log = console.log; console.log = () => {}; await desenha(tudo, [], OUT); console.log = log
  for (const n of Object.keys(tudo)) writeFileSync(`${RAIZ}assets/${n}.webp`, await sharp(readFileSync(`${OUT}/${n}.png`)).webp({ quality: 88, alphaQuality: 95 }).toBuffer())
  console.log(Object.keys(tudo).length, 'artes em assets/')
}
