/**
 * As datas das abas de Aprender (Mesa da família, lote 4: Bibliotecas, Oficinas, Certificados e
 * Seu percurso), sempre no dia civil de São Paulo (ou no fuso da turma, nas oficinas). Puro e com o
 * relógio injetado, para os testes cobrirem a virada do dia.
 */

export const FUSO_PADRAO = 'America/Sao_Paulo'

/** O dia civil (`AAAA-MM-DD`) de um instante no fuso. */
export function diaCivil(value: Date, timeZone = FUSO_PADRAO): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value)
}

/** Dias de calendário entre dois instantes no fuso (0 = o mesmo dia; positivo = `to` depois). */
export function diasEntre(from: Date, to: Date, timeZone = FUSO_PADRAO): number {
  const utc = (dia: string) => Date.parse(`${dia}T00:00:00Z`)
  return Math.round((utc(diaCivil(to, timeZone)) - utc(diaCivil(from, timeZone))) / 86_400_000)
}

/** "28 de novembro" (com o ano só fora do ano corrente: "28 de novembro de 2025"). */
export function diaPorExtenso(iso: string, now = new Date(), timeZone = FUSO_PADRAO): string {
  const value = new Date(iso)
  const mesmoAno = diaCivil(value, timeZone).slice(0, 4) === diaCivil(now, timeZone).slice(0, 4)
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    day: 'numeric',
    month: 'long',
    ...(mesmoAno ? {} : { year: 'numeric' }),
  }).format(value)
}

/** "28 de novembro de 2026", sempre com o ano (o certificado). */
export function dataCompleta(iso: string, timeZone = FUSO_PADRAO): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso))
}

/** "28/11/2026". */
export function dataCurta(iso: string, timeZone = FUSO_PADRAO): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

/**
 * Quando foi, como se fala: "hoje", "ontem", o dia da semana nos últimos 6 dias ("sexta-feira") e,
 * antes disso, o dia por extenso ("5 de dezembro").
 */
export function quandoFoi(iso: string, now = new Date(), timeZone = FUSO_PADRAO): string {
  const value = new Date(iso)
  const dias = diasEntre(value, now, timeZone)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  if (dias < 7) return new Intl.DateTimeFormat('pt-BR', { timeZone, weekday: 'long' }).format(value)
  return diaPorExtenso(iso, now, timeZone)
}
