/**
 * Qual animação do avatar aparece, e quanto de cada uma (regra pura, sem three nem React). É o que
 * os jogos chamam de máquina de estados com "blend": parado, andar e correr se misturam pela
 * velocidade; pular, ficar no ar, cair, aterrissar e nadar entram e saem com transição suave.
 *
 * A regra fala em ESTADOS (o que o corpo está fazendo). Cada estado toca um pedaço de um clipe do
 * pack (`POSE_DO_ESTADO`): os clipes de movimento do jogo moram no GLB `game.file` do catálogo, e
 * as medidas deles (duração, passada) também vêm de lá, vezes a escala do herói no mundo. Nadar,
 * boiar, sentar, deitar, o cipó, a borda e os modos do jogo (planar, escalar, equilibrar, escorregar,
 * montado, patinar) usam as animações que a arte fez para este corpo; sem uma delas no catálogo, o
 * estado usa a pose de reserva (`RESERVA_DO_ESTADO`).
 *
 * Andar e correr são tocados pela MESMA fase: na mistura os pés dos dois caem juntos. A fase anda
 * pela distância percorrida dividida pela passada, então o pé não patina no chão.
 */
import { AVATAR_CATALOG, type AvatarGameClip } from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { MUNDO } from '../mundo/mundo-escolhido'
import { faseErguendoDaAgua } from '../personagem/transicao-na-agua'
import { CORPO } from './corpo'
/** Os clipes que o jogo usa (os do GLB `game.file`): os de movimento do pack e os que a arte fez. */
export const CLIPES_DO_JOGO = [
  'parado_relaxado',
  'andar_frente',
  'correr_frente',
  'agachado_frente',
  'pulo_inicio',
  'pulo_no_ar',
  'pulo_fim',
  'cair',
  'subir_escada',
  'nadar',
  'boiar',
  'sentar',
  'sentado',
  'deitar',
  'deitado',
  'pendurar_cipo',
  'pendurar_borda',
  'subir_borda',
  'entrar_na_agua',
  'sair_da_agua',
  'sentado_no_barco',
  'acenar',
  'equilibrar',
  'escorregar',
  'patinar',
  'planar',
  'escalar',
  'montado',
  // Na montaria larga (o dino do Vale), o montado de pernas abertas que a arte mediu em cima dele.
  'montado_largo',
  // Andar e correr de lado e de costas (do pack): na virada, o passo acompanha para onde o corpo vai.
  'andar_tras',
  'andar_esquerda',
  'andar_direita',
  'correr_tras',
  'correr_esquerda',
  'correr_direita',
  // A arte: andar pendurado pela quina, andar na água rasa, acender a lanterna e empurrar (de pé e,
  // para objeto baixo, agachada).
  'andar_pendurado_esquerda',
  'andar_pendurado_direita',
  'andar_na_agua',
  'acender',
  'empurrar',
  'empurrar_baixo',
  'empurrar_meio',
  // A arte: levantar do banco e da cama, subir na sela e descer dela.
  'levantar',
  'levantar_da_cama',
  'montar',
  'desmontar',
  // Os gestos do mundo (uma vez, parada): pegar do chão, plantar, regar, comemorar e as danças.
  'pegar_do_chao',
  'plantar',
  'plantar_alto',
  'regar',
  'comemorar',
  'dancar',
  'dancar_3_33s',
  'dancar_4_13s',
  'dancar_4_38s',
  'dancar_5_83s',
  'dancar_8_96s',
  // Os veículos: sentada ao volante e ajoelhada no vagonete.
  'dirigir',
  'ajoelhado_no_vagonete',
] as const
export type ClipeDoJogo = (typeof CLIPES_DO_JOGO)[number]

export const ESTADOS = [
  'Parado',
  'Andar',
  'Correr',
  'Pulo',
  'NoAr',
  'Queda',
  'Aterrissagem',
  'Nado',
  'NadoParado',
  'Corda',
  'Planar',
  'Escalar',
  'Equilibrar',
  'SubirEscada',
  'PendurarBorda',
  'SubirBorda',
  'Escorregar',
  'Sentar',
  'Montar',
  'Deitar',
  'Sentando',
  'Deitando',
  'EntrandoNaAgua',
  'SaindoDaAgua',
  'NoBarco',
  'Acenar',
  'Patinar',
  'AndarTras',
  'AndarEsquerda',
  'AndarDireita',
  'CorrerTras',
  'CorrerEsquerda',
  'CorrerDireita',
  'PenduradoEsquerda',
  'PenduradoDireita',
  'AndarNaAgua',
  'Acender',
  'Empurrar',
  'EmpurrarBaixo',
  'EmpurrarMeio',
  'Levantar',
  'LevantarDaCama',
  'Montando',
  'Desmontar',
  'PegarDoChao',
  'Plantar',
  'PlantarAlto',
  'Regar',
  'Comemorar',
  'Dancar',
  'Dancar2',
  'Dancar3',
  'Dancar4',
  'Dancar5',
  'Dancar6',
  'Segurar',
  'Dirigir',
  'NoVagonete',
] as const
export type Estado = (typeof ESTADOS)[number]

/**
 * O pedaço do clipe que um estado toca: o tempo do estado (0 a 1) vai de `de` a `ate` (frações do
 * clipe). `de === ate` é uma pose parada.
 */
export interface PoseDoEstado {
  clipe: ClipeDoJogo
  de: number
  ate: number
}

const inteiro = (clipe: ClipeDoJogo): PoseDoEstado => ({ clipe, de: 0, ate: 1 })
const parada = (clipe: ClipeDoJogo, em: number): PoseDoEstado => ({ clipe, de: em, ate: em })

/**
 * O pulo do pack começa agachando para pegar impulso (até 0,3 s de 0,6). No jogo o corpo já saiu
 * do chão quando o pulo aparece, então ele começa no empurrão.
 */
const EMPURRAO_DO_PULO = 0.5
/** O pouso do pack começa ainda no ar, com as pernas descendo; no jogo, começa no pé tocando. */
const PE_TOCANDO = 0.3
/** O agachado parado das reservas (escorregar, montar): o meio do primeiro passo. */
const AGACHADO_PARADO = 0.25
/**
 * Sair da água: a arte fez a saída inteira por um barranco (boiar, apoiar as mãos, subir e ficar de
 * pé). Nas praias do jogo quem sai já está andando: fica só o fim, o corpo se erguendo.
 */

/** Os clipes que o catálogo de agora tem (um catálogo novo pode chegar sem algum). */
const NO_CATALOGO = new Set(AVATAR_CATALOG.base.skeleton.game.clips.map((c) => c.id))

/**
 * A pose de reserva de cada estado que usa uma animação da arte, para quando o catálogo chegar sem
 * ela: o jogo segue com a pose antiga daquele modo, em vez de não abrir (os clipes do pack, de que
 * as reservas são feitas, estão no catálogo desde o começo).
 */
const RESERVA_DO_ESTADO: Partial<Record<Estado, PoseDoEstado>> = {
  Nado: inteiro('pulo_no_ar'),
  NadoParado: inteiro('pulo_no_ar'),
  Corda: inteiro('pulo_no_ar'),
  PendurarBorda: inteiro('pulo_no_ar'),
  SubirBorda: { clipe: 'pulo_fim', de: PE_TOCANDO, ate: 1 },
  EntrandoNaAgua: inteiro('pulo_no_ar'),
  SaindoDaAgua: { clipe: 'pulo_fim', de: PE_TOCANDO, ate: 1 },
  Planar: inteiro('pulo_no_ar'),
  Escalar: inteiro('subir_escada'),
  Equilibrar: inteiro('parado_relaxado'),
  Escorregar: parada('agachado_frente', AGACHADO_PARADO),
  // Sem o montado largo no catálogo, o montado de sempre (a perna entra um pouco no dino).
  Montar: inteiro('montado'),
  Patinar: inteiro('andar_frente'),
  AndarTras: inteiro('andar_frente'),
  AndarEsquerda: inteiro('andar_frente'),
  AndarDireita: inteiro('andar_frente'),
  CorrerTras: inteiro('correr_frente'),
  CorrerEsquerda: inteiro('correr_frente'),
  CorrerDireita: inteiro('correr_frente'),
  PenduradoEsquerda: inteiro('pendurar_borda'),
  PenduradoDireita: inteiro('pendurar_borda'),
  AndarNaAgua: inteiro('andar_frente'),
  Acender: inteiro('parado_relaxado'),
  Empurrar: inteiro('andar_frente'),
  EmpurrarBaixo: inteiro('empurrar'),
  EmpurrarMeio: inteiro('empurrar'),
  Levantar: inteiro('parado_relaxado'),
  LevantarDaCama: inteiro('parado_relaxado'),
  Montando: parada('agachado_frente', AGACHADO_PARADO),
  Desmontar: inteiro('parado_relaxado'),
  PegarDoChao: parada('agachado_frente', AGACHADO_PARADO),
  Plantar: parada('agachado_frente', AGACHADO_PARADO),
  PlantarAlto: inteiro('parado_relaxado'),
  Regar: inteiro('parado_relaxado'),
  Comemorar: { clipe: 'pulo_fim', de: PE_TOCANDO, ate: 1 },
  Dancar: inteiro('parado_relaxado'),
  Dancar2: inteiro('parado_relaxado'),
  Dancar3: inteiro('parado_relaxado'),
  Dancar4: inteiro('parado_relaxado'),
  Dancar5: inteiro('parado_relaxado'),
  Dancar6: inteiro('parado_relaxado'),
  Dirigir: parada('agachado_frente', AGACHADO_PARADO),
  NoVagonete: parada('agachado_frente', AGACHADO_PARADO),
}

const DA_ARTE: Record<Estado, PoseDoEstado> = {
  Parado: inteiro('parado_relaxado'),
  Andar: inteiro('andar_frente'),
  Correr: inteiro('correr_frente'),
  Pulo: { clipe: 'pulo_inicio', de: EMPURRAO_DO_PULO, ate: 1 },
  NoAr: inteiro('pulo_no_ar'),
  Queda: inteiro('cair'),
  Aterrissagem: { clipe: 'pulo_fim', de: PE_TOCANDO, ate: 1 },
  SubirEscada: inteiro('subir_escada'),
  // As animações que a arte fez para este corpo:
  Nado: inteiro('nadar'),
  NadoParado: inteiro('boiar'),
  Corda: inteiro('pendurar_cipo'),
  PendurarBorda: inteiro('pendurar_borda'),
  SubirBorda: inteiro('subir_borda'),
  // Sentar e deitar: o movimento de se acomodar uma vez, depois o laço de quem ficou.
  Sentando: inteiro('sentar'),
  Sentar: inteiro('sentado'),
  Deitando: inteiro('deitar'),
  Deitar: inteiro('deitado'),
  // Entrar na água uma vez, antes de nadar; ao sair, o fim de quem se ergue.
  EntrandoNaAgua: inteiro('entrar_na_agua'),
  SaindoDaAgua: { clipe: 'sair_da_agua', de: faseErguendoDaAgua, ate: 1 },
  // Na viagem de barco, sentada no piso dele. Parada perto de um morador que acena, acena de volta.
  NoBarco: inteiro('sentado_no_barco'),
  Acenar: inteiro('acenar'),
  // Os modos do jogo (P2): pendurada na barra do planador, subindo pela casca, andando no tronco
  // caído com os braços abertos, sentada descendo o escorregador, montada (o laço de quem já
  // subiu: o `montar` da arte começa ao lado de uma sela baixa, e a do dino é alta) e de patins.
  Planar: inteiro('planar'),
  Escalar: inteiro('escalar'),
  Equilibrar: inteiro('equilibrar'),
  Escorregar: inteiro('escorregar'),
  Montar: inteiro('montado_largo'),
  Patinar: inteiro('patinar'),
  // De lado e de costas (o pack): na virada, enquanto o corpo ainda não olha para onde vai.
  AndarTras: inteiro('andar_tras'),
  AndarEsquerda: inteiro('andar_esquerda'),
  AndarDireita: inteiro('andar_direita'),
  CorrerTras: inteiro('correr_tras'),
  CorrerEsquerda: inteiro('correr_esquerda'),
  CorrerDireita: inteiro('correr_direita'),
  // Pendurada, andando pela quina; andando na água rasa; acendendo a lanterna; empurrando.
  PenduradoEsquerda: inteiro('andar_pendurado_esquerda'),
  PenduradoDireita: inteiro('andar_pendurado_direita'),
  AndarNaAgua: inteiro('andar_na_agua'),
  Acender: inteiro('acender'),
  Empurrar: inteiro('empurrar'),
  EmpurrarBaixo: inteiro('empurrar_baixo'),
  EmpurrarMeio: inteiro('empurrar_meio'),
  // Levantar do banco e da cama (uma vez, com o desenho ainda no assento ou no colchão); subir na
  // sela antes do laço de montada e descer dela ao sair.
  Levantar: inteiro('levantar'),
  LevantarDaCama: inteiro('levantar_da_cama'),
  Montando: inteiro('montar'),
  Desmontar: inteiro('desmontar'),
  // Os gestos do mundo (`GESTOS`), parada, no lugar do "Parado".
  PegarDoChao: inteiro('pegar_do_chao'),
  Plantar: inteiro('plantar'),
  PlantarAlto: inteiro('plantar_alto'),
  Regar: inteiro('regar'),
  Comemorar: inteiro('comemorar'),
  Dancar: inteiro('dancar'),
  Dancar2: inteiro('dancar_3_33s'),
  Dancar3: inteiro('dancar_4_13s'),
  Dancar4: inteiro('dancar_4_38s'),
  Dancar5: inteiro('dancar_5_83s'),
  Dancar6: inteiro('dancar_8_96s'),
  // Segurando um objeto parada (o balde cheio): o parado de sempre, com a camada do braço afastado.
  Segurar: inteiro('parado_relaxado'),
  // Os veículos (o modo especial de cada um).
  Dirigir: inteiro('dirigir'),
  NoVagonete: inteiro('ajoelhado_no_vagonete'),
}

export const POSE_DO_ESTADO: Record<Estado, PoseDoEstado> = Object.fromEntries(
  ESTADOS.map((e) => [
    e,
    NO_CATALOGO.has(DA_ARTE[e].clipe)
      ? DA_ARTE[e]
      : (RESERVA_DO_ESTADO[e] ?? inteiro('parado_relaxado')),
  ]),
) as Record<Estado, PoseDoEstado>

/**
 * As medidas de um clipe do jogo no catálogo. Sem ele (catálogo novo sem o clipe), medidas neutras:
 * um segundo, sem passada; o estado dele já foi para a reserva (`POSE_DO_ESTADO`).
 */
function doCatalogo(id: ClipeDoJogo): AvatarGameClip {
  const clipe = AVATAR_CATALOG.base.skeleton.game.clips.find((c) => c.id === id)
  if (clipe) return clipe
  console.warn(`O catálogo do avatar não tem o clipe do jogo ${id}: o estado usa a reserva.`)
  return { id, duration: 1, loop: true, stride: 0, rise: 0, frames: 0, feet: [] }
}

/** A duração de cada clipe do jogo (s). */
export const DURACAO_DO_CLIPE = Object.fromEntries(
  CLIPES_DO_JOGO.map((id) => [id, doCatalogo(id).duration]),
) as Record<ClipeDoJogo, number>

/** Quanto tempo o estado leva para passar do `de` ao `ate` no ritmo do clipe (s). */
export function duracaoDoEstado(estado: Estado): number {
  const p = POSE_DO_ESTADO[estado]
  return (p.ate - p.de) * DURACAO_DO_CLIPE[p.clipe]
}

const escala = CORPO.medidas.scale
/** Os ciclos de chão: o corpo anda `passada` metros por ciclo (dois passos) do clipe. */
export const CICLO_DE_ANDAR = {
  passada: doCatalogo('andar_frente').stride * escala,
  duracao: DURACAO_DO_CLIPE.andar_frente,
} as const
export const CICLO_DE_CORRER = {
  passada: doCatalogo('correr_frente').stride * escala,
  duracao: DURACAO_DO_CLIPE.correr_frente,
} as const
/** Subir a escada: o corpo sobe `passada` por ciclo. */
export const CICLO_DA_ESCADA = {
  passada: doCatalogo('subir_escada').rise * escala,
  duracao: DURACAO_DO_CLIPE.subir_escada,
} as const

/**
 * O ciclo de um estado que anda pela distância, pelo clipe que ele toca de verdade (o da arte ou o
 * da reserva): quanto o corpo anda (`passada`) ou sobe (`subida`) por ciclo.
 */
function cicloDoEstado(estado: Estado, medida: 'stride' | 'rise') {
  const clipe = POSE_DO_ESTADO[estado].clipe
  return { passada: doCatalogo(clipe)[medida] * escala, duracao: DURACAO_DO_CLIPE[clipe] } as const
}
/** Escalar a casca: as mãos e os pés sobem `passada` por ciclo. */
export const CICLO_DE_ESCALAR = cicloDoEstado('Escalar', 'rise')
/** No tronco caído, um pé na frente do outro: `passada` por ciclo. */
export const CICLO_DE_EQUILIBRAR = cicloDoEstado('Equilibrar', 'stride')
/** De patins: o corpo desliza `passada` por ciclo de impulsos. */
export const CICLO_DE_PATINAR = cicloDoEstado('Patinar', 'stride')
/** Pendurada, andando pela quina: um passo das mãos leva o corpo `passada` de lado. */
export const CICLO_PENDURADO = cicloDoEstado('PenduradoDireita', 'stride')
/** Na água rasa: `passada` por ciclo, passos mais pesados. */
export const CICLO_NA_AGUA_RASA = cicloDoEstado('AndarNaAgua', 'stride')
/** Empurrando: `passada` por ciclo, curvada contra o que empurra. */
export const CICLO_DE_EMPURRAR = cicloDoEstado('Empurrar', 'stride')
/** Empurrando objeto baixo, agachada: `passada` por ciclo. */
export const CICLO_DE_EMPURRAR_BAIXO = cicloDoEstado('EmpurrarBaixo', 'stride')
/** Empurrando objeto de meia altura (o caixote): `passada` por ciclo. */
export const CICLO_DE_EMPURRAR_MEIO = cicloDoEstado('EmpurrarMeio', 'stride')
/**
 * A água rasa: a profundidade nos pés (m, na escala do mundo) a partir da qual ela anda como na
 * água. A arte fez o clipe para `parte_rasa_m` (0,3 m nativos); da metade disso para cima, os
 * passos já são os da água.
 */
export const AGUA_RASA_A_PARTIR_DE =
  ((doCatalogo('andar_na_agua').place?.parte_rasa_m as number | undefined) ?? 0.3) * escala * 0.5
/** Nadar: as braçadas de um ciclo levam o corpo `passada` metros. */
export const CICLO_DE_NADO = {
  passada: doCatalogo('nadar').stride * escala,
  duracao: DURACAO_DO_CLIPE.nadar,
} as const

/**
 * As velocidades em que o corpo anda e corre são do MUNDO (`CORPO.andar`, `CORPO.correr`): é nelas
 * que o andar e o correr ficam inteiros. Andando a pé num mundo de escala nativa, coincidem com a
 * passada do clipe vezes a cadência dele.
 */
export const VELOCIDADE_DO_ANDAR = CORPO.andar
export const VELOCIDADE_DO_CORRER = CORPO.correr

/** As mesmas transições em mundos com escalas e velocidades diferentes. */
export interface MedidasDaLocomocao {
  escala: number
  andar: number
  correr: number
  passo?: { amplitude: number; cadencia: number }
}
export const LOCOMOCAO_DO_MUNDO: MedidasDaLocomocao = {
  escala,
  andar: VELOCIDADE_DO_ANDAR,
  correr: VELOCIDADE_DO_CORRER,
  passo: MUNDO.passo,
}
