const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})
export function removalDate(iso: string) {
  return dateFormat.format(new Date(iso))
}
export function removalWarning(name: string, parental = false) {
  const confirmation = parental
    ? 'Todos os responsáveis afetados precisam confirmar na própria conta. O perfil continua disponível até a última confirmação; só então ele é bloqueado e começam os sete dias para desistir.'
    : 'O perfil deixa de entrar na confirmação. O apagamento só começa depois de 7 dias, e até lá você pode desistir.'
  return `A exclusão apaga o progresso, projetos, desenhos, jogos publicados, conquistas e o que ${name} fez no Arquipélago. ${confirmation} Depois que o apagamento começar, não há volta. Histórico ligado à escola pode exigir conferência antes de continuar.`
}
