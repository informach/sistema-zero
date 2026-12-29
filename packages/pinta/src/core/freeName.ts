/**
 * O nome livre do desenho (Explorador, 24/12/2026): a criança escreve "Gato herói" e o Pinta guarda
 * sozinho o nome do arquivo (`gato-heroi`), que é o que os blocos do Estúdio usam. O nome livre vai
 * no campo opcional `title` e só vale enquanto combina com o `name`: quem renomeia por outro caminho
 * (a tela das outras faixas, o Pinta antigo) troca só o `name`, e o `title` velho some sozinho.
 */
import { displayDrawingName } from './displayName'
import { normalizeAssetName, PINTA_LIMITS } from './projectConfig'

export const DRAWING_TITLE_MAX = 40
const SEM_LETRAS = 'desenho'

/** O nome livre pronto para guardar: sem caractere de controle, sem espaço sobrando. */
export function cleanDrawingTitle(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const limpo = value
    // biome-ignore lint/suspicious/noControlCharactersInRegex: é justamente o que sai.
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return limpo ? [...limpo].slice(0, DRAWING_TITLE_MAX).join('').trim() : null
}

/** O nome do arquivo de um nome livre. "★" não tem letra nenhuma: vira "desenho". */
export function fileNameOfTitle(title: string): string {
  return normalizeAssetName(title.slice(0, PINTA_LIMITS.maxNameChars)) ?? SEM_LETRAS
}

/** O número que a galeria pôs no fim do nome do arquivo (`gato-2`); `null` = não combinam. */
function numeroDoNome(name: string, title: string): number | null {
  const base = fileNameOfTitle(title)
  if (name === base) return 1
  if (!name.startsWith(`${base}-`)) return null
  const fim = name.slice(base.length + 1)
  return /^[1-9]\d{0,3}$/.test(fim) ? Number(fim) : null
}

/** O `title` lido do disco, só quando ainda é o deste desenho. */
export function drawingTitleField(raw: unknown, name: string): { title?: string } {
  const title = cleanDrawingTitle(raw)
  return title && numeroDoNome(name, title) !== null ? { title } : {}
}

/** O nome que a criança lê: o livre, ou o do arquivo com os espaços de volta. */
export function drawingTitle(asset: { name: string; title?: string }): string {
  if (asset.title) {
    const numero = numeroDoNome(asset.name, asset.title)
    if (numero === 1) return asset.title
    if (numero !== null) return `${asset.title} ${numero}`
  }
  const lido = displayDrawingName(asset.name)
  return lido.charAt(0).toLocaleUpperCase('pt-BR') + lido.slice(1)
}
