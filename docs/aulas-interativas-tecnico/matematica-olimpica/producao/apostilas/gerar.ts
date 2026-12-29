/**
 * As apostilas de Matemática: uma por faixa, a da família e a de quem ensina. O texto e os números
 * são os das aulas (`curso-editorial.json`, roteiros e storyboards).
 *
 *   1. bun gerar.ts construtor familia ...   (escreve o HTML e os dados do Word em `.cache/`)
 *   2. python imprimir.py construtor ...     (confere as páginas e escreve o PDF)
 *   3. python word.py construtor ...         (escreve o Word e confere as páginas no Word)
 *
 * Para olhar só um trecho enquanto se escreve: `bun gerar.ts construtor --aulas 9-16` e depois
 * `python imprimir.py --olhar construtor-9-16`.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Livro, livros, type Nome } from './livros'
import {
  type AulaDeAdulto,
  type AulaDoAluno,
  bloco,
  cara,
  cor,
  documento,
  figura,
  PROTOTIPO,
  pagina,
  ps,
  questao,
  RAIZ,
  t,
  topo,
  zeraFiguras,
} from './modelo'

const CACHE = resolve(RAIZ, '.cache/apostilas')
mkdirSync(CACHE, { recursive: true })
const args = process.argv.slice(2)
const trecho = args.includes('--aulas')
  ? args[args.indexOf('--aulas') + 1]!.split('-').map(Number)
  : null
/** Só a capa, o "Como usar" e o índice, para olhar antes de as aulas ficarem prontas. */
const soCapa = args.includes('--capa')
const nomes = args.filter((a) => a in livros) as Nome[]
if (!nomes.length) throw new Error(`Diga quais: ${Object.keys(livros).join(', ')}.`)

type Aula = AulaDeAdulto | AulaDoAluno
const doAluno = (a: Aula): a is AulaDoAluno => 'vez' in a

/** As aulas do livro, pelo número: cada arquivo `aulas/<livro>-<de>-<até>.ts` traz um trecho. */
async function aulasDe(nome: Nome, de: number, ate: number) {
  const aulas = new Map<number, Aula>()
  for (const f of readdirSync(resolve(import.meta.dir, 'aulas'))) {
    const m = f.match(new RegExp(`^${nome}-(\\d+)-(\\d+)\\.ts$`))
    if (!m || Number(m[1]) > ate || Number(m[2]) < de) continue
    const { aulas: trazidas } = (await import(`./aulas/${f}`)) as { aulas: Aula[] }
    if (trazidas.length !== Number(m[2]) - Number(m[1]) + 1 && !trecho)
      throw new Error(`${f} tem ${trazidas.length} aulas.`)
    for (const [i, a] of trazidas.entries()) aulas.set(Number(m[1]) + i, a)
  }
  return aulas
}

type Atividade = { key: string; content: { title: string } }
type JogoDoMapa = { numero: number; titulo: string; rodadas: { chave: string }[][] }

/** O jogo do mapa que traz a atividade: a criança vê o número e o nome dele, nunca o título da atividade. */
function jogoDoMapa(nome: Nome, nivel: string, titulo: string, n: number) {
  const pasta = resolve(RAIZ, `docs/aulas-interativas/${nome}/bibliotecas/matematica-olimpica`)
  const ler = (f: string) => JSON.parse(readFileSync(resolve(pasta, f), 'utf8'))
  const achados = readdirSync(resolve(pasta, 'importacao'))
    .filter((f) => f.startsWith(`matematica-${nome}-${nivel}-`))
    .flatMap((f) => ler(`importacao/${f}`).activities as Atividade[])
    .filter((x) => x.content.title === titulo)
  if (achados.length !== 1)
    throw new Error(`Aula ${n}: ${achados.length} atividades com o nome "${titulo}" (${nivel}).`)
  const { key } = achados[0]!
  // Os jogos do conteúdo do ano (26 a 39 do Construtor) são uma atividade cada um, com o próprio nome.
  const doAno = key.match(/^mo\.construtor\.jogo\.\w+\.(\d+)$/)
  if (doAno) return { numero: Number(doAno[1]), titulo }
  const jogos = ler(`mapa-${nivel}.json`).jogos as JogoDoMapa[]
  const jogo = jogos.find((j) => j.rodadas.flat().some((c) => c.chave === key))
  if (!jogo) throw new Error(`Aula ${n}: "${titulo}" (${nivel}) não está em nenhum jogo do mapa.`)
  return jogo
}

/** O convite do fim da aula, com o número e o nome do jogo no mapa da biblioteca. */
function convite(livro: Livro, nome: Nome, a: AulaDoAluno, n: number) {
  const escrito = (biblioteca: string, numero: number, titulo: string) =>
    `Quer mais? Na biblioteca ${biblioteca}, abra o jogo ${numero}, **${titulo}**${/[?!]$/.test(titulo) ? '' : '.'}`
  if (livro.jogos) return escrito(livro.bibliotecas!.basico, n, livro.jogos[n - 1]!)
  if (!a.jogo) throw new Error(`Aula ${n}: falta o jogo.`)
  const [nivel, titulo] = a.jogo
  const jogo = jogoDoMapa(nome, nivel, titulo, n)
  return escrito(livro.bibliotecas![nivel], jogo.numero, jogo.titulo)
}

/** A letra das respostas: menor nas faixas em que elas são mais compridas. */
const LETRA_DAS_RESPOSTAS: Partial<Record<Nome, number>> = {
  construtor: 11.5,
  inventor: 11,
  arquiteto: 10.6,
  visionario: 10.6,
  realizador: 10.6,
}
/** A altura de cada coluna de respostas, em milímetros. No Realizador há mais contas que não quebram de linha. */
const ALTURA_DAS_RESPOSTAS: Partial<Record<Nome, number>> = { realizador: 232 }
/** As respostas em páginas de duas colunas: cada página leva o que cabe, medido pelo texto. */
function gruposDeRespostas(aulas: AulaDoAluno[], letra: number, cabe: number) {
  const grupos: [number, number][] = []
  const linha = letra * 1.38 * 0.3528 // em milímetros
  const letras = 580 / letra // por linha, numa coluna de 87 mm
  let coluna = 2
  let usado = 0
  for (const [i, a] of aulas.entries()) {
    const tamanho = (r: string) => r.replace(/\*\*|[{}^_]/g, '').length + 3
    const linhas = a.vez.reduce((s, v) => s + Math.ceil(tamanho(v.r) / letras), 0)
    const altura = 9 + linhas * linha
    // O alto da primeira página leva também o recado de antes das respostas.
    if (usado + altura > (grupos.length > 1 ? cabe : 212)) {
      coluna++
      usado = 0
    }
    if (coluna > 1 || !grupos.length) {
      grupos.push([i + 1, i + 1])
      coluna = 0
      usado = 0
    }
    grupos.at(-1)![1] = i + 1
    usado += altura
  }
  return grupos
}
/** O índice, com os módulos repartidos em páginas de até 33 aulas. A mais cheia fica a menos cheia possível. */
function paginasDoIndice(livro: Livro) {
  type Modulos = Livro['modulos']
  if (livro.diario) return [livro.modulos]
  // Cada aula ocupa uma linha, e o nome do módulo, uma e meia. A última página leva também a linha das respostas.
  const cheia = (ms: Modulos, ultima: boolean) =>
    ms.reduce((s, m) => s + m.ate - m.de + 2.5, ultima ? 1.5 : 0)
  const reparte = (ms: Modulos, paginas: number): { folhas: Modulos[]; maior: number } => {
    if (paginas === 1) return { folhas: [ms], maior: cheia(ms, true) }
    return ms
      .slice(0, ms.length - paginas + 1)
      .map((_, i) => {
        const resto = reparte(ms.slice(i + 1), paginas - 1)
        const folha = ms.slice(0, i + 1)
        return {
          folhas: [folha, ...resto.folhas],
          maior: Math.max(cheia(folha, false), resto.maior),
        }
      })
      .reduce((melhor, x) => (x.maior < melhor.maior ? x : melhor))
  }
  return reparte(livro.modulos, Math.ceil(livro.total / 33)).folhas
}

function paginasDaAula(livro: Livro, nome: Nome, a: Aula, n: number, cores: string, id: string) {
  const sobre = doAluno(a) ? `Aula ${n} · ${a.assunto}` : `Aula ${n}`
  const frente = `${topo(n, sobre, a.titulo)}<p class="ideia">${doAluno(a) ? '<b>A ideia.</b> ' : ''}${t(a.ideia)}</p>${a.partes.map(bloco).join('')}`
  if (doAluno(a))
    return [
      pagina(nome, cores, frente, id),
      pagina(
        nome,
        cores,
        `${topo(n, sobre, a.titulo, true)}<div class="engano"><h3>${t(a.engano.t)}</h3><div class="fala">${cara(a.engano.quem)}<q>${t(a.engano.diz)}</q></div>${figura(a.engano.fig)}${ps(a.engano.p)}</div><p class="lembre"><b>Lembre.</b> ${t(a.lembre)}</p><h3 class="titulo sua">Sua vez</h3><div class="vez">${a.vez.map(questao).join('')}</div><p class="jogo">${t(convite(livro, nome, a, n))}</p>`,
      ),
    ]
  const q = a.semana.quadro
  return [
    pagina('adulto', cores, frente, id),
    pagina(
      'adulto',
      cores,
      `${topo(n, sobre, a.titulo, true)}<h3 class="titulo guardar">Guarde isto</h3><div class="guarde">${a.guarde.map(([b, x]) => `<div><b>${t(b)}</b>${t(x)}</div>`).join('')}</div><h3 class="titulo decidir">Dois casos para decidir</h3><div class="casos">${a.casos.map((c) => `<div><p>${t(c.caso)}</p><p class="pe">${t(c.pergunta)}</p><p>${t(c.r)}</p></div>`).join('')}</div><div class="semana"><h3 class="titulo">${t(a.semana.t)}</h3><ol class="${a.semana.passos.length > 1 ? '' : 'um'}">${a.semana.passos.map((x) => `<li>${t(x)}</li>`).join('')}</ol><div class="preencha" style="grid-template-columns:${q.larguras ?? `repeat(${q.cab.length},1fr)`};grid-template-rows:auto repeat(${q.linhas.length},1fr)">${q.cab.map((x) => `<div class="cab">${t(x)}</div>`).join('')}${q.linhas.flatMap((l) => l.map((x, i) => `<div class="${i ? '' : 'rot'}">${t(x)}</div>`)).join('')}</div></div><p class="sinal"><b>Deu certo se:</b> ${t(a.sinal)}</p>`,
    ),
  ]
}

function comoUsar(livro: Livro, respostas: number) {
  const p = livro.palavras(respostas)
  return `<h2>Como usar esta apostila</h2><p class="lead">${t(p.lead)}</p><div class="passos">${p.passos.map(([a, b]) => `<div><h3>${t(a)}</h3>${ps([b])}</div>`).join('')}</div><div class="dupla"><img src="${PROTOTIPO(livro.quem)}" alt=""><p>${t(p.fala)}</p></div>`
}

for (const nome of nomes) {
  const livro = livros[nome]
  zeraFiguras()
  const [de, ate] = trecho ?? [1, livro.total]
  const base = cor(...livro.cor)
  const coresDa = (n: number) =>
    cor(...(livro.modulos.find((m) => n >= m.de && n <= m.ate)?.cor ?? livro.cor))
  const escritas = await aulasDe(nome, de!, ate!)
  const numeros = Array.from({ length: ate! - de! + 1 }, (_, i) => de! + i)
  const faltam = numeros.filter((n) => !escritas.has(n))
  if (faltam.length && !trecho && !soCapa)
    throw new Error(`${nome}: faltam as aulas ${faltam.join(', ')}.`)
  const aulas = numeros.flatMap((n) => (escritas.has(n) ? [{ a: escritas.get(n)!, n }] : []))
  // Capa, "Como usar" e índice vêm antes da primeira aula.
  const indice = paginasDoIndice(livro)
  const abre = (n: number) => 3 + indice.length + (n - 1) * 2
  const respostas = abre(livro.total + 1)
  const alunos = aulas.filter((x): x is { a: AulaDoAluno; n: number } => doAluno(x.a))
  // O índice e as aulas levam os mesmos títulos do curso.
  const curso = JSON.parse(
    readFileSync(resolve(RAIZ, livro.pasta, '../curso-editorial.json'), 'utf8'),
  ).aulas as { numero: number; titulo: string }[]
  const titulo = (n: number) => curso.find((a) => a.numero === n)!.titulo
  if (curso.length !== livro.total) throw new Error(`${nome}: o curso tem ${curso.length} aulas.`)
  for (const { a, n } of aulas)
    if (a.titulo !== titulo(n))
      throw new Error(`Aula ${n}: aqui "${a.titulo}", no curso "${titulo(n)}".`)
  const inicio = trecho
    ? []
    : [
        pagina('capa', base, livro.capa),
        pagina('uso', base, comoUsar(livro, respostas)),
        ...indice.map((modulos, p) =>
          pagina(
            'indice',
            base,
            livro.diario
              ? `<h2>As aulas e o seu caminho</h2><p class="ideia">${t(livro.diario.lead)}</p><div class="preencha diario" style="grid-template-rows:auto repeat(${livro.total},1fr)">${['Aula', '', 'Página', 'Fiz em', livro.diario.coluna].map((x) => `<div class="cab">${t(x)}</div>`).join('')}${numeros.map((n) => `<div class="n">${n}</div><div><a href="#aula-${n}">${t(titulo(n))}</a></div><div class="n">${abre(n)}</div><div></div><div></div>`).join('')}</div>`
              : `<h2>${p ? 'O que tem em cada aula (continuação)' : 'O que tem em cada aula'}</h2><div class="modulos${livro.total / indice.length < 24 ? ' curto' : ''}">${modulos
                  .map(
                    (m) =>
                      `<div ${cor(...m.cor)}><h3>${t(m.t)}</h3>${numeros
                        .slice(m.de - 1, m.ate)
                        .map(
                          (n) =>
                            `<a href="#aula-${n}"><span>${n}</span><span>${t(titulo(n))}</span><b>${abre(n)}</b></a>`,
                        )
                        .join('')}</div>`,
                  )
                  .join(
                    '',
                  )}${p === indice.length - 1 ? `<div ${base}><a href="#respostas"><span></span><span>Respostas do “Sua vez”</span><b>${respostas}</b></a></div>` : ''}</div>`,
          ),
        ),
      ]
  const miolo = aulas.flatMap(({ a, n }) =>
    paginasDaAula(livro, nome, a, n, coresDa(n), `aula-${n}`),
  )
  const letra = LETRA_DAS_RESPOSTAS[nome] ?? 12
  const fim = gruposDeRespostas(
    alunos.map((x) => x.a),
    letra,
    ALTURA_DAS_RESPOSTAS[nome] ?? 238,
  ).map(([x, y], i) =>
    pagina(
      '',
      base,
      `<div class="topo menor"><div><h2 class="grande">Respostas do “Sua vez”</h2><small>Aulas ${alunos[x - 1]!.n} a ${alunos[y - 1]!.n}</small></div></div>${i ? '' : `<p class="ideia">${t(livro.antesDasRespostas ?? 'Resolva primeiro. Depois confira aqui. Se deu diferente, volte à aula e ache onde o caminho mudou.')}</p>`}<div class="respostas" style="font-size:${letra}pt">${alunos
        .slice(x - 1, y)
        .map(
          ({ a, n }) =>
            `<section ${coresDa(n)}><h3>Aula ${n}</h3>${a.vez.map((v, j) => `<p><b>${j + 1}.</b> ${t(v.r)}</p>`).join('')}</section>`,
        )
        .join('')}</div>`,
      i ? '' : 'respostas',
    ),
  )
  const todas = soCapa ? inicio : [...inicio, ...miolo, ...fim]
  const numeradas = todas.map((p, i) =>
    p.includes('class="pagina capa"')
      ? p
      : p.replace(
          /<\/section>$/,
          () =>
            `<div class="rodape"><span>${livro.rodape}</span><span>${i + 1}</span></div></section>`,
        ),
  )
  const saida = trecho ? `${nome}-${de}-${ate}` : soCapa ? `${nome}-capa` : nome
  writeFileSync(resolve(CACHE, `${saida}.html`), documento(livro.titulo, numeradas))
  if (!trecho && !soCapa)
    writeFileSync(
      resolve(CACHE, `${nome}.json`),
      JSON.stringify(
        {
          ...livro,
          capa: undefined,
          aulas: aulas.map(({ a, n }) =>
            doAluno(a) ? { ...a, convite: convite(livro, nome, a, n) } : a,
          ),
          palavras: livro.palavras(respostas),
          indice,
          paginas: todas.length,
          respostasNa: respostas,
        },
        null,
        1,
      ),
    )
  console.log(
    saida,
    todas.length,
    'páginas',
    faltam.length ? `(faltam as aulas ${faltam.join(', ')})` : '',
  )
}
