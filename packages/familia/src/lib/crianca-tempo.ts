import { PARENT_DAILY_LIMIT } from '@sistemazero/core/parent-controls'
import { type ChildUsageView, formatUsageDuration } from '@sistemazero/core/usage-time'

/**
 * O tempo da criança na página dela (Mesa da família, lote 3; pranchas CriancaLimites e
 * CriancaSemana), puro: os botões do limite por dia, o rótulo de cada duração, as barras dos 7 dias
 * e o que sobra de hoje. Tudo sai do que o Members já registra (`usage.days`, `todaySeconds`, o
 * limite das chaves); dia sem registro é dia sem uso, e leitura que falhou não chega aqui.
 */

/** Os botões da prancha. `null` é "Sem limite"; o "Outro" abre o seletor de 15 em 15 minutos. */
export const LIMITE_BOTOES: readonly (number | null)[] = [null, 30, 60, 90, 120]

/** As escolhas do "Outro": toda a régua do core (de 15 em 15 minutos, até 12 horas). */
export const LIMITE_OUTROS: readonly number[] = Array.from(
  { length: (PARENT_DAILY_LIMIT.max - PARENT_DAILY_LIMIT.min) / PARENT_DAILY_LIMIT.step + 1 },
  (_, index) => PARENT_DAILY_LIMIT.min + index * PARENT_DAILY_LIMIT.step,
)

/** "30 min", "1 h", "1 h 30", "2 h 15" (o jeito da prancha); `null` é "Sem limite". */
export function limiteRotulo(minutos: number | null): string {
  if (minutos === null) return 'Sem limite'
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto} min`
  return resto === 0 ? `${horas} h` : `${horas} h ${resto}`
}

/** Qual botão fica aceso: o do valor, ou "outro" quando o limite não é um dos botões. */
export function botaoDoLimite(minutos: number | null): number | null | 'outro' {
  return LIMITE_BOTOES.includes(minutos) ? minutos : 'outro'
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const

function diaAntes(dia: string, quantos: number): string {
  const [ano, mes, data] = dia.split('-').map(Number) as [number, number, number]
  const at = new Date(Date.UTC(ano, mes - 1, data - quantos))
  return at.toISOString().slice(0, 10)
}

export interface BarraDoDia {
  /** `YYYY-MM-DD`, no dia de São Paulo. */
  dia: string
  /** "qua", "qui"... e "hoje" no último. */
  rotulo: string
  segundos: number
  /** A altura da barra, de 0 a 1, contra o dia mais usado (o dia sem uso fica com um toco). */
  altura: number
  hoje: boolean
}

/** O toco do dia sem uso (a prancha desenha 6%): a barra existe, mas mostra que foi nada. */
export const TOCO = 0.06

/**
 * As barras dos últimos 7 dias, terminando em `hoje` (o dia de São Paulo). O dia que não veio na
 * lista conta como sem uso (o Members manda só os dias com registro, do mais antigo para hoje).
 */
export function barrasDaSemana(dias: ChildUsageView['days'], hoje: string): BarraDoDia[] {
  const porDia = new Map(dias.map((item) => [item.day, item.seconds]))
  const chaves = Array.from({ length: 7 }, (_, index) => diaAntes(hoje, 6 - index))
  const maior = Math.max(0, ...chaves.map((dia) => porDia.get(dia) ?? 0))
  return chaves.map((dia, index) => {
    const segundos = porDia.get(dia) ?? 0
    const semana = new Date(`${dia}T12:00:00Z`).getUTCDay()
    return {
      dia,
      rotulo: index === 6 ? 'hoje' : (DIAS[semana] ?? ''),
      segundos,
      altura: maior > 0 && segundos > 0 ? Math.max(TOCO, segundos / maior) : TOCO,
      hoje: index === 6,
    }
  })
}

/** "Hoje 54 min de 1 h 30" (com limite) ou "Hoje 54 min" (sem limite). */
export function hojeDeLimite(uso: Pick<ChildUsageView, 'todaySeconds'>, limite: number | null) {
  const usado = formatUsageDuration(uso.todaySeconds)
  return limite === null ? `Hoje ${usado}` : `Hoje ${usado} de ${limiteRotulo(limite)}`
}

/** "média de 48 min nos dias de uso"; `null` sem dia de uso. */
export function mediaDosDiasDeUso(
  uso: Pick<ChildUsageView, 'weekSeconds' | 'activeDays'>,
): string | null {
  if (uso.activeDays <= 0 || uso.weekSeconds < 60) return null
  return `média de ${formatUsageDuration(uso.weekSeconds / uso.activeDays)} nos dias de uso`
}

/**
 * Quanto ainda sobra hoje, em segundos (EntregarAparelho: "hoje ainda tem 36 min"). `null` sem
 * limite por dia; 0 quando o tempo de hoje já acabou.
 */
export function restanteHoje(
  uso: Pick<ChildUsageView, 'todaySeconds'>,
  limite: number | null,
): number | null {
  if (limite === null) return null
  return Math.max(0, limite * 60 - uso.todaySeconds)
}

/** A frase dos limites no diálogo de entregar o aparelho, pelo que sobra hoje. */
export function fraseDoRestante(restante: number | null): string | null {
  if (restante === null) return null
  if (restante < 60) return 'o tempo de hoje já acabou'
  return `hoje ainda tem ${formatUsageDuration(restante)}`
}

const MES_LONGO = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' })

/**
 * Os últimos 7 dias em palavras, terminando em `hoje` (o dia de São Paulo): "de 9 a 15 de
 * dezembro", ou "de 28 de novembro a 4 de dezembro" quando a semana atravessa o mês.
 */
export function periodoDaSemana(hoje: string): string {
  const inicio = diaAntes(hoje, 6)
  const de = new Date(`${inicio}T12:00:00Z`)
  const ate = new Date(`${hoje}T12:00:00Z`)
  const mesDe = MES_LONGO.format(de)
  const mesAte = MES_LONGO.format(ate)
  const diaDe = de.getUTCDate()
  const diaAte = ate.getUTCDate()
  if (mesDe === mesAte && de.getUTCFullYear() === ate.getUTCFullYear())
    return `de ${diaDe} a ${diaAte} de ${mesAte}`
  return `de ${diaDe} de ${mesDe} a ${diaAte} de ${mesAte}`
}

const DIA_DO_ENVIO = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})

/**
 * A frase do resumo por e-mail pelo próximo envio que o Members diz ("O próximo sai na sexta-feira,
 * 18 de dezembro."). Sem a data (desligado, ambiente sem envio ou Members de antes), `null`: a tela
 * não promete um dia.
 */
export function proximoEnvio(nextSendAt: string | null | undefined): string | null {
  if (!nextSendAt) return null
  const at = new Date(nextSendAt)
  if (!Number.isFinite(at.getTime())) return null
  const texto = DIA_DO_ENVIO.format(at)
  const artigo = /^(sábado|domingo)/.test(texto) ? 'no' : 'na'
  return `O próximo sai ${artigo} ${texto}.`
}
