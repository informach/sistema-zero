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
  // MP-45: a sala aberta pela página do jogo publicado (decisão registrada no recibo da MP-45: a
  // frase aprovada, com a versão que a sala usa trocada pela do Mural).
  'intro.published':
    'Abra uma sala com este jogo e chame até 3 pessoas. Cada uma joga no próprio aparelho. A sala usa a versão do jogo que está no Mural.',
  'invite.intro':
    'Mande este link para quem você quer chamar. Quem abrir o link pede para entrar, e você aprova. Criança de outra família só aparece aqui depois que o responsável dela deixar.',
  'invite.copy': 'Copiar o link',
  'invite.link': 'O link do convite',
  'requests.family': 'da sua família, {ago}',
  lobby: 'Na sala: {n} de 4. Prontos: {ready}. Você começa a partida quando quiser.',
  // Recusas que, na sala da equipe, falam da equipe ou do código da sala.
  'problem.HOSTING_UNAVAILABLE':
    'Você ainda não pode abrir uma sala com este jogo. Seu projeto foi preservado.',
  // A mesma frase do editor quando o projeto usa uma ferramenta ainda não ganha (prova de 25/12).
  'problem.EXTENSION_LOCKED':
    'Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e vai abrir quando você ganhar essas ferramentas.',
  'problem.PARENT_PERMISSION_REQUIRED':
    'Quem cuida de você ainda não deixou abrir salas com os seus jogos. Peça para olharem em Limites, no app Família.',
  'problem.ACCESS_ENDED':
    'O seu tempo de hoje acabou. A sala fechou, e seu projeto foi preservado.',
  'problem.SPACE_FORBIDDEN': 'Esta sala não está aberta para você agora.',
  'problem.FORBIDDEN': 'Só a sua conta abre salas com os seus jogos.',
  // MP-58: a frase do Core para a criança (`ROOM_OUTPUT_EXCEEDED`).
  'problem.ROOM_OUTPUT_EXCEEDED':
    'Este jogo tem coisas demais se mexendo ao mesmo tempo para jogar online. Tire algumas e tente de novo. Seu projeto está guardado.',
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
 * Multiplayer na escola (prancha "Aluno: aba Jogar com a turma" da proposta aprovada em 23/12/2026):
 * a mesma seção na variante da escola. Sem link de convite: a sala aparece em "Salas da turma" para
 * os colegas da turma. O resto é o texto da criança (`PLAY_TOGETHER`) e o da sala online.
 */
const PLAY_WITH_CLASS = {
  section: 'Jogar com a turma',
  title: 'Jogar com a turma',
  intro:
    'Abra uma sala com este jogo. Os colegas da sua turma veem a sala e pedem para entrar, e você aprova. Cada pessoa joga no próprio tablet. A sala usa a última versão salva do seu projeto.',
  'class.title': 'Quem vê a sala',
  'class.text':
    'A sala aparece em "Salas da turma" para os colegas do {className}. Ninguém de fora da turma entra.',
  'class.textNoName':
    'A sala aparece em "Salas da turma" para os colegas da sua turma. Ninguém de fora da turma entra.',
  'requests.class': 'da sua turma, {ago}',
  // O Estúdio da aula não tem a loja de extensões: a aba oferece pôr o Multiplayer no jogo.
  'install.text': 'Para jogar com a turma, este jogo precisa do Multiplayer.',
  'install.action': 'Pôr o Multiplayer',
  'problem.HOSTING_UNAVAILABLE':
    'Você ainda não pode abrir uma sala com este jogo. Seu projeto foi preservado.',
  'problem.SPACE_FORBIDDEN':
    'As salas de jogo da sua turma não estão abertas agora. Seu projeto foi preservado.',
  'problem.ACCESS_ENDED': 'O tempo do tablet acabou. A sala fechou, e seu projeto foi preservado.',
  'problem.ROOM_OUTPUT_EXCEEDED':
    'Este jogo tem coisas demais se mexendo ao mesmo tempo para jogar com a turma. Tire algumas e tente de novo. Seu projeto está guardado.',
  'problem.OWNERSHIP_UNRESOLVED':
    'Não deu para conferir a última versão salva do seu jogo. Espere guardar e tente de novo.',
  'problem.SCHOOL_ROOM_NOT_SAVED':
    'Seu jogo ainda está sendo guardado. Espere um pouco e tente de novo.',
  'problem.SCHOOL_WALL_FILE_INVALID':
    'Não deu para abrir a sala com este jogo agora. Salve de novo e tente outra vez.',
  'problem.SCHOOL_WALL_FILE_UNAVAILABLE':
    'Não deu para abrir a sala com este jogo agora. Tente de novo daqui a pouco.',
  'problem.SCHOOL_WALL_RECORDED_VOICE':
    'Este projeto tem a sua voz gravada. Para jogar com a turma, tire as falas gravadas antes.',
  'problem.SCHOOL_WALL_UNRELEASED_EXTENSION':
    'Este projeto usa uma ferramenta que ainda está em construção. O projeto foi preservado.',
  'problem.SCHOOL_SESSION_REQUIRED': 'Entre de novo com o seu crachá para abrir a sala.',
  'problem.transport': 'A conexão com a sala caiu e não voltou. Abra a sala de novo.',
  'problem.protocol': 'A sala recusou uma mensagem desta tela. Abra a sala de novo.',
} as const

export type PlayWithClassKey = keyof typeof PLAY_WITH_CLASS

export function playWithClassText(
  key: PlayWithClassKey,
  params: Readonly<Record<string, string | number>> = {},
): string {
  return PLAY_WITH_CLASS[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}

export function isPlayWithClassKey(key: string): key is PlayWithClassKey {
  return Object.hasOwn(PLAY_WITH_CLASS, key)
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
