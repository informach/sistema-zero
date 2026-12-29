export const CREATOR_SHOWCASE_SLUGS = {
  kids: 'mural-dos-criadores',
  adult: 'mural-dos-criadores-adulto',
} as const
/**
 * Os fóruns do Clube dos Criadores (seed do Hub). O adulto é a Comunidade do Sistema Zero Família
 * (proposta Família, 1.8): a página `/comunidade` do Família abre esse fórum direto.
 */
export const CREATOR_CLUB_SLUGS = {
  kids: 'clube-dos-criadores',
  adult: 'clube-dos-criadores-adulto',
} as const
export function creatorCommunityAccessRef(ref: string, audience: 'adult' | 'kids') {
  return audience === 'adult' ? `adult-${ref}` : ref
}

/**
 * As reações do fórum adulto (`CREATOR_CLUB_SLUGS.adult`, a Comunidade do Família; lote 5 da mesa,
 * 16/12/2026). Só estas chaves (até 16 caracteres) são aceitas lá, em tópicos e comentários, e só
 * elas voltam na leitura; o Mural adulto e o Kids seguem com emoji.
 */
export const ADULT_FORUM_REACTIONS = ['ajudou', 'obrigado', 'tambem-passo'] as const
export type AdultForumReaction = (typeof ADULT_FORUM_REACTIONS)[number]
/** O texto de cada reação, na ordem em que a tela mostra. */
export const ADULT_FORUM_REACTION_LABELS: Readonly<Record<AdultForumReaction, string>> = {
  ajudou: 'Ajudou',
  obrigado: 'Obrigado',
  'tambem-passo': 'Também passo por isso',
}
export function isAdultForumReaction(value: string): value is AdultForumReaction {
  return (ADULT_FORUM_REACTIONS as readonly string[]).includes(value)
}
