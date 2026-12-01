import {
  ART_SLOT_NAME_MAX_CHARS,
  type ArtSlotAssetKind,
  type ArtSlotImportMode,
  isArtSlotName,
  MAX_STUDIO_ART_SLOTS,
} from '@sistemazero/core/learning'

/**
 * As réguas da autoria das vagas de arte (etapa 6 de
 * `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`), puras para o teste. A régua de
 * forma do nome é a do core; a conferência do curso (repetidas, fora de ordem) é do members, e o
 * "Conferir" do rascunho a mostra antes de publicar.
 */

export { ART_SLOT_NAME_MAX_CHARS, isArtSlotName, MAX_STUDIO_ART_SLOTS }

export interface StudioArtSlotForm {
  name: string
  mode: ArtSlotImportMode
}

/** O que a autora digitou vira um nome de vaga (a mesma forma de um nome de imagem do Estúdio). */
export function normalizeArtSlotName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ART_SLOT_NAME_MAX_CHARS)
    .replace(/-+$/g, '')
}

/**
 * Sugestão de nome para a vaga a partir da imagem do jogo que a criança vai redesenhar:
 * `chave-dourada` → `minha-chave`, `farol-listrado` → `meu-farol`. Só uma sugestão (a autora
 * edita): palavra terminada em `a` ou `e` leva `minha`, o resto leva `meu`.
 */
export function suggestArtSlotName(replaces: string): string {
  const first = normalizeArtSlotName(replaces).split('-')[0] ?? ''
  if (!first) return ''
  return normalizeArtSlotName(`${/[ae]$/.test(first) ? 'minha' : 'meu'}-${first}`)
}

interface DraftBlock {
  id: string
  content: unknown
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** As imagens dos jogos dos blocos de Estúdio desta aula (as que um desenho pode substituir). */
export function lessonGameImageNames(blocks: readonly DraftBlock[]): string[] {
  const names = new Set<string>()
  for (const block of blocks) {
    if (!record(block.content) || block.content.kind !== 'studio') continue
    const assets = record(block.content.initialProject) ? block.content.initialProject.assets : null
    if (!Array.isArray(assets)) continue
    for (const asset of assets)
      if (record(asset) && asset.kind === 'image' && typeof asset.name === 'string')
        names.add(asset.name)
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

/**
 * O tipo do que preenche a vaga: `image` (desenho de um bloco de Pinta) ou `model3d` (modelo de um
 * bloco de Molda, 29/11/2026). É o mesmo `assetKind` que o members devolve em `GET …/art-slots`.
 */
export type ArtSlotFillerKind = ArtSlotAssetKind

export interface LessonArtSlot {
  name: string
  /** A imagem do jogo que o desenho substitui (só nas vagas de Pinta). */
  replaces?: string
  assetKind: ArtSlotFillerKind
}

/**
 * As vagas que os blocos de Pinta e de Molda desta aula preenchem (fora o bloco em edição), uma por
 * nome. Dois blocos na mesma vaga (um Pinta e um Molda, ou dois iguais) valem pelo PRIMEIRO na
 * ordem da aula, como na conferência do curso (que acusa a repetição); a lista não repete o nome.
 */
export function lessonArtSlots(
  blocks: readonly DraftBlock[],
  excludeBlockId?: string,
): LessonArtSlot[] {
  const out: LessonArtSlot[] = []
  const seen = new Set<string>()
  for (const block of blocks) {
    if (block.id === excludeBlockId || !record(block.content)) continue
    const kind = block.content.kind
    if ((kind !== 'pinta' && kind !== 'molda') || !record(block.content.artSlot)) continue
    const { name, replaces } = block.content.artSlot
    if (typeof name !== 'string' || !isArtSlotName(name) || seen.has(name)) continue
    seen.add(name)
    if (kind === 'molda') out.push({ name, assetKind: 'model3d' })
    else
      out.push({
        name,
        ...(typeof replaces === 'string' ? { replaces } : {}),
        assetKind: 'image',
      })
  }
  return out
}

/**
 * A vaga colide com um material de um jogo DESTA aula que a importa "Nos materiais"? Devolve o tipo
 * do material de mesmo nome (`image` ou `model3d`), ou `null`. É o espelho do `add-collision` do
 * core: a criação entra nos materiais com o nome da VAGA, e o jogo não pode ter outro material com
 * esse nome (imagem ou modelo 3D). Só olha os jogos que importam a vaga em `add`; jogo de outra
 * aula fica com o "Conferir" do curso.
 */
export function importingGameAssetClash(
  blocks: readonly DraftBlock[],
  slotName: string,
): ArtSlotFillerKind | null {
  if (!slotName) return null
  for (const block of blocks) {
    if (!record(block.content) || block.content.kind !== 'studio') continue
    const slots = block.content.artSlots
    const imports =
      Array.isArray(slots) &&
      slots.some((slot) => record(slot) && slot.name === slotName && slot.mode === 'add')
    if (!imports) continue
    const assets = record(block.content.initialProject) ? block.content.initialProject.assets : null
    if (!Array.isArray(assets)) continue
    for (const asset of assets)
      if (
        record(asset) &&
        asset.name === slotName &&
        (asset.kind === 'image' || asset.kind === 'model3d')
      )
        return asset.kind
  }
  return null
}

/** A frase da colisão de `importingGameAssetClash`, na voz do formulário. */
export function assetClashIssue(name: string, kind: ArtSlotFillerKind): string {
  const what =
    kind === 'model3d' ? `um modelo 3D chamado "${name}"` : `uma imagem chamada "${name}"`
  return `O jogo desta aula que importa esta vaga já tem ${what} nos materiais. Dê outro nome à vaga.`
}

/** A frase do problema `replace-model:<jogo>:<vaga>` do core, na voz do formulário. */
export function replaceModelIssue(name: string): string {
  return `A vaga "${name}" recebe um modelo 3D, que entra nos materiais do jogo: escolha "Nos materiais".`
}

/**
 * O primeiro problema das vagas que o bloco de Estúdio importa, ou `null`. Com as vagas desta aula
 * (`candidates`), também recusa trocar uma imagem por um modelo 3D (o problema
 * `replace-model:<jogo>:<vaga>` da conferência do curso, antes de chegar lá). Vaga de outra aula
 * não está nos candidatos: o tipo dela só a conferência do curso sabe.
 */
export function studioArtSlotsFormIssue(
  slots: readonly StudioArtSlotForm[],
  candidates: readonly (Pick<LessonArtSlot, 'name'> &
    Partial<Pick<LessonArtSlot, 'assetKind'>>)[] = [],
): string | null {
  if (slots.length > MAX_STUDIO_ART_SLOTS)
    return `O jogo importa no máximo ${MAX_STUDIO_ART_SLOTS} criações (desenhos ou modelos 3D).`
  const seen = new Set<string>()
  const models = new Set(candidates.filter((c) => c.assetKind === 'model3d').map((c) => c.name))
  for (const slot of slots) {
    if (!isArtSlotName(slot.name))
      return `"${slot.name}" não é um nome de vaga válido: use só letras minúsculas, números e hífen.`
    if (seen.has(slot.name)) return `A vaga "${slot.name}" aparece duas vezes.`
    if (slot.mode === 'replace' && models.has(slot.name)) return replaceModelIssue(slot.name)
    seen.add(slot.name)
  }
  return null
}
