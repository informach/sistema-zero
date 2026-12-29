/**
 * Os arquivos de produção dos vídeos (roteiros, `cenas.json` e storyboards), tirados de
 * `faixa-faisca-cena-viva-videos.ts`. Os textos para voz do Zappy, do Dedé e da Debinha saem do
 * `cenas.json` pelas regras comuns (`zappy_no_video.py`), com o `conferir.py --vozes` da pasta.
 */
import { CURSOS, type CursoCenaViva, divisaoDoCurso } from './faixa-faisca-cena-viva'
import {
  CLIPES,
  type ClipeDaAula,
  CURSO_DOS_VIDEOS,
  clipesDoCurso,
  duracaoEstimada,
  type LinhaDaCena,
} from './faixa-faisca-cena-viva-videos'
import { formatarJson } from './formatar-json'

const NOMES: Record<string, string> = {
  helena: 'Helena',
  zappy: 'Zappy',
  'dede-crianca': 'Dedé criança',
  'debinha-crianca': 'Debinha criança',
}
const nome = (id: string) => NOMES[id] ?? id
const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')

const atuacao = (linha: LinhaDaCena): string =>
  linha.poses
    .map(([quem, pose]) =>
      pose === 'falando' ? `${nome(quem)} fala` : `${nome(quem)} \`${pose}\``,
    )
    .join('; ') || 'só a voz da Helena'

export const cenasDosVideos = () => cenasDosClipes(CURSO_DOS_VIDEOS, CLIPES)

const palavras = (texto: string) => texto.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? []

/**
 * Em qual das vezes que a frase aparece na fala a linha está. A frase curta também pode aparecer antes, dentro de outra:
 * o "duas..." da contagem vem depois do "duas pegadas", e a pausa caía no lugar errado.
 */
export function ocorrencias(clipe: ClipeDaAula) {
  const texto = palavras(clipe.linhas.map((linha) => linha.ancora).join(' '))
  let inicio = 0
  return clipe.linhas.map((linha) => {
    const frase = palavras(linha.ancora)
    let vezes = 1
    for (let i = 0; i < inicio; i++)
      if (frase.length && frase.every((palavra, j) => texto[i + j] === palavra)) vezes++
    inicio += frase.length
    return vezes > 1 ? { ocorrencia: vezes } : {}
  })
}

/** O `cenas.json` de uma trilha (a do Explorador usa a mesma forma e marca a vez de cada frase repetida). */
export function cenasDosClipes(
  curso: string,
  lista: readonly ClipeDaAula[],
  vezes: (clipe: ClipeDaAula) => { ocorrencia?: number }[] = () => [],
) {
  return {
    curso,
    versao: 1,
    clipes: lista.map((clipe) => {
      const vez = vezes(clipe)
      return {
        clipe: clipe.id,
        aula: clipe.aula,
        titulo: clipe.titulo,
        duracaoEstimadaS: duracaoEstimada(clipe),
        elenco: clipe.elenco,
        cenario: clipe.cenario,
        objetos: clipe.objetos,
        planos: clipe.linhas.map((linha, i) => ({
          ancora: linha.ancora,
          ...vez[i],
          plano: semAcento(linha.plano),
          ...(linha.alvo ? { alvo: linha.alvo } : {}),
        })),
        eventos: clipe.linhas.flatMap((linha, i) => [
          ...linha.poses.map(([alvo, pose, pausaS, junto]) => ({
            ancora: linha.ancora,
            ...vez[i],
            alvo,
            pose,
            ...(pausaS ? { pausaS } : {}),
            ...(junto ? { junto } : {}),
          })),
          ...(linha.muda
            ? [
                {
                  ancora: linha.ancora,
                  ...vez[i],
                  alvo: linha.muda[0],
                  mecanismo: linha.muda[1],
                  detalhe: linha.imagem.replace(/\*\*/g, ''),
                },
              ]
            : []),
        ]),
        terminaEm: clipe.terminaEm,
      }
    }),
  }
}

const vozes = (clipe: ClipeDaAula) =>
  clipe.linhas.flatMap((linha) =>
    linha.poses
      .filter(([, pose]) => pose === 'falando')
      .map(([quem]) => {
        const de =
          quem === 'zappy' ? 'do Zappy' : quem === 'dede-crianca' ? 'do Dedé' : 'da Debinha'
        const dele = quem === 'debinha-crianca' ? 'dela' : 'dele'
        return `**Voz ${de}:** “${linha.ancora}” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz ${dele} entra no lugar.`
      }),
  )

export const storyboardDoCurso = (curso: CursoCenaViva): string =>
  storyboardDe(curso, clipesDoCurso(curso.slug), 'gerar-faixa-faisca-cena-viva.ts')

export function storyboardDe(
  curso: Pick<CursoCenaViva, 'slug' | 'titulo' | 'ideia' | 'bncc' | 'oQueFaz'>,
  clipes: readonly ClipeDaAula[],
  gerador: string,
): string {
  const corpo = clipes.map((clipe) => {
    const linhas = clipe.linhas.map(
      (linha, i) =>
        `| ${i + 1} | “${linha.ancora}” | ${linha.plano} | ${linha.imagem} | ${atuacao(linha)} | ${linha.parado} | ${linha.funcao} |`,
    )
    return `## Clipe ${clipe.id} · ${clipe.titulo}

Duração estimada: ${duracaoEstimada(clipe)} s (pela fala) · Elenco: ${clipe.elenco.map(nome).join(', ')} · Cenário: \`${clipe.cenario}\`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
${linhas.join('\n')}

${[...vozes(clipe), `**Termina em:** ${clipe.terminaEm}.`, `**Acervo usado:** ${clipe.objetos.map((objeto) => `\`${objeto}\``).join(', ')}.`].join('\n\n')}
`
  })
  return `# ${curso.titulo}

A ideia: ${curso.ideia} · BNCC: ${curso.bncc.join(', ')} · Na aula: ${curso.oQueFaz}.

Fala: [roteiro](../roteiros/${curso.slug}.md). Voz da Helena: [helena-videos.elevenlabs.txt](../vozes/helena-videos.elevenlabs.txt). Acervo, Estúdio em SVG e poses: [README](README.md). Gerado por \`${gerador}\`; não editar à mão.

${corpo.join('\n')}`
}

export function roteiroDoCurso(curso: CursoCenaViva): string {
  const partes = clipesDoCurso(curso.slug).map((clipe, i) => {
    const passo = i ? curso.passos[i - 1] : undefined
    const tela = clipe.linhas
      .map(
        (linha) =>
          `No "${linha.ancora}", ${linha.imagem.charAt(0).toLowerCase()}${linha.imagem.slice(1)}`,
      )
      .join(' ')
    return `## ${clipe.titulo}

${clipe.id}

${clipe.fala}

**Na tela.** ${tela}

**Recado do Zappy na página.** ${passo ? passo.ponte : curso.ponteAbertura}

**Na aula.** ${passo ? passo.objetivo : curso.jogoPronto.instrucoes}${passo ? `\n\n**O que o Estúdio confere.** ${passo.objetivos.map((objetivo) => objetivo.label).join(' ')}` : ''}
`
  })
  return `# ${curso.titulo}

${curso.aulas ? divisaoDoCurso(curso) : 'Quatro vídeos curtos, um para cada parte da aula.'} Cada um termina na vez da criança. Gerado por \`gerar-faixa-faisca-cena-viva.ts\`; não editar à mão.

${partes.join('\n')}
## Para observar

- ${curso.comoObservar}.
- Longe da tela: ${curso.foraDaTela}
`
}

/** Os arquivos de produção, a partir da pasta da faixa. */
export function arquivosDeProducao(): Record<string, string> {
  return {
    'producao-flat2d/cenas.json': formatarJson(cenasDosVideos()),
    'vozes/helena-videos.elevenlabs.txt': `${CLIPES.map((clipe) => clipe.fala).join('\n\n[long pause]\n\n')}\n`,
    ...Object.fromEntries(
      CURSOS.flatMap((curso) => [
        [`roteiros/${curso.slug}.md`, roteiroDoCurso(curso)],
        [`producao-flat2d/${curso.slug}.storyboard.md`, storyboardDoCurso(curso)],
      ]),
    ),
  }
}
