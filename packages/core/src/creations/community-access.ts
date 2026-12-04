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
