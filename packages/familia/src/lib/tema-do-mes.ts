import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HubRead } from '@/lib/home-data'

/**
 * O Tema do mês (Mesa da família, lote 5, prancha TemaDoMes): os tipos e as regras puras. A
 * leitura mora em `server/criar.ts` (`readTemaDoMes`); a tela em
 * `components/familia/comunidade/tema-do-mes/`.
 */

/** Quantos jogos a prateleira do tema mostra. */
export const TEMA_NA_PRATELEIRA = 3

/** Um jogo da prateleira do tema. */
export interface JogoDoTema {
  id: string
  titulo: string
  capa: string | null
  /** O nome público do autor (só quando o perfil é público agora); `null` = sem nome. */
  autor: string | null
  /** As jogadas do link público; `null` com o Hub que não manda. */
  jogadas: number | null
  /** `/jogar/<id>`; `null` sem jogo publicado. */
  href: string | null
}

/** A prateleira: os jogos mais novos do tema e o total (`challengeTotal`; `null` sem o dado). */
export type PrateleiraDoTema = HubRead<{ jogos: JogoDoTema[]; total: number | null }>

export interface TemaDados {
  /** `m:AAAA-MM`. */
  chave: string
  titulo: string
  descricao: string
  /** Já publicou um jogo no tema deste mês. */
  participou: boolean
  /** A conta não tem o Tema do mês (o curso avulso não inclui a Comunidade). */
  fechado: boolean
  prateleira: PrateleiraDoTema
  /** A trilha Criação de Jogos em Aprender; `null` sem ela. */
  trilha: { href: string } | null
}

export type TemaDoMesRead = { kind: 'ok'; dados: TemaDados } | { kind: 'falhou' }

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** "dezembro" para `m:2026-12`; `null` para uma chave fora do formato. */
export function mesDoTema(chave: string): string | null {
  const match = /^m:(\d{4})-(\d{2})$/.exec(chave)
  return match ? (MESES[Number(match[2]) - 1] ?? null) : null
}

/** O sobretítulo: "Tema do mês · dezembro" (sem o mês, só "Tema do mês"). */
export function sobretituloDoTema(chave: string): string {
  const mes = mesDoTema(chave)
  return mes ? `Tema do mês · ${mes}` : 'Tema do mês'
}

/**
 * Os três passos reais. O passo 2 é o do Compartilhar do Estúdio: a opção aparece só durante o mês
 * do tema, e atualizar um jogo já publicado mantém o mês da primeira publicação (por isso não vale
 * "para os jogos que você já tem").
 */
export const PASSOS_DO_TEMA: readonly { titulo: string; texto: string }[] = [
  {
    titulo: 'Crie o seu jogo no Estúdio',
    texto: 'Pode ser um jogo novo ou um que você ainda não publicou.',
  },
  {
    titulo: 'Na hora de publicar, marque “Participar do Tema do mês”',
    texto:
      'A opção aparece no Compartilhar do Estúdio durante o mês do tema. Atualizar um jogo já publicado não muda o mês dele.',
  },
  {
    titulo: 'Seu jogo entra na prateleira do tema',
    texto: 'Os outros adultos jogam e comentam.',
  },
]

/** "9 jogos até agora", "1 jogo até agora" e, sem nenhum, "Nenhum jogo ainda". */
export function jogosAteAgora(total: number): string {
  if (total <= 0) return 'Nenhum jogo ainda'
  return `${total} ${total === 1 ? 'jogo' : 'jogos'} até agora`
}

/** "Rafa Inventa · 22 jogadas"; o que não veio sai da linha (sem autor nem jogadas, nada). */
export function linhaDoJogoDoTema(jogo: Pick<JogoDoTema, 'autor' | 'jogadas'>): string | null {
  const partes = [
    jogo.autor,
    jogo.jogadas === null ? null : `${jogo.jogadas} ${jogo.jogadas === 1 ? 'jogada' : 'jogadas'}`,
  ].filter((parte): parte is string => Boolean(parte))
  return partes.length ? partes.join(' · ') : null
}

/** "Ver todos": o Mural com o filtro do tema do mês. */
export const MURAL_DO_TEMA_HREF = `${FAMILIA_ROUTES.mural}?${new URLSearchParams({ desafio: '1' })}`
