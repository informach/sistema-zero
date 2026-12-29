/**
 * Chaves dos objetos do "Guardado na sua conta" no R2 UGC — a ÚNICA definição, usada pelo
 * `members` (que deriva e devolve as chaves) e pelo `member-shell` (que confere no R2, no
 * commit, as partes que o cliente diz ter enviado). Uma mudança de layout aqui vale para os
 * dois ao mesmo tempo; nenhum manifesto carrega chave, então o layout pode mudar sem migrar
 * dados (só com deploy dos dois lados).
 */
/**
 * Espelho de `CREATION_TOOLS` do members (`molda` = a oficina 3D, 04/09/2026). `lesson-studio` e
 * `lesson-pinta` (10/10/2026) são os rascunhos do Estúdio e do Pinta DENTRO da fase, um item por
 * bloco (`itemId` = id do bloco): ferramentas à parte para não aparecerem em "Meus jogos", na
 * galeria de entrega nem no portão de produto. `lesson-molda` (29/11/2026) é o mesmo para o bloco
 * de Molda.
 */
export const CREATION_STORAGE_TOOLS = [
  'studio',
  'pinta',
  'molda',
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
  'lesson-pensa',
  'sonora',
] as const
export type CreationStorageTool = (typeof CREATION_STORAGE_TOOLS)[number]

/** Prazo do PUT numerado; registro de limpeza também cobre essa janela e a graça. */
export const CREATION_UPLOAD_URL_TTL_SECONDS = 600
export const CREATION_OBJECT_RELEASE_GRACE_MS = 20 * 60_000

/**
 * O blob principal (o item inteiro, ou o MANIFESTO quando há partes): imutável por revisão —
 * a revisão vem de um contador que nunca volta, então duas reservas nunca dividem chave.
 */
export function creationStorageKey(
  userId: string,
  tool: CreationStorageTool,
  itemId: string,
  revision: number,
  audience: 'adult' | 'kids' = 'kids',
): string {
  return `creations/${audience === 'adult' ? 'adult/' : ''}${userId}/${tool}/${itemId}/${revision}.json.gz`
}

/**
 * Uma PARTE (asset do Estúdio endereçado por conteúdo), por item, por conteúdo (SHA-256 hex do
 * JSON canônico) e pela revisão da reserva em que ESSA cópia subiu: uma chave nunca é
 * reutilizada, então o apagar best-effort de uma parte solta jamais alcança uma cópia nova da
 * mesma parte que voltou ao item.
 */
export function creationPartStorageKey(
  userId: string,
  tool: CreationStorageTool,
  itemId: string,
  hash: string,
  rev: number,
  audience: 'adult' | 'kids' = 'kids',
): string {
  return `creations/${audience === 'adult' ? 'adult/' : ''}${userId}/${tool}/${itemId}/parts/${hash}.${rev}.gz`
}
