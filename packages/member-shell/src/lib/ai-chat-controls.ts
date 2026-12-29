/**
 * As chaves que desligam a conversa com IA da criança: a dos pais e a regra da escola. Lote FK
 * (07/12/2026): saiu daqui o adaptador da Jornada Kids (o arquivo era `kids-journey-access.ts`); as
 * ferramentas vêm de `lib/learner-tools.ts`.
 */

/**
 * A conversa com IA está liberada pelos pais? Só `aiChat === false` desliga: members antigo (sem
 * o campo) e a equipe seguem como antes.
 */
export function parentAllowsAiChat(
  body: { parentControls?: { aiChat?: boolean } } | null | undefined,
): boolean {
  return body?.parentControls?.aiChat !== false
}

/**
 * E6 (Sistema Zero Escola): a regra do Zappy da escola deixa? Só `schoolControls.aiChat === false`
 * desliga (a criança sem escola e o Members antigo seguem como antes). A escola só desliga.
 */
export function schoolAllowsAiChat(
  body: { schoolControls?: { aiChat?: boolean } | null } | null | undefined,
): boolean {
  return body?.schoolControls?.aiChat !== false
}

/** A conversa com IA vale: os pais E a escola. Os pais nunca ligam além da regra da escola. */
export function aiChatAllowed(
  body:
    | { parentControls?: { aiChat?: boolean }; schoolControls?: { aiChat?: boolean } | null }
    | null
    | undefined,
): boolean {
  return parentAllowsAiChat(body) && schoolAllowsAiChat(body)
}
