/**
 * As apostilas de Matemática: a do Explorador (32 aulas), a da família (8) e a de quem ensina (10).
 * O texto e os números são os das aulas (`curso-editorial.json`, roteiros e storyboards).
 *
 *   1. bun gerar.ts explorador familia professores   (escreve o HTML e os dados do Word em `.cache/`)
 *   2. python imprimir.py explorador ...             (confere as páginas e escreve o PDF)
 *   3. python word.py explorador ...                 (escreve o Word e confere as páginas no Word)
 *
 * `bun gerar.ts explorador --aulas 1-8` escreve só um trecho, para olhar enquanto se escreve.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Livro, livros, type Nome } from './livros'
import {
  type AulaDeAdulto,
  type AulaDoExplorador,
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
const nomes = args.filter((a) => a in livros) as Nome[]
if (!nomes.length) throw new Error('Diga quais: explorador, familia, professores.')

const daCrianca = (a: AulaDeAdulto | AulaDoExplorador): a is AulaDoExplorador => 'vez' in a

function paginasDaAula(
  livro: Livro,
  a: AulaDeAdulto | AulaDoExplorador,
  n: number,
  cores: string,
  id: string,
) {
  const sobre = daCrianca(a) ? `Aula ${n} · ${a.assunto}` : `Aula ${n}`
  const frente = `${topo(n, sobre, a.titulo)}<p class="ideia">${daCrianca(a) ? '<b>A ideia.</b> ' : ''}${t(a.ideia)}</p>${a.partes.map(bloco).join('')}`
  if (daCrianca(a))
    return [
      pagina('crianca', cores, frente, id),
      pagina(
        'crianca',
        cores,
        `${topo(n, sobre, a.titulo, true)}<div class="engano"><h3>${t(a.engano.t)}</h3><div class="fala">${cara(a.engano.quem)}<q>${t(a.engano.diz)}</q></div>${figura(a.engano.fig)}${ps(a.engano.p)}</div><p class="lembre"><b>Lembre.</b> ${t(a.lembre)}</p><h3 class="titulo sua">Sua vez</h3><div class="vez">${a.vez.map(questao).join('')}</div><p class="jogo">Quer mais? Na biblioteca A Floresta dos Números, abra o jogo ${n}, <b>${t(livro.jogos![n - 1]!)}</b>${/[?!]$/.test(livro.jogos![n - 1]!) ? '' : '.'}</p>`,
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
  const [de, ate] = trecho ?? [1, livro.aulas.length]
  const base = cor(...livro.cor)
  const coresDa = (n: number) =>
    cor(
      ...(livro.modulos[livro.modulos.findIndex((m) => n >= m.de && n <= m.ate)]?.cor ?? livro.cor),
    )
  const aulas = livro.aulas.slice(de! - 1, ate).map((a, i) => ({ a, n: de! + i }))
  // Capa, "Como usar" e índice vêm antes: a primeira aula abre na página 4.
  const abre = (n: number) => 4 + (n - 1) * 2
  const respostas = 4 + livro.aulas.length * 2
  const inicio = [
    pagina('capa', base, livro.capa),
    pagina('uso', base, comoUsar(livro, respostas)),
    pagina(
      'indice',
      base,
      livro.diario
        ? `<h2>As aulas e o seu caminho</h2><p class="ideia">${t(livro.diario.lead)}</p><div class="preencha diario" style="grid-template-rows:auto repeat(${livro.aulas.length},1fr)">${['Aula', '', 'Página', 'Fiz em', livro.diario.coluna].map((x) => `<div class="cab">${t(x)}</div>`).join('')}${livro.aulas.map((a, i) => `<div class="n">${i + 1}</div><div><a href="#aula-${i + 1}">${t(a.titulo)}</a></div><div class="n">${abre(i + 1)}</div><div></div><div></div>`).join('')}</div>`
        : `<h2>O que tem em cada aula</h2><div class="modulos">${livro.modulos
            .map(
              (m) =>
                `<div ${cor(...m.cor)}><h3>${t(m.t)}</h3>${livro.aulas
                  .slice(m.de - 1, m.ate)
                  .map(
                    (a, i) =>
                      `<a href="#aula-${m.de + i}"><span>${m.de + i}</span><span>${t(a.titulo)}</span><b>${abre(m.de + i)}</b></a>`,
                  )
                  .join('')}</div>`,
            )
            .join(
              '',
            )}<div ${base}><a href="#respostas"><span></span><span>Respostas do “Sua vez”</span><b>${respostas}</b></a></div></div>`,
    ),
  ]
  const miolo = aulas.flatMap(({ a, n }) => paginasDaAula(livro, a, n, coresDa(n), `aula-${n}`))
  const fim: string[] = []
  if (livro.respostas) {
    const grupos = livro.respostas.filter(([x, y]) => y >= de! && x <= ate!)
    for (const [i, [x, y]] of grupos.entries())
      fim.push(
        pagina(
          '',
          base,
          `<div class="topo menor"><div><h2 class="grande">Respostas do “Sua vez”</h2><small>Aulas ${x} a ${y}</small></div></div>${i ? '' : '<p class="ideia">Resolva primeiro. Depois confira aqui. Se deu diferente, volte à aula e ache onde o caminho mudou.</p>'}<div class="respostas">${livro.aulas
            .slice(x - 1, y)
            .map(
              (a, k) =>
                `<section ${coresDa(x + k)}><h3>Aula ${x + k}</h3>${(a as AulaDoExplorador).vez.map((v, j) => `<p><b>${j + 1}.</b> ${t(v.r)}</p>`).join('')}</section>`,
            )
            .join('')}</div>`,
          i ? '' : 'respostas',
        ),
      )
  }
  const todas = trecho ? [...miolo, ...fim] : [...inicio, ...miolo, ...fim]
  const numeradas = todas.map((p, i) =>
    p.includes('class="pagina capa"')
      ? p
      : p.replace(
          /<\/section>$/,
          () =>
            `<div class="rodape"><span>${livro.rodape}</span><span>${i + 1}</span></div></section>`,
        ),
  )
  writeFileSync(resolve(CACHE, `${nome}.html`), documento(livro.titulo, numeradas))
  if (!trecho)
    writeFileSync(
      resolve(CACHE, `${nome}.json`),
      JSON.stringify(
        {
          ...livro,
          capa: undefined,
          palavras: livro.palavras(respostas),
          paginas: todas.length,
          respostasNa: respostas,
        },
        null,
        1,
      ),
    )
  console.log(nome, todas.length, 'páginas')
}
