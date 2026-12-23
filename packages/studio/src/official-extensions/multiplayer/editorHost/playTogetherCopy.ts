/**
 * Os textos da aba "Jogar junto" da criança (MP-45, prancha "Estúdio: aba Jogar junto" da proposta
 * aprovada em 23/12/2026). Só o que muda em relação à sala da equipe: o resto da seção usa os
 * textos já aprovados da sala online (`simulator/panelCopy.ts`). Sem travessão, sem "pais".
 */
const PLAY_TOGETHER = {
  section: 'Jogar junto',
  title: 'Jogar com amigos',
  intro:
    'Abra uma sala com este jogo e chame até 3 pessoas. Cada uma joga no próprio aparelho. A sala usa a última versão salva do seu projeto.',
  'invite.intro':
    'Mande este link para quem você quer chamar. Quem abrir o link pede para entrar, e você aprova. Criança de outra família só aparece aqui depois que o responsável dela deixar.',
  'invite.copy': 'Copiar o link',
  'invite.link': 'O link do convite',
  'requests.family': 'da sua família, {ago}',
  lobby: 'Na sala: {n} de 4. Prontos: {ready}. Você começa a partida quando quiser.',
  // Recusas que, na sala da equipe, falam da equipe ou do código da sala.
  'problem.HOSTING_UNAVAILABLE':
    'Você ainda não pode abrir uma sala com este jogo. Seu projeto foi preservado.',
  'problem.PARENT_PERMISSION_REQUIRED':
    'Quem cuida de você ainda não deixou abrir salas com os seus jogos. Peça para olharem em Limites, no app Família.',
  'problem.ACCESS_ENDED':
    'O seu tempo de hoje acabou. A sala fechou, e seu projeto foi preservado.',
  'problem.SPACE_FORBIDDEN': 'Esta sala não está aberta para você agora.',
  'problem.FORBIDDEN': 'Só a sua conta abre salas com os seus jogos.',
  'problem.transport': 'A conexão com a sala caiu e não voltou. Abra a sala de novo.',
  'problem.protocol': 'A sala recusou uma mensagem desta tela. Abra a sala de novo.',
} as const

export type PlayTogetherKey = keyof typeof PLAY_TOGETHER

export function playTogetherText(
  key: PlayTogetherKey,
  params: Readonly<Record<string, string | number>> = {},
): string {
  return PLAY_TOGETHER[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}

export function isPlayTogetherKey(key: string): key is PlayTogetherKey {
  return Object.hasOwn(PLAY_TOGETHER, key)
}

/**
 * O link do convite como a tela mostra: o endereço e o começo do código (o código tem 43 letras e
 * ninguém digita). O link inteiro vai só para a área de transferência.
 */
export function shortInvitationLink(link: string): string {
  try {
    const url = new URL(link)
    const code = url.hash.replace(/^#/, '')
    return `${url.host}${url.pathname}#${code.slice(0, 8)}…`
  } catch {
    return `${link.slice(0, 24)}…`
  }
}
