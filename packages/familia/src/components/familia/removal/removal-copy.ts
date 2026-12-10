const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})
export function removalDate(iso: string) {
  return dateFormat.format(new Date(iso))
}
export function removalWarning(name: string) {
  return `A exclusão apaga o progresso, projetos, desenhos, jogos publicados, conquistas e o que ${name} fez no Arquipélago. O perfil deixa de entrar na confirmação. O apagamento só começa depois de 7 dias, e até lá você pode desistir. Depois que começar, não há volta. Histórico ligado à escola pode exigir conferência antes de continuar.`
}
