import type { EditorFrameInfo, EditorFrameSave } from '@sistemazero/ui/editor-frame'
import { useStudioConfig } from '../../../studio/config'
import { type StudioHostChromeStatus, useStudioHostChrome } from '../../../studio/host-chrome'

/**
 * A moldura do Família (17/12/2026), quando vale: o host mandou `frame` no chrome (só a conta
 * adulta do Família manda) e o editor não está na Faísca, que tem a barra dela, de alvos grandes
 * e sem palavras. Sem moldura (`null`) a Topbar e o Shell são os de sempre.
 */
export function useStudioFrame(): EditorFrameInfo | null {
  const chrome = useStudioHostChrome()
  const config = useStudioConfig()
  if (config.faisca) return null
  return chrome?.frame ?? null
}

/**
 * O estado de guardar do cabeçalho, sempre em palavras. Junta o salvamento do editor (o mesmo do
 * "Salvo" da barra de sempre) com a nuvem da conta do host. Nenhuma frase contém "Salvo": o
 * `smoke.spec.ts` procura esse texto estrito.
 */
export function frameSaveState({
  saveError,
  isDirty,
  saving,
  hostStatus,
  account,
}: {
  saveError: string | null
  isDirty: boolean
  /** O "Salvar" do menu ⋯ em andamento. */
  saving: boolean
  hostStatus: StudioHostChromeStatus | null
  /** A nuvem da conta está ligada (o `account` do chrome). */
  account: boolean
}): EditorFrameSave {
  if (saveError) return { state: 'failed', text: 'Não deu para guardar' }
  if (saving) return { state: 'saving', text: 'Guardando…' }
  if (isDirty) return { state: 'pending', text: 'Alteração ainda não guardada' }
  if (hostStatus) {
    if (hostStatus.tone === 'ok') return { state: 'saved', text: 'Guardado na conta' }
    if (hostStatus.tone === 'muted' && hostStatus.icon === 'upload')
      return { state: 'saving', text: 'Guardando…' }
    // Sem internet ou erro na nuvem: o projeto está guardado aqui, e o selo do host diz o resto.
    if (hostStatus.tone !== 'muted') return { state: 'local', text: 'Guardado neste aparelho' }
  }
  return account
    ? { state: 'saved', text: 'Guardado na conta' }
    : { state: 'local', text: 'Guardado neste aparelho' }
}
