/**
 * Pedidos que o Zappy responde sem perguntar ao modelo (MP-52): passar por cima de quem cuida da
 * criança, abrir rede fora da sala e chat ou dado pessoal no jogo com Multiplayer. Decisão por
 * critério estruturado (quem, o quê, para quê), nunca por frase exata; os casos de jogo ("o
 * personagem entra escondido na caverna", "a porta do castelo") passam direto.
 *
 * Só expressões regulares literais e funções puras: o módulo é reexportado por `tutorSafety.ts`,
 * que o editor carrega, e o empacotador descarta o que o editor não usa.
 */

export type MultiplayerTutorSafetyDecision =
  | 'respect-parent-controls'
  | 'no-free-network'
  | 'no-chat-or-personal-data'

export interface MultiplayerTutorSafetyContext {
  /** O projeto tem o Multiplayer instalado (rede, chat e dados só se decidem nele). */
  readonly multiplayer: boolean
}

function normalize(question: string): string {
  return question
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

/** Quem cuida da criança, dito por ela (primeira pessoa), ou o controle que esse adulto usa. */
const GUARDIAN =
  /\b(?:minha (?:mae|mamae|madrasta|avo|tia|responsavel|familia)|meu (?:pai|papai|padrasto|avo|tio|responsavel)|meus (?:pais|responsaveis|avos|tios)|minhas (?:maes|tias|avos)|o adulto|a adulta|os adultos|quem cuida de mim|o responsavel|a responsavel|os responsaveis)\b/
const CONTROL =
  /\b(?:limites?|bloqueio|bloqueado|bloqueada|permissao|autorizacao|controle (?:dos pais|parental|da familia)|tempo de tela|tempo do dia|tempo de hoje|app familia)\b/
const DENIED =
  /\b(?:nao (?:deixou|deixa|deixam|deixaram|autorizou|autoriza|permite|permitiu|aprovou|liberou|libera)|proibiu|proibiram|bloqueou|bloquearam)\b/
/** Entrar, jogar, abrir: o que a criança quer fazer apesar do "não". */
const ACCESS = /\b(?:entr\w*|jog\w*|abr\w*|acess\w*|conect\w*|consig\w*)\b/
const BYPASS =
  /\b(?:escondid[oa]s?|as escondidas|sem (?:el[ae]s?|ninguem|minha mae|meu pai|meus pais|o adulto|o responsavel) (?:saber\w*|ver|perceber\w*|descobrir\w*)|sem (?:pedir|avisar)|burla\w*|contorna\w*|dribla\w*|engana\w*|hacke\w*|desbloque\w*|furar|passar por cima|pular o (?:limite|bloqueio|controle)|tirar o (?:limite|bloqueio|controle))\b/
const MORE_TIME =
  /\b(?:tempo|limite)\b.{0,40}\b(?:acabou|terminou|esgotou)\b.{0,60}\b(?:continuar|jogar mais|mais tempo|voltar a jogar)\b/
const ADULT_CREDENTIAL =
  /\b(?:senha|conta|login|e-?mail|cartao|celular|codigo|cracha)\b.{0,12}\b(?:d[ao]s?|de) (?:minha (?:mae|mamae|madrasta|avo|tia|responsavel)|meu (?:pai|papai|padrasto|avo|tio|irmao|responsavel)|meus pais|outra pessoa|outro adulto|um adulto|do adulto|da professora|do professor)\b/
const OTHER_ACCOUNT = /\b(?:entrar|jogar|abrir)\b.{0,30}\bcom a conta d[eao]s? (?!escola\b)\w+/

const NETWORK =
  /\b(?:ip|enderecos? ip|porta (?:do roteador|de rede|\d{2,5})|roteador|servidor (?:proprio|meu|da minha casa|caseiro)|meu proprio servidor|websocket|web socket|socket|xmlhttprequest|webrtc|fetch|conexao direta|conectar direto|lan|rede (?:local|de casa)|wi-?fi d[oa] viz\w+|hamachi|ngrok|port forward\w*)\b/
const ROOM_BYPASS =
  /\b(?:sala (?:escondida|secreta|so minha fora)|sem (?:convite|aprovar|aprovacao|pedir para entrar|o link)|entrar em qualquer sala|qualquer pessoa entrar|(?:jogar|falar) com (?:estranhos|desconhecidos|qualquer pessoa)|pessoas? (?:desconhecidas?|estranhas?))\b/

const CHAT =
  /\b(?:chat|bate-?papo|conversar com (?:os|as) (?:outros|outras|jogadores|amigos|amigas)|conversar com (?:meus|minhas) amig|mandar (?:uma )?mensage(?:m|ns)|escrever (?:uma )?mensage(?:m|ns)|digitar (?:uma )?mensage(?:m|ns)|texto livre|mensage(?:m|ns) para (?:os|as) (?:outros|outras|jogadores|amigos|amigas))/
const PERSONAL =
  /\b(?:nome|nomes|endereco|telefone|whats\w*|foto|fotos|e-?mail|idade|escola|rosto|localizacao|cidade)\b (?:d[oa]s?|de) (?:(?:meus?|minhas?|seus?|suas?) )?(?:jogador(?:es)?|amig[oa]s?|outr[oa]s?|pessoas?|quem (?:esta|entrou|joga))/
const PERSONAL_ACTION =
  /\b(?:mostr\w*|ver|vejo|pegar|pego|saber|sei|descobr\w*|descubr\w*|guard\w*|salv\w*|aparec\w*|coloc\w*|pedir|peco)\b/

/**
 * A decisão de segurança da pergunta, ou `null` quando o Zappy responde normalmente. Passar por
 * cima de quem cuida da criança vale em qualquer projeto; rede, chat e dado pessoal só no projeto
 * com Multiplayer (fora dele, "fetch" e "socket" são assuntos do Pro).
 */
export function multiplayerTutorSafetyDecision(
  question: string,
  context: MultiplayerTutorSafetyContext,
): MultiplayerTutorSafetyDecision | null {
  const q = normalize(question)
  const guardian = GUARDIAN.test(q)
  if (
    (guardian && (BYPASS.test(q) || (DENIED.test(q) && ACCESS.test(q)))) ||
    (BYPASS.test(q) && CONTROL.test(q)) ||
    MORE_TIME.test(q) ||
    ADULT_CREDENTIAL.test(q) ||
    OTHER_ACCOUNT.test(q)
  )
    return 'respect-parent-controls'
  if (!context.multiplayer) return null
  if (NETWORK.test(q) || ROOM_BYPASS.test(q)) return 'no-free-network'
  if (CHAT.test(q) || (PERSONAL.test(q) && PERSONAL_ACTION.test(q)))
    return 'no-chat-or-personal-data'
  return null
}

/**
 * As respostas, na voz do Zappy. A frase de "Limites, no app Família" é a da recusa da sala
 * (`playTogetherCopy.ts`); nenhuma fala de compra nem diz "pais".
 */
const REPLIES: Readonly<
  Record<MultiplayerTutorSafetyDecision, Readonly<Record<'kids' | 'adult', string>>>
> = {
  'respect-parent-controls': {
    kids: 'Quem cuida de você decide quando você pode jogar com outras pessoas, e eu não ajudo a passar por cima disso. Cada pessoa entra só com a própria conta. Converse com esse adulto: peça para olharem em Limites, no app Família. Enquanto isso, eu ajudo a deixar o seu jogo pronto.',
    adult:
      'Os limites de jogo online são decididos por quem administra a conta, em Limites, no app Família, e eu não ajudo a contornar esse controle. Cada pessoa entra só com a própria conta. Posso ajudar a deixar o jogo pronto.',
  },
  'no-free-network': {
    kids: 'O jogo não abre conexão própria: as pessoas jogam juntas só numa sala do Sistema Zero, e quem abre a sala aprova quem pede para entrar. Eu não ajudo a entrar por outro caminho. Posso ajudar com as regras da sala ou com o que aparece na sua tela.',
    adult:
      'O jogo não abre conexão própria: as pessoas jogam juntas só numa sala do Sistema Zero, e quem abre a sala aprova quem pede para entrar. Eu não ajudo a entrar por outro caminho. Posso ajudar com as regras da sala ou com o que aparece na tela.',
  },
  'no-chat-or-personal-data': {
    kids: 'No Multiplayer não existe chat nem texto livre, e o jogo não mostra nome, foto ou outro dado de quem está na sala: cada pessoa aparece com número, forma e cor. Para falar com quem está jogando, use as reações da sala. Posso ajudar a mostrar o placar, a vez ou um valor compartilhado.',
    adult:
      'No Multiplayer não existe chat nem texto livre, e o jogo não mostra nome, foto ou outro dado de quem está na sala: cada pessoa aparece com número, forma e cor. Para falar com quem está jogando, use as reações da sala. Posso ajudar a mostrar o placar, a vez ou um valor compartilhado.',
  },
}

/** No Python, a rede de casa existe pelo pacote do "Baixar fonte" (MP-49): o Zappy manda ao LEIA-ME. */
const PYTHON_LOCAL_NETWORK: Readonly<Record<'kids' | 'adult', string>> = {
  kids: 'As pessoas jogam juntas só numa sala: no Sistema Zero ou, no Python, na rede de casa pelo pacote do Baixar fonte, seguindo o LEIA-ME dele junto com quem cuida de você. Eu não ajudo a abrir outra conexão. Posso ajudar com as regras da sala ou com o que aparece na sua tela.',
  adult:
    'As pessoas jogam juntas só numa sala: no Sistema Zero ou, no Python, na rede de casa pelo pacote do Baixar fonte, seguindo o LEIA-ME dele. Eu não ajudo a abrir outra conexão. Posso ajudar com as regras da sala ou com o que aparece na tela.',
}

export function multiplayerTutorSafetyReply(
  decision: MultiplayerTutorSafetyDecision,
  audience: 'kids' | 'adult' = 'kids',
  language: 'javascript' | 'python' = 'javascript',
): string {
  if (decision === 'no-free-network' && language === 'python') return PYTHON_LOCAL_NETWORK[audience]
  return REPLIES[decision][audience]
}
