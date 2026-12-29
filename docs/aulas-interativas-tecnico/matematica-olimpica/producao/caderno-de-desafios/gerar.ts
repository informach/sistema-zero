/**
 * Caderno de desafios e Resoluções de Matemática (Construtor ao Realizador): uma página por jogo, com
 * o desenho e a pergunta de cada rodada, outro caso para praticar e espaço para resolver. Apoio
 * opcional: a prática continua sendo na tela.
 *
 *   1. bancada das bibliotecas no ar e `fotos.mjs` (as fotos ficam em `.cache/`). Os jogos 26 a 39 do
 *      Construtor não têm foto: o texto e o desenho deles estão em `jogos-do-ano.ts` e `figuras.ts`
 *   2. bun gerar.ts construtor inventor ...     (escreve o HTML e o `.json` do Word em `.cache/`)
 *   3. python imprimir.py construtor ...        (escreve `materiais/atividades.*` e `resolucoes.*`)
 *
 * `bun gerar.ts --pedidos` lista as rodadas que abrem por um brinquedo livre e, no papel, usam outro
 * caso: são essas que pedem a foto com `jogo.rodada:posição`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  CACHE,
  FAIXAS,
  type Faixa,
  faltaDesenho,
  type Jogo,
  jogosDa,
  NIVEIS,
  type Nivel,
  NOME_DO_NIVEL,
  type Questao,
  RAIZ,
  type Rodada,
} from './dados'
import noPapel from './no-papel.json'

const COMUM = resolve(RAIZ, 'docs/aulas-interativas-tecnico/matematica-olimpica/assets')
const PERSONAGENS = resolve(RAIZ, 'art/aulas/flat-2d/prototipos')
const LETRAS = 'ABCDEFGH'

/** Debinha e Dedé crescem com a faixa; no Realizador quem recebe é Helena e Júlio. */
const CAPA: Record<Faixa, { cor: string; clara: string; escura: string; dupla: [string, string] }> =
  {
    construtor: {
      cor: '#1d5be8',
      clara: '#3a72f5',
      escura: '#0f3fb3',
      dupla: ['debinha-crianca', 'dede-crianca'],
    },
    inventor: {
      cor: '#7036a7',
      clara: '#854bbd',
      escura: '#4f2080',
      dupla: ['debinha-inventor', 'dede-inventor'],
    },
    arquiteto: {
      cor: '#0b7a3e',
      clara: '#1c9152',
      escura: '#07562b',
      dupla: ['debinha-arquiteto', 'dede-arquiteto'],
    },
    visionario: {
      cor: '#a3271f',
      clara: '#bb4038',
      escura: '#741710',
      dupla: ['debinha-visionario', 'dede-visionario'],
    },
    realizador: {
      cor: '#1c2b4f',
      clara: '#2f4170',
      escura: '#0d1730',
      dupla: ['helena', 'julio'],
    },
  }
/** As cores de cada nível são as mesmas do Caderno da família. */
const COR: Record<Nivel, { forte: string; clara: string }> = {
  basico: { forte: '#1d5be8', clara: '#e6eeff' },
  intermediario: { forte: '#0b7a4b', clara: '#e0f4ea' },
  avancado: { forte: '#7238c9', clara: '#efe6fc' },
}

const data = (arquivo: string, tipo: string) =>
  `data:${tipo};base64,${readFileSync(arquivo).toString('base64')}`
const pessoa = (nome: string) => data(resolve(PERSONAGENS, `${nome}.svg`), 'image/svg+xml')
const url = (arquivo: string) => `file:///${arquivo.replaceAll('\\', '/')}`
/** Texto seguro para o HTML, com o valor sempre na mesma linha do "R$". */
const t = (texto: string) =>
  texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/R\$ (?=\d)/g, () => 'R$&nbsp;')
    .replace(/\n+/g, '<br>')
const frase = (texto: string) => (!texto || /[.!?…”]$/.test(texto) ? texto : `${texto}.`)
const fotoJpg = (faixa: Faixa, j: Jogo, r: number) =>
  resolve(CACHE, faixa, 'jpg', `${j.nivel}-${j.numero}-${r}.jpg`)

const css = `
@font-face{font-family:Nunito;src:url(${data(resolve(COMUM, 'fontes/Nunito.woff2'), 'font/woff2')});font-weight:400 900}
@font-face{font-family:'Baloo 2';src:url(${data(resolve(COMUM, 'fontes/Baloo2.woff2'), 'font/woff2')});font-weight:400 800}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Nunito,Arial,sans-serif;color:#33405c;font-size:10.8pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3{font-family:'Baloo 2',Arial,sans-serif;color:#0f1a33;margin:0;line-height:1.12;font-weight:800}
p{margin:0}
.pagina{position:relative;width:210mm;height:297mm;padding:13mm 14mm 16mm;break-after:page;overflow:hidden;display:flex;flex-direction:column}
.pagina:last-child{break-after:auto}
.rodape{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8.8pt;font-weight:700;color:#5d6a83}
.topo{display:flex;gap:4mm;align-items:center;margin-bottom:4mm}
.num{flex:none;width:15mm;height:15mm;border-radius:4mm;background:var(--forte);color:#fff;font:800 21pt/15mm 'Baloo 2';text-align:center}
.topo small{display:block;color:var(--forte);font-weight:800;font-size:9.6pt}
.topo h2{font-size:20pt}
.rodada{flex:1 0 auto;display:flex;flex-direction:column;border:.4mm solid #cfd8e8;border-radius:4mm;padding:3.2mm 4.5mm 3mm;margin-bottom:3.4mm;background:#fff}
.rodada:last-of-type{margin-bottom:0}
.principal{display:grid;gap:5mm;align-items:center}
.principal.com-foto{grid-template-columns:var(--foto,78mm) 1fr}
.foto{height:var(--altura,41mm);display:flex;align-items:center;justify-content:center;overflow:hidden}
.foto img{max-width:100%;max-height:100%;display:block}
.rodada small{display:block;color:var(--forte);font-weight:800;font-size:9.8pt}
.pergunta{color:#0f1a33;font-weight:800;font-size:11.4pt;line-height:1.34;margin-top:.4mm}
.opcoes{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 4mm;margin-top:2mm}
.opcoes.longas{grid-template-columns:1fr}
.opcoes span{display:flex;gap:2mm;align-items:baseline}
.opcoes b{flex:none;font-family:'Baloo 2';color:var(--forte)}
.espaco{flex:1 1 auto;min-height:9mm;margin-top:2.4mm;border-radius:3mm;background-color:#fbfcfe;background-image:linear-gradient(#e3e9f3 .2mm,transparent .2mm),linear-gradient(90deg,#e3e9f3 .2mm,transparent .2mm);background-size:5mm 5mm;background-position:-.1mm -.1mm;border:.25mm solid #dbe3ef;display:flex;align-items:flex-end;justify-content:flex-end;padding:1.6mm 3mm}
.espaco i{font-style:normal;font-weight:800;font-size:9.6pt;color:#0f1a33;background:#fff;border-radius:2mm;padding:.6mm 2.6mm;border:.25mm solid #cfd8e8;white-space:nowrap}
.outra{margin-top:2.4mm;padding-top:2.2mm;border-top:.3mm dashed #cfd8e8}
.outra p b{color:var(--forte)}
.outra .linha{display:flex;gap:4mm;align-items:flex-end}
.outra .linha p{flex:1}
.outra .linha i{font-style:normal;font-weight:800;font-size:9.6pt;color:#0f1a33;white-space:nowrap}
.natela{margin-top:2mm;color:var(--forte);font-weight:800}
.justa{font-size:9.8pt;line-height:1.32}.justa .pergunta{font-size:10.4pt}.justa .topo{margin-bottom:2.6mm}.justa .rodada{padding:2.4mm 4mm 2.2mm;margin-bottom:2.4mm}.justa .espaco{min-height:8mm;margin-top:1.8mm}.justa .outra{margin-top:1.8mm;padding-top:1.6mm}
.capa{padding:0;background:var(--cor);color:#fff}
.capa .ceu{position:absolute;left:50%;top:222mm;border-radius:50%;transform:translate(-50%,-50%);width:224mm;height:224mm;background:var(--clara2)}
.capa .texto{position:relative;text-align:center;padding-top:24mm}
.capa h1{color:#fff;font-size:47pt;line-height:1}
.capa h1 em{display:block;font-style:normal;color:#ffc928}
.capa .faixa{display:inline-block;margin-top:6mm;background:#fff;color:var(--cor);border-radius:99mm;padding:1.6mm 8mm;font:800 16pt 'Baloo 2'}
.capa .frase{margin:6mm auto 0;width:150mm;text-wrap:balance;font-size:14pt;font-weight:700;line-height:1.35}
.cartao{position:absolute;background:#fff;border-radius:5mm;padding:3mm;box-shadow:0 2mm 0 var(--escura);width:70mm;height:38mm;display:flex;align-items:center;justify-content:center}
.cartao img{max-width:100%;max-height:100%}
.pessoa{position:absolute;bottom:0}
.uso h2{font-size:24pt}
.uso .lead{font-size:12.5pt;margin-top:3mm;color:#0f1a33;font-weight:600}
.passos{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:6mm}
.passos div{background:var(--clara);border-radius:4mm;padding:4mm 5mm}
.passos h3{font-size:13pt;margin-bottom:1mm;color:var(--forte)}
.niveis{display:flex;flex-direction:column;gap:2.5mm;margin-top:2mm}
.niveis div{display:grid;grid-template-columns:36mm 1fr;gap:4mm;align-items:center;border-radius:4mm;padding:2.6mm 5mm}
.niveis b{font:800 14pt 'Baloo 2'}
.uso h3.titulo{font-size:15pt;margin:8mm 0 1mm}
.uso p{font-size:11.6pt}
.abre .cab{background:var(--forte);color:#fff;border-radius:6mm;padding:6mm 8mm}
.abre .cab h2{color:#fff;font-size:27pt}
.abre .cab p{font-size:12pt;font-weight:700;margin-top:1mm}
.lista{margin-top:5mm;display:flex;flex-direction:column}
.lista a{display:grid;grid-template-columns:9mm 1fr 9mm;gap:3mm;align-items:baseline;color:inherit;text-decoration:none;border-bottom:.25mm solid #dde4ef;min-height:var(--linha);line-height:var(--linha)}
.lista .n{font:800 11pt/1 'Baloo 2';color:var(--forte);text-align:right}
.lista .tt{font-weight:800;color:#0f1a33}
.lista .p{text-align:right;font-weight:800;color:var(--forte)}
.colunas{display:grid;grid-template-columns:1fr 1fr;gap:6mm;flex:1;min-height:0;align-items:start}
.coluna{display:flex;flex-direction:column;gap:3mm}
.solucao{border:.35mm solid #cfd8e8;border-radius:3.5mm;padding:2.6mm 3.6mm;font-size:9.8pt;line-height:1.36}
.solucao h3{font-size:12pt;margin-bottom:.8mm}.solucao h3 span{color:var(--forte)}
.solucao p+p{margin-top:1.2mm}
.solucao p>b:first-child{color:var(--forte)}
.solucao strong{color:#0f1a33}
.nivel-res{font-size:16pt;color:var(--forte);margin-bottom:3mm}
`

const cor = (n: Nivel) => `style="--forte:${COR[n].forte};--clara:${COR[n].clara}"`

function opcoes(q: Questao): string {
  if (!q.opcoes.length) return ''
  const longas = q.opcoes.some((o) => o.length > 26)
  return `<div class="opcoes${longas ? ' longas' : ''}">${q.opcoes.map((o, i) => `<span><b>${LETRAS[i]})</b> ${t(o)}</span>`).join('')}</div>`
}
/** O que se pede no fim do espaço de resolver. */
const pede = (q: Questao) =>
  q.tipo === 'ordem' ? 'Ordem: ' : q.tipo === 'escolha' ? 'Letra: ' : 'Resposta: '
const linhas = (q: Questao) =>
  q.tipo === 'ordem' ? '___ , ___ , ___ , ___' : q.tipo === 'escolha' ? '____' : '______________'

function rodada(r: Rodada, n: number, foto: string | null): string {
  const q = r.principal
  const corpo = `<div class="principal${foto ? ' com-foto' : ''}">${foto ? `<div class="foto"><img src="${url(foto)}"></div>` : ''}<div><small>${n}ª rodada</small><p class="pergunta">${t(q.pergunta)}</p>${opcoes(q)}${q.tipo === 'tela' ? '<p class="natela">Esta rodada só existe na tela: abra o jogo e experimente.</p>' : ''}</div></div>`
  const espaco =
    q.tipo === 'tela'
      ? ''
      : `<div class="espaco">${q.tipo === 'aberta' ? '' : `<i>${pede(q)}${linhas(q)}</i>`}</div>`
  const o = r.outra
  const outra = o
    ? `<div class="outra"><div class="linha"><p><b>Outro caso.</b> ${t(o.pergunta)}</p>${o.tipo === 'aberta' ? '' : `<i>${pede(o)}${o.tipo === 'ordem' ? linhas(o) : '________'}</i>`}</div>${opcoes(o)}</div>`
    : ''
  return `<div class="rodada">${corpo}${espaco}${outra}</div>`
}

function capa(faixa: Faixa, jogos: Jogo[], titulo: [string, string], frase: string): string {
  const f = FAIXAS[faixa]
  const c = CAPA[faixa]
  const escolhidos = noPapel.capa[faixa].map((ref) => {
    const [nivel, jogo, r] = ref.split(/[ .]/)
    const j = jogos.find((x) => x.nivel === nivel && x.numero === Number(jogo))
    if (!j?.rodadas[Number(r) - 1]?.foto) throw Error(`capa sem desenho: ${faixa} ${ref}`)
    return { j, r: Number(r) }
  })
  const lugar = [
    'left:10mm;top:128mm;transform:rotate(-5deg)',
    'right:10mm;top:125mm;transform:rotate(5deg)',
    'left:70mm;top:170mm',
  ]
  return `<section class="pagina capa" style="--cor:${c.cor};--clara2:${c.clara};--escura:${c.escura}"><div class="ceu"></div>
<div class="texto"><h1>${titulo[0]}<em>${titulo[1]}</em></h1><div class="faixa">Matemática · ${f.nome}, ${f.idade}</div><p class="frase">${frase}</p></div>
${escolhidos.map((x, i) => `<div class="cartao" style="${lugar[i]}"><img src="${url(fotoJpg(faixa, x.j, x.r))}"></div>`).join('')}
<img class="pessoa" src="${pessoa(c.dupla[0])}" style="left:18mm;height:98mm"><img class="pessoa" src="${pessoa(c.dupla[1])}" style="right:18mm;height:98mm"></section>`
}

const pagina = (livro: string, corpo: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${livro}</title><style>${css}</style></head><body>${corpo}</body></html>`

function caderno(faixa: Faixa, jogos: Jogo[]): string {
  const f = FAIXAS[faixa]
  const paginas: string[] = []
  const rodape = () =>
    `<div class="rodape"><span>Caderno de desafios · Matemática · ${f.nome}</span><span>${paginas.length + 1}</span></div>`
  paginas.push(
    capa(
      faixa,
      jogos,
      ['Caderno', 'de desafios'],
      `Os ${jogos.length} jogos da biblioteca, com espaço para resolver do seu jeito.`,
    ),
  )
  paginas.push(`<section class="pagina uso" ${cor('basico')}><h2>Como usar este caderno</h2>
<p class="lead">Este caderno acompanha os jogos de Matemática do ${f.nome}. A prática principal é na tela, onde você testa a ideia e vê o que acontece. Use o caderno para rever um jogo ou praticar mais.</p>
<div class="passos">
<div><h3>Escolha o jogo</h3><p>O número e o nome são os mesmos da biblioteca. Vá do Básico ao Avançado.</p></div>
<div><h3>Faça as três rodadas</h3><p>Elas sobem um degrau de cada vez. Use o quadriculado para desenhar, montar a conta ou explicar.</p></div>
<div><h3>Tente outro caso</h3><p>Depois da rodada, faça o outro caso sem olhar o que você já escreveu. A ideia é a mesma.</p></div>
<div><h3>Confira depois</h3><p>As respostas ficam no caderno de Resoluções. Errou? Leia a explicação e refaça com os números da rodada.</p></div>
</div>
<h3 class="titulo">Os três níveis</h3>
<div class="niveis">${NIVEIS.map((n) => `<div style="background:${COR[n].clara}"><b style="color:${COR[n].forte}">${NOME_DO_NIVEL[n]}</b><p>${{ basico: 'A ideia principal de cada assunto, com números menores.', intermediario: 'Problemas com mais de um passo.', avancado: 'Desafios no estilo das olimpíadas, para testar, justificar e generalizar.' }[n]}</p></div>`).join('')}</div>
${rodape()}</section>`)
  for (const nivel of NIVEIS) {
    const lista = jogos.filter((j) => j.nivel === nivel)
    const primeira = paginas.length + 2
    paginas.push(`<section class="pagina abre" ${cor(nivel)}><div class="cab"><h2>${NOME_DO_NIVEL[nivel]}</h2><p>${lista.length} jogos, com três rodadas cada um</p></div>
<div class="lista" style="--linha:${lista.length > 36 ? '5.7mm' : lista.length > 28 ? '6mm' : '8.6mm'}">${lista
      .map(
        (j, i) =>
          `<a href="#${j.nivel}-${j.numero}"><span class="n">${j.numero}</span><span class="tt">${t(j.titulo)}</span><span class="p">${primeira + i}</span></a>`,
      )
      .join('')}</div>${rodape()}</section>`)
    for (const j of lista)
      paginas.push(`<section class="pagina jogo" id="${j.nivel}-${j.numero}" ${cor(nivel)}>
<div class="topo"><div class="num">${j.numero}</div><div><small>${NOME_DO_NIVEL[nivel]}</small><h2>${t(j.titulo)}</h2></div></div>
${j.rodadas.map((r, i) => rodada(r, i + 1, r.foto ? fotoJpg(faixa, j, i + 1) : null)).join('')}${rodape()}</section>`)
  }
  return pagina(`Caderno de desafios · Matemática · ${f.nome}`, paginas.join('\n'))
}

/** A letra ou o número vêm antes; a explicação, em seguida. */
const solucao = (rotulo: string, q: Questao) =>
  q.tipo === 'tela'
    ? `<p><b>${rotulo}.</b> Só na tela: a resposta muda com a sua montagem.</p>`
    : `<p><b>${rotulo}.</b> <strong>${t(frase(q.resposta))}</strong> ${t(q.explicacao)}</p>`

function resolucoes(faixa: Faixa, jogos: Jogo[]): string {
  const f = FAIXAS[faixa]
  const blocos = NIVEIS.map(
    (nivel) =>
      `<div class="fluxo" data-nivel="${NOME_DO_NIVEL[nivel]}" ${cor(nivel)}>${jogos
        .filter((j) => j.nivel === nivel)
        .map(
          (j) =>
            `<div class="solucao"><h3><span>${j.numero}.</span> ${t(j.titulo)}</h3>${j.rodadas.map((r, i) => solucao(`${i + 1}ª rodada`, r.principal) + (r.outra ? solucao('Outro caso', r.outra) : '')).join('')}</div>`,
        )
        .join('')}</div>`,
  ).join('')
  return pagina(
    `Resoluções · Matemática · ${f.nome}`,
    `${capa(faixa, jogos, ['Resoluções', 'comentadas'], 'As respostas do Caderno de desafios, com a explicação de cada uma. Confira depois de tentar.')}${blocos}<template id="rodape">Resoluções · Matemática · ${f.nome}</template>`,
  )
}

const args = process.argv.slice(2)
if (args[0] === '--pedidos') {
  for (const faixa of Object.keys(FAIXAS) as Faixa[])
    for (const nivel of NIVEIS) {
      const pedidos = jogosDa(faixa)
        .filter((j) => j.nivel === nivel)
        .flatMap((j) =>
          j.rodadas.flatMap((r, i) =>
            r.principal.posicao ? [`${j.numero}.${i + 1}:${r.principal.posicao}`] : [],
          ),
        )
      if (pedidos.length) console.log(`${faixa}/matematica/${nivel}`, pedidos.join(' '))
    }
} else {
  for (const faixa of args as Faixa[]) {
    const jogos = jogosDa(faixa)
    const ruins = jogos.flatMap((j) =>
      j.rodadas.flatMap((r, i) =>
        faltaDesenho(r) && r.principal.tipo !== 'tela' ? [`${j.nivel} ${j.numero}.${i + 1}`] : [],
      ),
    )
    if (ruins.length) console.log(faixa, 'pergunta que fala de um desenho sem foto:', ruins)
    mkdirSync(resolve(CACHE, faixa), { recursive: true })
    for (const r of jogos.flatMap((j) => j.rodadas))
      if (r.figura && r.foto) writeFileSync(r.foto.replace(/png$/, 'svg'), r.figura)
    writeFileSync(resolve(CACHE, `${faixa}-atividades.html`), caderno(faixa, jogos))
    writeFileSync(resolve(CACHE, `${faixa}-resolucoes.html`), resolucoes(faixa, jogos))
    const doWord = jogos.map((j) => ({
      ...j,
      nomeDoNivel: NOME_DO_NIVEL[j.nivel],
      rodadas: j.rodadas.map(({ figura, ...r }, i) => ({
        ...r,
        foto: r.foto ? fotoJpg(faixa, j, i + 1) : null,
      })),
    }))
    writeFileSync(resolve(CACHE, `${faixa}.json`), JSON.stringify(doWord))
    console.log(faixa, jogos.length, 'jogos')
  }
}
