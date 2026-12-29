/** Os mapas de Digitação e da Oficina: o mesmo motor de mapa das bibliotecas do padrão, com três lugares cada. Nada é redesenhado: uma cópia do motor (out/) recebe os lugares novos. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const G = new URL('../../faixas-no-padrao-2026-12-24/gen/', import.meta.url), O = new URL('../out/', import.meta.url); mkdirSync(O, { recursive: true })
const BIB = JSON.parse(readFileSync(new URL('bib-digitacao.json', import.meta.url), 'utf8')), FX = Object.keys(BIB)
const troca = (s, prs) => prs.reduce((t, [a, b]) => { if (!t.includes(a)) throw Error('mapa mudou: ' + a.slice(0, 70)); return t.replaceAll(a, b) }, s)
/* os marcos são os do app: community-kids/.../mapas/digitacao.ts (cabana e tenda são "hut" e "tent" aqui) */
const MARCO = { faisca: 'arvore hut castelo', explorador: 'escola tent beacon', construtor: 'estufa feira placas', inventor: 'laboratorio robo foguete', arquiteto: 'fabrica ponte palco', visionario: 'agenda barras trofeu', realizador: 'mercado banco biblioteca' }
const ICD = [['book-a', 'pointer', 'blocks'], ['book-a', 'move-horizontal', 'pencil'], ['scan-search', 'file-text', 'list-checks']]
/* a Oficina também é a do app: três níveis de três paradas (community-kids/.../mapas/empreendedorismo.ts), aqui o primeiro, e o desafio que fecha a trilha */
const OFI = { faisca: ['arvore tent feira', ['A feirinha do Zappy', 'apple'], ['Um par de frutas', 'shopping-basket'], ['Um par diferente', 'hand-heart']], explorador: ['tent mercado banco', ['Minha quitanda', 'coins'], ['Dois preços', 'store'], ['Iguais ou diferentes', 'receipt']], construtor: ['estufa feira placas', ['Barraca de limonada', 'cup-soda'], ['Jarra na medida', 'sun'], ['Moedas no balcão', 'chart-column']], inventor: ['escola laboratorio robo', ['Laboratório de ideias', 'lightbulb'], ['Um recado a tempo', 'hammer'], ['Cada coisa em seu lugar', 'flask-conical']], arquiteto: ['fabrica agenda ponte', ['Fábrica de cadernos', 'package'], ['Equipe da vez', 'calendar-days'], ['Preço do papel', 'truck']], visionario: ['palco barras trofeu', ['Copo Circular', 'recycle'], ['O gráfico do evento', 'megaphone'], ['Lote sem ociosidade', 'users']], realizador: ['biblioteca banco mercado', ['Proposta de serviço', 'file-text'], ['Preço negociado', 'wallet'], ['Termos do contrato', 'handshake']] }
const TIT = { faisca: 'A feirinha do Zappy', explorador: 'Minha quitanda', construtor: 'Barraca de limonada', inventor: 'Laboratório de ideias', arquiteto: 'Fábrica de cadernos', visionario: 'Copo Circular', realizador: 'Proposta de serviço' }
const FINO = { faisca: 'A feira do bairro', explorador: 'A última encomenda', construtor: 'O festival de limonada', inventor: 'Um quiosque para todos', arquiteto: 'A gráfica do bairro', visionario: 'O circuito sustentável', realizador: 'A carteira de clientes' }
/* os nomes das bibliotecas e do desafio final: core/activity-library/learner-names.ts */
const LIV = { faisca: ['O som das vogais', 'Os passos do tambor', 'O jogo dos ecos'], explorador: ['Palavras no parque', 'Uma pausa no passeio', 'A praça dos balões'], construtor: ['Sementes e teclas', 'Recados do jardim', 'A lista da colheita'], inventor: ['Bancada de testes', 'O diário dos sensores', 'Comandos da estufa'], arquiteto: ['A planta do pátio', 'Uma reforma no papel', 'O painel do projeto'], visionario: ['A equipe do festival', 'As contas do festival', 'O boletim do festival'], realizador: ['A mesa de atendimento', 'Compromissos em dia', 'Respostas ao cliente'] }
const FIN = { faisca: 'A senha do Zappy', explorador: 'Um convite no parque', construtor: 'O anúncio da feira', inventor: 'Alerta na estufa', arquiteto: 'A entrega do pátio', visionario: 'O balanço do festival', realizador: 'Pedido confirmado' }
const dados = { dig: Object.fromEntries(FX.map((f) => [f, { comp: BIB[f].map((as, n) => ({ p: as.map((a, i) => [a, ICD[n][i]]) })) }])), ofi: Object.fromEntries(FX.map((f) => [f, { comp: [{ p: OFI[f].slice(1) }] }])) }
const SOLO = { dig: Object.fromEntries(FX.map((f) => [f, [MARCO[f], MARCO[f], MARCO[f]]])), ofi: Object.fromEntries(FX.map((f) => [f, [OFI[f][0]]])) }
const NOMES = { dig: Object.fromEntries(FX.map((f) => [f, LIV[f]])), ofi: Object.fromEntries(FX.map((f) => [f, [TIT[f]]])) }
const FIMD = { dig: FIN, ofi: FINO }
async function motor(k) {
  const abs = (s) => s.replace(/from '\.\/(.*?)'/g, (_, a) => a === 't5b-mapa.mjs' ? `from './nosso-mapa-${k}.mjs'` : a === 't5b-dados.mjs' ? `from './nosso-dados-${k}.mjs'` : `from '${new URL(a, G).href}'`)
  const dz = k === 'dig' ? ['Digitação', 'azul'] : ['Oficina de Ideias', 'laranja']
  writeFileSync(new URL(`nosso-dados-${k}.mjs`, O), `import { ICO as I } from '${new URL('t5b-dados.mjs', G).href}'\nexport const ICO = { ...${readFileSync(new URL('icones-mais.json', import.meta.url), 'utf8')}, ...I }\nexport const MAPAS = ${JSON.stringify(dados[k])}\n`)
  let m = readFileSync(new URL('t5b-mapa.mjs', G), 'utf8')
  m = troca(abs(m), [
    ['n, nome, med, desde, passo,', 'n, nome, med, desde, passo as passo0,'], ['const { svg, g, el,', "const passo = (f, o) => passo0(f === 'faisca' ? 'explorador' : f, o)\nconst { svg, g, el,"],
    ["q: f === 'explorador' ? doApp(DO_APP[nv][j]) : SOLO[f][nv].split(' ')[j]", `q: (${JSON.stringify(SOLO[k])})[f][nv].split(' ')[j]`],
    ['export const tituloMapa = (f, m, nv) =>', `export const tituloMapa = (f, m, nv) => (${JSON.stringify(NOMES[k])})[f][nv] ?? (`], ["mundo(f, m, nv) : 'Mapa de atividades'", "mundo(f, m, nv) : 'Mapa de atividades')"],
    /* três lugares e o desafio: uma fileira só na tela larga; no tablet, dois e dois */
    ["solo ? (cel ? 2 : W < 900 ? 3 : itens.length === 5 ? 3 : 4)", `solo ? (cel ? 1 : W < 900 ? 2 : itens.length)`],
    ["cel ? .78 : passo(f, { explorador: 1, inventor: .94, visionario: .9 })", "cel ? 1 : 1.35"], ['const cw = W / (ln', 'const cw = W / (ln'],
    ['yi + 44, .9 * s0)', 'yi + 44, .9 * s0)'], ['cab = solo ? 62 :', 'cab = solo ? (cel ? 78 : 104) :'], ['FINAL[m]', `(${JSON.stringify(FIMD[k])}[f])`]].filter(([a, b]) => a !== b))
  writeFileSync(new URL(`nosso-mapa-${k}.mjs`, O), m)
  writeFileSync(new URL(`nosso-telas-${k}.mjs`, O), troca(abs(readFileSync(new URL('t5-mapas.mjs', G), 'utf8')), [
    ['import { pr, pg, modelo,', 'const pr = () => {}, pg = pr, modelo = pr\nimport {'], ['const T = (m, nv, o) =>', 'export { tela }\nconst T = (m, nv, o) =>'], ['M = MATERIA', `M = { ...MATERIA, comp: ${JSON.stringify(dz)} }`], ["FINAL[m], rot", `(${JSON.stringify(FIMD[k])}[f]), rot`], ["i: f === 'explorador' ? { mat: 'blocks', fin: 'coins', comp: 'monitor' }[m] : ''", "i: ''"],
  ]))
  return import(new URL(`nosso-telas-${k}.mjs`, O).href)
}
export const telaDig = (await motor('dig')).tela, telaOfi = (await motor('ofi')).tela
