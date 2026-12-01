/**
 * O bloco de MOLDA da aula (29/11/2026), as regras puras: a identidade do modelo, o banco do
 * bloco, os tetos que a criança precisa respeitar antes de enviar e qual modelo oferecer quando
 * o banco do bloco ainda está vazio. O componente (`components/molda/molda-block.tsx`) só liga os
 * fios; o GLB mora em `molda-lesson-glb.ts` (carrega o Molda sob demanda).
 */

/**
 * O teto do JSON do modelo (`sceneToJson`) que o members aceita (`MAX_MOLDA_LESSON_CHARS`, 1,8
 * milhão de caracteres). Conferido aqui para a criança ler o recado antes de esperar o envio.
 */
export const MOLDA_LESSON_JSON_MAX_CHARS = 1_800_000

/**
 * O teto do GLB que o modelo vira numa vaga de arte. O GLB entra no projeto do Estúdio da aula
 * seguinte, cujo envio cabe em 1,5 milhão de caracteres: 600 KB viram ~800 mil caracteres em
 * base64, e sobra lugar para o jogo e as imagens dele.
 */
export const MOLDA_LESSON_GLB_MAX_BYTES = 600 * 1024

/** O banco do bloco no IndexedDB: um por BLOCO + PERFIL (irmãos no mesmo navegador não misturam). */
export function moldaLessonNamespace(blockId: string, viewerId: string | null | undefined): string {
  return viewerId ? `aula-${blockId}-${viewerId}` : `aula-${blockId}`
}

/**
 * A identidade do modelo do bloco: ESTÁVEL, para o `<MoldaLesson>` reabrir o mesmo rascunho a
 * cada visita (o banco já separa os perfis). Cabe no `isMoldaAssetId` (`[A-Za-z0-9_-]{1,64}`).
 */
export function moldaLessonDocumentId(blockId: string): string {
  return `aula-${blockId.replace(/[^A-Za-z0-9_-]/g, '-')}`.slice(0, 64)
}

/** O JSON que o Molda escreve tem `formatVersion: 2`; outro número é de outro editor. */
export function moldaWireVersion(raw: unknown): number | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const version = (raw as { formatVersion?: unknown }).formatVersion
  return typeof version === 'number' ? version : null
}

/**
 * Qual modelo o bloco oferece como INICIAL quando o banco dele ainda está vazio. O rascunho local
 * não entra aqui pela mesma razão do Pinta: no `<MoldaLesson>` o que o banco já tem VENCE o
 * documento inicial. Ordem: **entrega desta aula → como o professor mandou começar**.
 *
 * Sem cadeia entre aulas: o bloco de Molda não tem `chain`.
 */
export async function resolveMoldaLessonSeed(sources: {
  /** A criança já entregou NESTA aula? (`moldaState.submitted`.) */
  submitted: boolean
  /** A entrega desta aula. Best-effort: `null` em falha de rede. */
  loadSubmission: () => Promise<unknown | null>
  /** O documento do começo (`createLessonSceneDocument`), já com a identidade do bloco. */
  start: () => unknown
}): Promise<unknown> {
  if (sources.submitted) {
    const mine = await sources.loadSubmission().catch(() => null)
    if (mine) return mine
  }
  return sources.start()
}

/** O que o `<MoldaLesson>` devolve no `handle.flush()`. */
export interface ConfirmableMoldaHandle {
  flush(): Promise<{ document: unknown; json: string } | null>
}

/**
 * O tamanho do GLB do modelo: `'too-big'` = passou do teto (não envia); `'failed'` = o codificador
 * não fez o GLB (modelo vazio ou pesado demais para ele): enviado assim, o modelo NUNCA abriria no
 * Estúdio da aula seguinte, então também não envia; `null` = não deu para medir agora (o chunk do
 * Molda não baixou, sem Worker): falha passageira, a entrega segue e quem decide é o servidor.
 */
export type MoldaGlbMeasure = (document: unknown) => Promise<number | 'too-big' | 'failed' | null>

export type PreparedMoldaSubmission =
  | { ok: true; scene: Record<string, unknown>; json: string; document: unknown }
  | { ok: false; reason: 'not-saved' | 'too-big' | 'glb-failed' }

/**
 * Só envia o modelo CONFIRMADO no armazenamento (o autosave da oficina é adiado: sem o `flush`, a
 * equipe receberia a versão de um segundo atrás). Confere os tetos antes da rede: o JSON sempre, o
 * GLB quando o modelo vai para uma vaga de arte (`measureGlb`).
 */
export async function prepareMoldaSubmission(
  handle: ConfirmableMoldaHandle,
  options: { measureGlb?: MoldaGlbMeasure } = {},
): Promise<PreparedMoldaSubmission> {
  const flushed = await handle.flush().catch(() => null)
  if (!flushed) return { ok: false, reason: 'not-saved' }
  if (flushed.json.length > MOLDA_LESSON_JSON_MAX_CHARS) return { ok: false, reason: 'too-big' }
  let scene: Record<string, unknown>
  try {
    scene = JSON.parse(flushed.json) as Record<string, unknown>
  } catch {
    return { ok: false, reason: 'not-saved' }
  }
  if (options.measureGlb) {
    const bytes = await options.measureGlb(flushed.document).catch(() => null)
    if (bytes === 'too-big' || (typeof bytes === 'number' && bytes > MOLDA_LESSON_GLB_MAX_BYTES))
      return { ok: false, reason: 'too-big' }
    if (bytes === 'failed') return { ok: false, reason: 'glb-failed' }
  }
  return { ok: true, scene, json: flushed.json, document: flushed.document }
}
