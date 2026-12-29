/**
 * Caderno da família (Matemática · Faísca e Explorador): uma página por jogo, com a foto de cada
 * rodada, a pergunta, uma dica, como ajudar, o que observar e as respostas.
 * É material da área da família. Não vai como anexo nas aulas.
 *
 *   1. bancada das bibliotecas no ar e `fotos.mjs` (as fotos ficam em `.cache/`)
 *   2. bun gerar.ts faisca explorador        (escreve o HTML em `.cache/`)
 *   3. python imprimir.py faisca explorador  (escreve o PDF em `materiais/caderno-da-familia.pdf`)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type Faixa,
  type Jogo,
  jogosDa,
  NIVEIS,
  type Nivel,
  NOME_DO_NIVEL,
  RAIZ,
  type Rodada,
} from './dados'

const CACHE = resolve(RAIZ, '.cache/caderno-da-familia')
const COMUM = resolve(RAIZ, 'docs/aulas-interativas-tecnico/matematica-olimpica/assets')
const PUBLICO = resolve(RAIZ, 'packages/community-kids/public')

const FAIXAS = {
  faisca: { nome: 'Faísca', idade: '5 e 6 anos' },
  explorador: { nome: 'Explorador', idade: '7 e 8 anos' },
} as const
/** As cores de cada nível são as que a biblioteca usa na tela. */
const COR: Record<Nivel, { forte: string; clara: string }> = {
  basico: { forte: '#1d5be8', clara: '#e6eeff' },
  intermediario: { forte: '#0b7a4b', clara: '#e0f4ea' },
  avancado: { forte: '#7238c9', clara: '#efe6fc' },
}
const O_NIVEL: Record<Faixa, Record<Nivel, string>> = {
  faisca: {
    basico: 'Comece por aqui. A criança conta, compara e experimenta com peças grandes na tela.',
    intermediario: 'As mesmas ideias com um passo a mais, como contar de dois em dois.',
    avancado: 'A criança procura todas as respostas possíveis e explica como descobriu.',
  },
  explorador: {
    basico: 'Comece por aqui. A criança monta, junta e compara antes de escrever a conta.',
    intermediario: 'As mesmas ideias com números maiores e problemas em dois passos.',
    avancado: 'A criança acha uma regra, testa e explica por que ela funciona.',
  },
}

/** Os assuntos, com nomes que se usam em casa. */
const TEMAS: Record<Faixa, readonly string[]> = {
  faisca: [
    'Contar e comparar',
    'Juntar e tirar',
    'Padrões',
    'Formas e encaixes',
    'Caminhos',
    'Medir',
    'Dias e ordem do tempo',
    'Pistas',
    'Chance',
  ],
  explorador: [
    'Números até o milhar',
    'As quatro operações',
    'Frações do dia a dia',
    'Padrões',
    'Formas e sólidos',
    'Caminhos e giros',
    'Medidas e dinheiro',
    'Relógio e calendário',
    'Tabelas e gráficos',
    'Chance',
    'Pistas e lógica',
  ],
}

const data = (arquivo: string, tipo: string) =>
  `data:${tipo};base64,${readFileSync(arquivo).toString('base64')}`
const imagem = (nome: string) => data(resolve(PUBLICO, nome), 'image/webp')
const url = (arquivo: string) => `file:///${arquivo.replaceAll('\\', '/')}`
/** Texto seguro para o HTML, com o valor sempre na mesma linha do "R$". */
const t = (texto: string) =>
  texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/R\$ (?=\d)/g, 'R$&nbsp;')
const frase = (texto: string) => (/[.!?…”]$/.test(texto) ? texto : `${texto}.`)
const foto = (j: Jogo, rodada: number, faixa: Faixa) =>
  url(resolve(CACHE, faixa, 'jpg', `${j.nivel}-${j.numero}-${rodada}.jpg`))

const segunda = (r: Rodada) =>
  r.segunda
    ? `<p class="segunda"><b>Depois.</b> ${t(r.segunda.pergunta)} <i>${r.segunda.escolhas.map(t).join(' <s>ou</s> ')}</i></p>`
    : ''
/** A letra do cartão ou a escolha da segunda pergunta vêm antes; a explicação, em seguida. */
const resposta = (r: Rodada) =>
  `${r.letra ? `Letra ${r.letra}. ` : ''}${t(r.resposta)}${r.segunda ? ` <b class="s">Segunda pergunta:</b> ${t(frase(r.segunda.certa))}` : ''}`

const css = `
@font-face{font-family:Nunito;src:url(${data(resolve(COMUM, 'fontes/Nunito.woff2'), 'font/woff2')});font-weight:400 900}
@font-face{font-family:'Baloo 2';src:url(${data(resolve(COMUM, 'fontes/Baloo2.woff2'), 'font/woff2')});font-weight:400 800}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Nunito,Arial,sans-serif;color:#33405c;font-size:10.5pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3{font-family:'Baloo 2',Arial,sans-serif;color:#0f1a33;margin:0;line-height:1.12;font-weight:800}
p{margin:0}
.pagina{position:relative;width:210mm;height:297mm;padding:13mm 14mm 16mm;break-after:page;overflow:hidden;display:flex;flex-direction:column}
.pagina:last-child{break-after:auto}
.rodape{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8.8pt;font-weight:700;color:#5d6a83}
.topo{display:flex;gap:4mm;align-items:center}
.num{flex:none;width:15mm;height:15mm;border-radius:4mm;background:var(--forte);color:#fff;font:800 21pt/15mm 'Baloo 2';text-align:center}
.topo small{display:block;color:var(--forte);font-weight:800;font-size:9.6pt}
.topo h2{font-size:20pt}
.ideia{margin-top:3.5mm;background:var(--clara);border-radius:4mm;padding:3mm 4.5mm;font-size:10.6pt}
.ideia b{color:#0f1a33}
.rodadas{display:flex;flex-direction:column;gap:3.4mm;margin-top:4mm}
.rodada{display:grid;grid-template-columns:96mm 1fr;gap:5mm;align-items:center}
.foto{height:var(--foto,47mm);border:.4mm solid #cfd8e8;border-radius:4mm;background:#fff;display:flex;align-items:center;justify-content:center;padding:1.5mm;overflow:hidden}
.foto img{max-width:100%;max-height:100%;display:block}
.rodada small{display:block;color:var(--forte);font-weight:800;font-size:9.6pt}
.rodada .pergunta{color:#0f1a33;font-weight:800;font-size:11.6pt;line-height:1.32;margin:.6mm 0 1.6mm}
.segunda{margin-bottom:1.6mm}.segunda i{font-style:normal;font-weight:800;color:#0f1a33}.segunda s{text-decoration:none;font-weight:600;color:#5d6a83}
.respostas b.s{color:#0f1a33}
.justa{font-size:9.6pt;line-height:1.34}.justa .rodada .pergunta{font-size:10.6pt}.justa .respostas,.justa .ideia{font-size:9.6pt}.justa .rodadas{gap:2.4mm}
.adulto{display:grid;grid-template-columns:1.15fr 1fr;gap:7mm;margin-top:4.5mm}
.adulto h3,.respostas h3{font-size:12pt;margin-bottom:1mm}
ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1mm}
li{padding-left:3.6mm;position:relative}
li:before{content:'';position:absolute;left:0;top:.52em;width:1.7mm;height:1.7mm;border-radius:50%;background:var(--forte)}
.respostas{margin-top:auto;border:.4mm solid #cfd8e8;border-radius:4mm;padding:3mm 4.5mm;font-size:10.2pt}
.respostas p+p{margin-top:.6mm}
.respostas b{color:var(--forte)}
.capa{padding:0;background:#1d5be8;color:#fff}
.capa .ceu{position:absolute;left:50%;top:220mm;border-radius:50%;transform:translate(-50%,-50%);width:224mm;height:224mm;background:#3a72f5}
.capa .ceu+.ceu{width:156mm;height:156mm;background:#4f86ff}
.capa .texto{position:relative;text-align:center;padding-top:24mm}
.capa h1{color:#fff;font-size:47pt;line-height:1}
.capa h1 em{display:block;font-style:normal;color:#ffc928}
.capa .faixa{display:inline-block;margin-top:6mm;background:#fff;color:#1d5be8;border-radius:99mm;padding:1.6mm 8mm;font:800 16pt 'Baloo 2'}
.capa .frase{margin:6mm auto 0;width:140mm;font-size:14pt;font-weight:700;line-height:1.35}
.cartao{position:absolute;background:#fff;border-radius:5mm;padding:2.5mm;box-shadow:0 2mm 0 #0f3fb3;width:74mm;height:37mm;display:flex;align-items:center;justify-content:center}
.cartao img{max-width:100%;max-height:100%}
.pessoa{position:absolute;bottom:0}
.uso h2{font-size:24pt}
.uso .lead{font-size:12.5pt;margin-top:3mm;color:#0f1a33;font-weight:600}
.passos{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:6mm}
.passos div{background:var(--clara);border-radius:4mm;padding:4mm 5mm}
.passos h3{font-size:13pt;margin-bottom:1mm;color:var(--forte)}
.uso h3.titulo{font-size:15pt;margin:7mm 0 2mm}
.niveis{display:flex;flex-direction:column;gap:2.5mm}
.niveis div{display:grid;grid-template-columns:36mm 1fr;gap:4mm;align-items:center;border-radius:4mm;padding:2.6mm 5mm}
.niveis b{font:800 14pt 'Baloo 2'}
.temas{display:flex;flex-wrap:wrap;gap:2.4mm}.temas span{border:.4mm solid #b9c9ea;border-radius:99mm;padding:1.3mm 5mm;font-weight:800;color:#0f1a33}
.uso p{font-size:11.4pt}
.dupla{display:flex;gap:6mm;align-items:center;margin-top:auto;background:#fff6db;border-radius:5mm;padding:4mm 6mm}
.dupla img{height:27mm}
.abre .cab{background:var(--forte);color:#fff;border-radius:6mm;padding:6mm 8mm}
.abre .cab h2{color:#fff;font-size:27pt}
.abre .cab p{font-size:12pt;font-weight:700;margin-top:1mm}
.lista{margin-top:5mm;display:flex;flex-direction:column;flex:1;justify-content:flex-start}
.lista a{display:grid;grid-template-columns:9mm 1fr 82mm 9mm;gap:3mm;align-items:baseline;color:inherit;text-decoration:none;border-bottom:.25mm solid #dde4ef}
.lista .n{font:800 11pt 'Baloo 2';color:var(--forte);text-align:right}
.lista .tt{font-weight:800;color:#0f1a33}
.lista .p{text-align:right;font-weight:800;color:var(--forte)}
`

function caderno(faixa: Faixa): string {
  const jogos = jogosDa(faixa)
  const f = FAIXAS[faixa]
  const porNivel = (n: Nivel) => jogos.filter((j) => j.nivel === n)
  const paginas: string[] = []
  const cor = (n: Nivel) => `style="--forte:${COR[n].forte};--clara:${COR[n].clara}"`
  const rodape = () =>
    `<div class="rodape"><span>Caderno da família · Matemática · ${f.nome}</span><span>${paginas.length + 1}</span></div>`
  const quantos = porNivel('basico').length

  // Capa
  const cartao = (j: Jogo | undefined, r: number, estilo: string) =>
    j ? `<div class="cartao" style="${estilo}"><img src="${foto(j, r, faixa)}"></div>` : ''
  const [a, b, c] = faixa === 'faisca' ? [0, 3, 7] : [0, 23, 24]
  paginas.push(`<section class="pagina capa"><div class="ceu"></div><div class="ceu"></div>
<div class="texto"><h1>Caderno<em>da família</em></h1><div class="faixa">Matemática · ${f.nome}, ${f.idade}</div>
<p class="frase">Os ${jogos.length} jogos da biblioteca, com a pergunta de cada rodada, como ajudar e as respostas.</p></div>
${cartao(jogos[a], 1, 'left:10mm;top:128mm;transform:rotate(-5deg)')}${cartao(jogos[b], 2, 'right:10mm;top:124mm;transform:rotate(5deg)')}${cartao(jogos[c], 1, 'left:68mm;top:168mm')}
<img class="pessoa" src="${imagem('ilustra/debinha-flat.webp')}" style="left:26mm;height:92mm"><img class="pessoa" src="${imagem('ilustra/dede-flat.webp')}" style="right:30mm;height:94mm"><img class="pessoa" src="${imagem('zappy/happy.webp')}" style="left:88mm;height:42mm;bottom:12mm"></section>`)

  // Como usar
  paginas.push(`<section class="pagina uso" ${cor('basico')}><h2>Como usar este caderno</h2>
<p class="lead">Ele acompanha os jogos de Matemática do ${f.nome}. A criança joga sozinha na plataforma. Com o caderno, você sabe o que ela está aprendendo e pode conversar sobre cada jogo.</p>
<div class="passos">
<div><h3>Antes</h3><p>Ache o jogo na lista do nível. Leia a ideia do jogo, que fica no alto da página.</p></div>
<div><h3>Durante</h3><p>Deixe a criança tocar e errar. O jogo mostra onde olhar de novo. Se ela travar, leia a dica da rodada.</p></div>
<div><h3>Depois</h3><p>Pergunte como ela pensou. Vale explicar falando, apontando ou mostrando na tela.</p></div>
<div><h3>As respostas</h3><p>Elas ficam no fim da página, com o que o Zappy diz quando a criança acerta. Olhe só depois que ela responder.</p></div>
</div>
<h3 class="titulo">Os três níveis</h3>
<div class="niveis">${NIVEIS.map((n) => `<div style="background:${COR[n].clara}"><b style="color:${COR[n].forte}">${NOME_DO_NIVEL[n]}</b><p>${O_NIVEL[faixa][n]}</p></div>`).join('')}</div>
<h3 class="titulo">O que os jogos ensinam</h3>
<div class="temas">${TEMAS[faixa].map((x) => `<span>${x}</span>`).join('')}</div>
<h3 class="titulo">Quanto jogar por dia</h3>
<p>Um jogo por dia já é bastante. Cada um tem três rodadas e não marca tempo nem dá nota. A criança pode repetir quando quiser.</p>
<div class="dupla"><img src="${imagem('ilustra/helena-flat-busto.webp')}"><p><b>${faixa === 'faisca' ? 'A criança ainda não lê?' : 'A leitura ainda cansa?'}</b> Toque em “Ouvir” no alto da tela. O Zappy lê a pergunta em voz alta, e ela joga sem depender da leitura.</p></div>
${rodape()}</section>`)

  // Um nível de cada vez: a lista e, depois, uma página por jogo.
  let proxima = paginas.length + 1
  for (const nivel of NIVEIS) {
    const lista = porNivel(nivel)
    const primeira = proxima + 1
    paginas.push(`<section class="pagina abre" ${cor(nivel)}><div class="cab"><h2>${NOME_DO_NIVEL[nivel]}</h2><p>${lista.length} jogos. ${O_NIVEL[faixa][nivel]}</p></div>
<div class="lista" style="--linha:${quantos > 20 ? '6.55mm' : '13mm'}">${lista
      .map(
        (j, i) =>
          `<a href="#${j.nivel}-${j.numero}" style="line-height:var(--linha);min-height:var(--linha)"><span class="n">${j.numero}</span><span class="tt">${t(j.titulo)}</span><span>${t(j.ensina)}</span><span class="p">${primeira + i}</span></a>`,
      )
      .join('')}</div>${rodape()}</section>`)
    for (const j of lista) {
      const volta = j.rever
        ? ` Se travar, volte ao jogo “${t(j.rever.titulo)}”, do ${j.rever.nivel}.`
        : ''
      paginas.push(`<section class="pagina" id="${j.nivel}-${j.numero}" ${cor(nivel)}>
<div class="topo"><div class="num">${j.numero}</div><div><small>${NOME_DO_NIVEL[nivel]} · ${t(j.ensina)}</small><h2>${t(j.titulo)}</h2></div></div>
<p class="ideia"><b>A ideia do jogo.</b> ${t(frase(j.conversa))}${volta}</p>
<div class="rodadas">${j.rodadas
        .map(
          (r, i) =>
            `<div class="rodada"><div class="foto"><img src="${foto(j, i + 1, faixa)}"></div><div><small>${i + 1}ª rodada</small><p class="pergunta">${t(r.pergunta)}</p>${segunda(r)}<p><b>Dica.</b> ${t(r.dica)}</p></div></div>`,
        )
        .join('')}</div>
<div class="adulto"><div><h3>Como ajudar sem dar a resposta</h3><ul>${j.ajudar.map((x) => `<li>${t(x)}</li>`).join('')}</ul></div><div><h3>O que observar</h3><ul>${j.observar.map((x) => `<li>${t(x)}</li>`).join('')}</ul></div></div>
<div class="respostas"><h3>Respostas</h3>${j.rodadas.map((r, i) => `<p><b>${i + 1}ª rodada.</b> ${resposta(r)}</p>`).join('')}</div>${rodape()}</section>`)
    }
    proxima = paginas.length + 1
  }
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Caderno da família · Matemática · ${f.nome}</title><style>${css}</style></head><body>${paginas.join('\n')}</body></html>`
}

mkdirSync(CACHE, { recursive: true })
for (const faixa of process.argv.slice(2) as Faixa[]) {
  const html = caderno(faixa)
  writeFileSync(resolve(CACHE, `${faixa}.html`), html)
  console.log(faixa, html.split('class="pagina').length - 1, 'páginas')
}
