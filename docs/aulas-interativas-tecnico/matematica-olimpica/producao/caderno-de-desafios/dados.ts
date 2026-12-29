/**
 * Os jogos de Matemática do Construtor ao Realizador, lidos dos mesmos arquivos da biblioteca:
 * `mapa-<nivel>.json` diz os casos de cada rodada, e `importacao/` tem pergunta, opções e solução.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Caso, JOGOS_DO_ANO } from './jogos-do-ano'
import noPapel from './no-papel.json'

export const RAIZ = resolve(import.meta.dir, '../../../../..')
export const CACHE = resolve(RAIZ, '.cache/caderno-de-desafios')
export const FAIXAS = {
  construtor: { nome: 'Construtor', idade: '9 e 10 anos' },
  inventor: { nome: 'Inventor', idade: '11 e 12 anos' },
  arquiteto: { nome: 'Arquiteto', idade: '13 e 14 anos' },
  visionario: { nome: 'Visionário', idade: '15 a 17 anos' },
  realizador: { nome: 'Realizador', idade: '18 anos ou mais' },
} as const
export type Faixa = keyof typeof FAIXAS
export const NIVEIS = ['basico', 'intermediario', 'avancado'] as const
export type Nivel = (typeof NIVEIS)[number]
export const NOME_DO_NIVEL: Record<Nivel, string> = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

export interface Questao {
  /** A posição do caso na rodada (0 é o que abre). */
  posicao: number
  tipo: 'numero' | 'escolha' | 'ordem' | 'aberta' | 'tela'
  pergunta: string
  opcoes: string[]
  dica: string
  /** Vazia quando a rodada só existe na tela. */
  resposta: string
  explicacao: string
}
export interface Rodada {
  principal: Questao
  outra: Questao | null
  foto: string | null
  /** O desenho feito para o papel, em SVG: `imprimir.py` faz a `foto` a partir dele. */
  figura?: string
}
export interface Jogo {
  nivel: Nivel
  numero: number
  titulo: string
  rodadas: Rodada[]
}

type Troca = Pick<Questao, 'pergunta' | 'resposta' | 'explicacao'>

const LETRAS = 'ABCDEFGH'
/** Um caso sem desenho no papel não pode falar de um desenho. */
const PRECISA_VER =
  /\b(n?d?est[ae]s? (figura|desenho|gráfico|tabela|planta|mapa|barra|reta|peça|torre)|o desenho mostra|no desenho|neste (molde|cubo|prisma|mapa|triângulo)|est[ea]s? (molde|cubo|prisma|triângulo|varetas)|agora são outr|o gráfico mostra|a tabela mostra|deste quadrado|olhe |cada número diz|na tela|toque (em|n[ao]s?)|arraste|dourad[ao])/i

const SO_NA_TELA = /\b(toque (em|n[ao]s?)|arraste)\b/i

const limpa = (texto: string) => texto.replace(/[ \t]+/g, ' ').trim()

/** Resposta quebrada vai como a fração da explicação: "5/6", e "3/4 ou 0,75" quando o decimal é exato. */
function fracaoDe(
  valor: number,
  { pergunta, explicacao }: Pick<Questao, 'pergunta' | 'explicacao'>,
) {
  if (Number.isInteger(valor) || /casas? (decima|depois)|porcent|%|R\$/i.test(pergunta)) return null
  const fracoes = [...explicacao.matchAll(/([−-]?)(\d+)\/(\d+)(?![\d²³])/g)]
    .map(([texto, sinal, a, b]) => ({
      texto,
      quanto: ((sinal ? -1 : 1) * Number(a)) / Number(b),
      b: Number(b),
    }))
    .filter((f) => Math.abs(f.quanto - valor) < 0.0006)
    .sort((f, g) => f.b - g.b)
  if (!fracoes[0]) return null
  const decimal = Number(fracoes[0].quanto.toFixed(3))
  const exato = decimal === fracoes[0].quanto
  return exato ? `${fracoes[0].texto} ou ${decimal.toLocaleString('pt-BR')}` : fracoes[0].texto
}

// biome-ignore lint/suspicious/noExplicitAny: o manifesto é um JSON de vários formatos.
function questao(i: any, posicao: number): Questao {
  const base = {
    posicao,
    pergunta: limpa(i.prompt),
    dica: limpa(i.hints?.[0] ?? ''),
    explicacao: limpa(i.solution?.explanation ?? ''),
  }
  if (i.kind === 'numeric') {
    const medida = i.config.unit ?? i.solution.unit
    const unidade: string = medida?.symbol ?? medida ?? ''
    const valor = i.solution.display ?? i.solution.value
    const numero =
      typeof valor === 'number'
        ? (fracaoDe(valor, base) ?? valor.toLocaleString('pt-BR').replace('-', '−'))
        : String(valor)
    return {
      ...base,
      tipo: 'numero',
      opcoes: [],
      resposta: /^[%°]$/.test(unidade) ? numero + unidade : `${numero} ${unidade}`.trim(),
    }
  }
  if (i.kind === 'choice') {
    const n = i.config.choices.findIndex((c: { id: string }) => c.id === i.solution.answerId)
    if (n < 0) throw Error(`sem alternativa certa: ${base.pergunta}`)
    return {
      ...base,
      tipo: 'escolha',
      opcoes: i.config.choices.map((c: { label: string }) => limpa(c.label)),
      resposta: `${LETRAS[n]}) ${limpa(i.config.choices[n].label)}`,
    }
  }
  if (i.kind === 'ordering') {
    const passos: { id: string; label: string }[] = i.config.steps
    const s = i.solution
    const ordem: string[] = s.order ? [...s.order] : []
    if (!ordem.length) {
      // Vale qualquer ordem que respeite o que vem antes: a primeira possível serve de exemplo.
      const falta = passos.map((p) => p.id)
      while (falta.length) {
        const n = falta.findIndex(
          (id) => !s.constraints.some(([a, b]: [string, string]) => b === id && falta.includes(a)),
        )
        if (n < 0) throw Error(`ordem impossível: ${base.pergunta}`)
        ordem.push(...falta.splice(n, 1))
      }
    }
    return {
      ...base,
      tipo: 'ordem',
      opcoes: passos.map((p) => limpa(p.label)),
      resposta: ordem.map((id) => LETRAS[passos.findIndex((p) => p.id === id)]).join(', '),
    }
  }
  if (i.kind === 'justification') {
    const resposta = limpa(i.solution.sampleResponse ?? i.solution.explanation)
    return {
      ...base,
      tipo: 'aberta',
      opcoes: [],
      resposta,
      explicacao: base.explicacao === resposta ? '' : base.explicacao,
    }
  }
  return { ...base, tipo: 'tela', opcoes: [], resposta: '' }
}

const doPapel = (
  [pergunta, resposta, explicacao, opcoes = []]: Caso,
  posicao: number,
): Questao => ({
  posicao,
  tipo: opcoes.length ? 'escolha' : 'aberta',
  pergunta,
  opcoes,
  dica: '',
  resposta: opcoes.length ? `${resposta}) ${opcoes[LETRAS.indexOf(resposta)]}` : resposta,
  explicacao,
})
/** Os jogos 26 a 39 do Construtor: escritos para o papel, com o nome que está na biblioteca. */
const jogosDoAno = (nivel: Nivel, titulo: (numero: number) => string): Jogo[] =>
  Object.entries(JOGOS_DO_ANO[nivel]).map(([n, rodadas]) => ({
    nivel,
    numero: Number(n),
    titulo: titulo(Number(n)),
    rodadas: rodadas.map(({ caso, outro, fig }, r) => ({
      principal: doPapel(caso, 0),
      outra: doPapel(outro, 1),
      foto: fig ? resolve(CACHE, 'construtor', `${nivel}-${n}-${r + 1}.png`) : null,
      figura: fig,
    })),
  }))
const EM_INGLES: Record<Nivel, string> = {
  basico: 'basic',
  intermediario: 'intermediate',
  avancado: 'advanced',
}

export function jogosDa(faixa: Faixa): Jogo[] {
  const pasta = resolve(RAIZ, `docs/aulas-interativas/${faixa}/bibliotecas/matematica-olimpica`)
  const ler = (arquivo: string) => JSON.parse(readFileSync(resolve(pasta, arquivo), 'utf8'))
  const manifestos = readdirSync(resolve(pasta, 'importacao'))
  return NIVEIS.flatMap((nivel) => {
    // biome-ignore lint/suspicious/noExplicitAny: idem.
    const atividades = new Map<string, any>()
    for (const nome of manifestos.filter((m) => m.startsWith(`matematica-${faixa}-${nivel}-`)))
      for (const a of ler(`importacao/${nome}`).activities) atividades.set(a.key, a)
    const doMapa: Jogo[] = ler(`mapa-${nivel}.json`).jogos.map(
      (j: {
        numero: number
        titulo: string
        rodadas: { chave: string; etapa: number }[][]
      }): Jogo => ({
        nivel,
        numero: j.numero,
        titulo: j.titulo,
        rodadas: j.rodadas.map((casos, r): Rodada => {
          const todas = casos.map((c, n) => {
            const passo = atividades.get(c.chave)?.content.variants[0].steps[c.etapa - 1]
            if (!passo) throw Error(`caso sem atividade: ${faixa} ${nivel} ${c.chave}`)
            return questao(passo.workspace.interaction, n)
          })
          const ref = `${faixa} ${nivel} ${j.numero}.${r + 1}`
          const troca = (noPapel.trocas as Record<string, Troca | undefined>)[ref]
          // O brinquedo de montar livre só existe na tela: no papel entra o próximo caso da rodada
          // ou, quando não há outro, a mesma ideia com números fixos (`no-papel.json`).
          const principal: Questao = troca
            ? { ...troca, posicao: 0, tipo: 'aberta', opcoes: [], dica: '' }
            : (todas.find((q) => q.tipo !== 'tela' && !SO_NA_TELA.test(q.pergunta)) ??
              (todas[0] as Questao))
          if (principal.tipo === 'tela')
            throw Error(`rodada só da tela, sem versão no papel: ${ref}`)
          const foto = resolve(CACHE, faixa, `${nivel}-${j.numero}-${r + 1}.png`)
          return {
            principal,
            outra: noPapel.semOutroCaso.includes(ref)
              ? null
              : (todas.find(
                  (q) =>
                    q.posicao > principal.posicao &&
                    q.tipo !== 'tela' &&
                    q.pergunta !== principal.pergunta &&
                    !PRECISA_VER.test(q.pergunta),
                ) ?? null),
            foto: !noPapel.semDesenho.includes(ref) && existsSync(foto) ? foto : null,
          }
        }),
      }),
    )
    if (faixa !== 'construtor') return doMapa
    const nome = (n: number): string => {
      const jogo = atividades.get(`mo.construtor.jogo.${EM_INGLES[nivel]}.${n}`)
      if (!jogo) throw Error(`jogo sem atividade: ${nivel} ${n}`)
      return jogo.content.title
    }
    return [...doMapa, ...jogosDoAno(nivel, nome)]
  })
}

/** Rodada que ficou sem desenho e cuja pergunta fala de um: precisa de foto ou de outro caso. */
export const faltaDesenho = (r: Rodada) =>
  !r.foto &&
  r.principal.tipo !== 'escolha' &&
  PRECISA_VER.test(r.principal.pergunta.replace(/Depois, monte na tela\.$/, ''))
