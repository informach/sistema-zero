import type { AgeBand } from '@sistemazero/core/age-bands'
import { FAMILY_PACKAGE_BOARD, familyPackagePrice } from '@sistemazero/core/family-commerce'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import type { ProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import type { ChildTab } from '@/app/(app)/minha-familia/parent-routes'
import { abasPermitidas, type CriancaPermissoes } from '@/lib/crianca-data'
import type { Read } from '@/lib/home-data'
import { juntarNomes } from '@/lib/home-summary'
import type { PendingDecision } from '@/lib/pending-decisions'
import { childAccessSummary } from '@/lib/study-access-view'
import { textoDasVagas, type VagasDoPacote } from './vagas-do-pacote'

/**
 * A visão geral de Minha família (Mesa da família, lote 3, 16/12/2026, pranchas Familia e
 * FamiliaCelular): os tipos que o servidor lê (`server/minha-familia.ts`) e as regras puras da tela.
 * Só tipos e funções sem efeito: o Client Component importa daqui sem levar `server/*`.
 *
 * Cada leitura é um `Read<T>`: a que falhou nunca vira zero nem "tudo em dia". `null` no lugar de
 * um `Read` quer dizer que a leitura não se aplica (a permissão de quem vê não alcança).
 */

/** Uma criança da família, com o que quem vê pode ler dela. */
export interface VisaoCrianca {
  id: string
  name: string
  photoUrl: string | null
  /** A faixa (a cor da criança); `null` sem faixa conhecida. */
  band: AgeBand | null
  /** `perfil`: o perfil de antes (o dono tem tudo); `guarda`: a guarda nova, com as permissões. */
  formato: 'perfil' | 'guarda'
  permissoes: CriancaPermissoes
  /** O perfil ainda está entrando (a admissão não terminou). */
  pendente: boolean
  /** O perfil de antes sem o nome do certificado e o apelido confirmados. */
  identidadePendente: boolean
  /** O resumo da semana; `null` sem a permissão de acompanhar. */
  stats: Read<ParentDashboard> | null
  /** Os aparelhos autorizados; `null` sem a permissão de organizar. */
  aparelhos: Read<StudyGrantView[]> | null
  /** O limite diário em minutos (`null` = sem limite); o `Read` é `null` sem a permissão de decidir. */
  limite: Read<number | null> | null
  /** A matrícula ativa numa escola; `null` sem escola ou sem a leitura. */
  escola: SchoolFamilyEnrollmentView | null
}

/** Um adulto que cuida de alguma criança da casa, com o que pode fazer com cada uma. */
export interface AdultoDaCasa {
  userId: string
  label: string
  voce: boolean
  /** Quando aceitou o convite (o primeiro aceite entre as crianças); `null` sem o dado. */
  aceitouEm: string | null
  criancas: readonly {
    profileId: string
    name: string
    role: 'principal' | 'companion'
    state: 'pending' | 'active' | 'revoked'
    current: boolean
    permissions: readonly ProfileGuardianPermission[]
  }[]
}

/**
 * De onde vem a vaga de mais uma criança. `plano`: o limite de perfis do plano de antes (o
 * `maxProfiles` do members). `cadastro`: a família da guarda nova escolhe a vaga no próprio
 * cadastro (compra, bolsa, escola).
 */
export type VagaDaFamilia =
  | VagasDoPacote
  | { kind: 'plano'; allowance: ProfileAllowance; usados: number }
  | { kind: 'cadastro' }

export interface VisaoGeral {
  criancas: readonly VisaoCrianca[]
  /** As decisões que esperam pela pessoa (as mesmas do Início e do número do menu). */
  decisoes: Read<readonly PendingDecision[]>
  vaga: VagaDaFamilia
  /** Os adultos das crianças em que a pessoa é a responsável principal; `null` se em nenhuma. */
  adultos: Read<readonly AdultoDaCasa[]> | null
  /** O tempo livre do Arquipélago vale para a família toda (só o plano de antes, como antes). */
  arquipelago: boolean
  /**
   * O Multiplayer aberto para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`): mostra "Convidados
   * para jogar". Ausente = desligado.
   */
  multiplayer?: boolean
  /** A aula do link que trouxe o responsável (`?aluno=`): segue até a página da criança. */
  aluno?: string
}

/** O tom da etiqueta (`sz-tag-*`). */
export type TomDaEtiqueta = 'ok' | 'atencao' | 'erro' | 'azul' | 'marinho' | 'estrela'
export interface Etiqueta {
  texto: string
  tom: TomDaEtiqueta
}

/** "45 min", "1 h", "1 h 30". */
export function minutosCurtos(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (!horas) return `${resto} min`
  return resto ? `${horas} h ${resto}` : `${horas} h`
}

/** "18 de dez.", no fuso de São Paulo. */
const diaCurto = (value: string) =>
  new Date(value).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'America/Sao_Paulo',
  })

const decisoesDa = (decisoes: Read<readonly PendingDecision[]>, profileId: string) =>
  decisoes.state === 'ok' ? decisoes.value.filter((item) => item.profileId === profileId) : []

/**
 * As etiquetas de estado do cartão da criança (prancha Familia): o aparelho, o limite, o pedido do
 * Mural, a autorização que mudou, a escola e a entrada em preparação. A leitura que falhou não vira
 * etiqueta: o cartão não afirma o que não sabe.
 */
export function etiquetasDaCrianca(
  crianca: Pick<VisaoCrianca, 'id' | 'pendente' | 'aparelhos' | 'limite' | 'escola'>,
  decisoes: Read<readonly PendingDecision[]>,
  now = Date.now(),
): Etiqueta[] {
  const etiquetas: Etiqueta[] = []
  if (crianca.pendente) etiquetas.push({ texto: 'Entrada em preparação', tom: 'azul' })
  if (crianca.aparelhos?.state === 'ok') {
    const resumo = childAccessSummary(crianca.aparelhos.value, now)
    if (resumo.kind === 'none') etiquetas.push({ texto: 'Sem aparelho autorizado', tom: 'atencao' })
    else if (resumo.kind === 'expiring')
      etiquetas.push({
        texto: `Autorização do aparelho termina em ${diaCurto(resumo.expiresAt)}`,
        tom: 'atencao',
      })
    else if (resumo.kind === 'expired')
      etiquetas.push({ texto: 'Autorização do aparelho vencida', tom: 'erro' })
    else if (resumo.kind === 'ready')
      etiquetas.push({
        texto: resumo.live === 1 ? '1 aparelho autorizado' : `${resumo.live} aparelhos autorizados`,
        tom: 'ok',
      })
  }
  if (crianca.limite?.state === 'ok')
    etiquetas.push({
      texto:
        crianca.limite.value === null
          ? 'Sem limite diário'
          : `Limite de ${minutosCurtos(crianca.limite.value)} por dia`,
      tom: 'marinho',
    })
  const minhas = decisoesDa(decisoes, crianca.id)
  if (minhas.some((item) => item.kind === 'mural'))
    etiquetas.push({ texto: 'Pedido no Mural', tom: 'estrela' })
  if (minhas.some((item) => item.kind === 'autorizacao'))
    etiquetas.push({ texto: 'Autorização para rever', tom: 'atencao' })
  if (crianca.escola) etiquetas.push({ texto: 'Também na escola', tom: 'ok' })
  return etiquetas
}

/** Um ladrilho do cartão: abre uma aba da página da criança e diz o que há nela. */
export interface Ladrilho {
  aba: ChildTab
  titulo: string
  apoio: string
}

const TITULOS: Readonly<Record<ChildTab, string>> = {
  semana: 'Semana',
  criacoes: 'Criações',
  limites: 'Limites e aparelhos',
  autorizacoes: 'Permissões',
  perfil: 'Perfil',
}

/**
 * Os ladrilhos das abas que quem vê alcança (a mesma régua da página da criança,
 * `abasPermitidas`). Autorizações diz quantas mudaram; sem a leitura das decisões, não diz "em dia".
 */
export function ladrilhosDaCrianca(
  crianca: Pick<VisaoCrianca, 'id' | 'permissoes' | 'escola'>,
  decisoes: Read<readonly PendingDecision[]>,
): Ladrilho[] {
  const mudaram = decisoesDa(decisoes, crianca.id).filter(
    (item) => item.kind === 'autorizacao',
  ).length
  const apoio: Record<ChildTab, string> = {
    semana: 'Atividades e descobertas',
    criacoes: 'Desenhos, jogos, ideias, modelos e músicas',
    limites: 'Gerencie os aparelhos',
    autorizacoes:
      decisoes.state !== 'ok' || !mudaram
        ? crianca.permissoes.organiza
          ? 'Tempo, aparelhos e autorizações'
          : 'Tempo e autorizações'
        : mudaram === 1
          ? '1 autorização para rever'
          : `${mudaram} autorizações para rever`,
    perfil: 'Nome, apelido, faixa',
  }
  const abas = abasPermitidas(crianca.permissoes, Boolean(crianca.escola))
  return abas
    .filter((aba) => aba !== 'limites' || !abas.includes('autorizacoes'))
    .map((aba) => ({
      aba,
      titulo: TITULOS[aba],
      apoio: apoio[aba],
    }))
}

/** "Theo, Sofia e os adultos da casa"; sem criança, "Minha família". */
export function tituloDaFamilia(criancas: readonly Pick<VisaoCrianca, 'name'>[]): string {
  if (!criancas.length) return 'Minha família'
  return `${criancas.map((crianca) => crianca.name).join(', ')} e os adultos da casa`
}

/** A linha "Adicionar uma criança": o que o plano permite, com o preço real da criança extra. */
export interface LinhaDaVaga {
  texto: string
  /** Falha de leitura: a linha pede para tentar de novo. */
  falhou: boolean
  /** Há vaga confirmada agora (a ação é cadastrar). */
  temVaga: boolean
}

export const PRECO_DA_CRIANCA_EXTRA = `Uma criança a mais custa ${familyPackagePrice(
  FAMILY_PACKAGE_BOARD.extraChildren.monthlyCents,
)} por mês ou ${familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.annualCents)} por 12 meses.`

export function linhaDaVaga(vaga: VagaDaFamilia): LinhaDaVaga {
  if (vaga.kind === 'pacote')
    return { texto: textoDasVagas(vaga), temVaga: vaga.usadas < vaga.limite, falhou: false }
  if (vaga.kind === 'cadastro')
    return {
      texto: 'Confira no cadastro quais vagas estão disponíveis para a sua família.',
      falhou: false,
      temVaga: false,
    }
  const { allowance, usados } = vaga
  if (allowance.kind === 'unavailable')
    return {
      texto: 'Não deu para ler a vaga do seu plano agora.',
      falhou: true,
      temVaga: false,
    }
  if (allowance.kind === 'unlimited')
    return { texto: 'Seu acesso tem perfis ilimitados.', falhou: false, temVaga: true }
  if (allowance.kind === 'none')
    return {
      texto: 'Seu acesso atual não inclui uma vaga no Kids.',
      falhou: false,
      temVaga: false,
    }
  const max = allowance.maxProfiles
  const plano = `Seu plano tem ${max} ${max === 1 ? 'perfil' : 'perfis'}. Você usa ${usados}.`
  const vagas = max - usados
  if (vagas <= 0)
    return { texto: `${plano} ${PRECO_DA_CRIANCA_EXTRA}`, falhou: false, temVaga: false }
  const disponiveis =
    vagas === 1 ? 'Ainda cabe mais uma criança.' : `Ainda cabem mais ${vagas} crianças.`
  return { texto: `${plano} ${disponiveis}`, falhou: false, temVaga: true }
}

const O_QUE_FAZ: Readonly<Record<ProfileGuardianPermission, string>> = {
  read_progress: 'ver a semana',
  communicate: 'conversar sobre as atividades',
  organize_activities: 'organizar atividades e aparelhos',
  manage_consents: 'decidir autorizações',
}

/**
 * A frase de cada adulto no resumo ("Acompanha Theo e Sofia. Pode ver a semana e organizar
 * atividades e aparelhos. Não decide autorizações."). Quem tem permissões diferentes em cada
 * criança ganha a frase geral; o quadro fica em Adultos da casa.
 */
export function fraseDoAdulto(adulto: AdultoDaCasa): string {
  const ativas = adulto.criancas.filter((item) => item.state !== 'revoked')
  if (!ativas.length) return 'O acesso foi encerrado.'
  const nomes = juntarNomes(ativas.map((item) => item.name))
  if (ativas.every((item) => item.role === 'principal'))
    return `Responsável principal de ${nomes}. Gerencia o perfil e as permissões.`
  if (ativas.some((item) => item.state === 'pending'))
    return `Convite pendente para acompanhar ${nomes}.`
  const iguais = ativas.every(
    (item) =>
      item.permissions.length === ativas[0]?.permissions.length &&
      item.permissions.every((permission) => ativas[0]?.permissions.includes(permission)),
  )
  if (!iguais) return `Acompanha ${nomes}, com permissões diferentes para cada criança.`
  const permissoes = ativas[0]?.permissions ?? []
  const pode = juntarNomes(
    (Object.keys(O_QUE_FAZ) as ProfileGuardianPermission[])
      .filter((permission) => permissoes.includes(permission))
      .map((permission) => O_QUE_FAZ[permission]),
  )
  const naoDecide = permissoes.includes('manage_consents') ? '' : ' Não decide autorizações.'
  return `Acompanha ${nomes}. Pode ${pode}.${naoDecide}`
}

/** O adulto é a responsável principal de alguma criança da casa. */
export const ehPrincipal = (adulto: AdultoDaCasa) =>
  adulto.criancas.some((item) => item.role === 'principal' && item.state !== 'revoked')

/** A frase do pé dos adultos: o pacote tem lugar para dois. */
export function cabeOutroAdulto(adultos: readonly AdultoDaCasa[]): boolean {
  const ativos = adultos.filter((adulto) =>
    adulto.criancas.some((item) => item.state !== 'revoked'),
  ).length
  return ativos < FAMILY_PACKAGE_BOARD.adults
}

export function lugaresDosAdultos(adultos: readonly AdultoDaCasa[]): string {
  return !cabeOutroAdulto(adultos)
    ? 'O plano tem lugar para dois adultos. Os dois estão ocupados.'
    : 'O plano tem lugar para dois adultos. Ainda dá para convidar mais um.'
}

/**
 * Quem sugeriu a atividade (Fazer junto): "Sugerida por você", "Sugerida por Rafael" só quando o
 * nome vem do Members, e "Sugerida por outro adulto" sem ele.
 */
export function autoriaDaSugestao(sugestao: {
  mine: boolean
  suggestedByName?: string | null
}): string {
  if (sugestao.mine) return 'Sugerida por você'
  return sugestao.suggestedByName
    ? `Sugerida por ${sugestao.suggestedByName}`
    : 'Sugerida por outro adulto'
}
