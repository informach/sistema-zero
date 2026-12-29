/** Uma resposta antiga do player nunca deve ser importada como cópia editável. */
export const REMIX_ART_NOTICE =
  'As artes do autor viraram formas simples. Troque pelas suas no Estúdio.'
export const REMIX_ART_UNAVAILABLE =
  'Este jogo usa materiais que ainda não podem ser substituídos. Você pode continuar jogando o original.'
export const remixSnapshotUrl = (playId: string) =>
  `/api/studio/play/${encodeURIComponent(playId)}?remix=1`
export function remixArtChanged(response: Response) {
  const mode = response.headers.get('X-Studio-Remix')
  if (mode !== 'original' && mode !== 'substituted') throw new Error('Resposta de cópia inválida.')
  return mode === 'substituted'
}
