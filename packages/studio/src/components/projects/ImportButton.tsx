import type { JSX, Ref } from 'react'
import { useImperativeHandle, useRef, useState } from 'react'
import { Button, IconUpload, Modal } from '#ui'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useSharedT } from '../../studio/shared-i18n'
import type { ImportButtonResult } from './importProjectFile'

/**
 * Abre o seletor de arquivo de fora do botão. É o que deixa um SEGUNDO gatilho (o "Importar um
 * jogo" do cartão da faixa lilás, 11/09/2026) usar o MESMO input e o MESMO aviso: dois inputs
 * seriam dois caminhos de import para manter iguais, e dois modais disputariam o foco.
 */
export interface ImportButtonHandle {
  open: () => void
  /** Recebe um arquivo solto na tela (o "Trazer um jogo" do Explorador). */
  receive: (file: File) => void
}

export type { ImportButtonResult }

export interface ImportButtonProps {
  onImported: (id: string) => void
  /** IDs conquistados na jornada; projeto não é destruído, mas incompatibilidades são avisadas. */
  allowedExtensions?: readonly string[]
  javascriptAvailable?: boolean
  authorizeJavaScript?: (kind: 'classic' | 'pro', signal?: AbortSignal) => Promise<void>
  authorizePython?: (snapshot: unknown, signal?: AbortSignal) => Promise<void>
  /**
   * Esconde só a pílula (a Faísca mostra o "Importar" na linha do Zappy, que abre este mesmo
   * input pelo `ref`). O input e o aviso continuam montados.
   */
  hidden?: boolean
  /**
   * Quem usa mostra a recusa e a chegada do jeito dele (Explorador, 24/12/2026): a janela daqui não
   * abre e o `onImported` não é chamado (o jogo já está gravado).
   */
  onResult?: (result: ImportButtonResult) => void
  ref?: Ref<ImportButtonHandle>
}

export function ImportButton({
  onImported,
  allowedExtensions,
  javascriptAvailable = true,
  authorizeJavaScript,
  authorizePython,
  hidden = false,
  onResult,
  ref,
}: ImportButtonProps): JSX.Element {
  const t = useSharedT()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const authority = useRef({ javascriptAvailable, authorizeJavaScript, authorizePython })
  authority.current = { javascriptAvailable, authorizeJavaScript, authorizePython }
  const [error, setError] = useState<string | null>(null)
  // Avisos não-fatais do import (cota/permissão/bloco desconhecido): o projeto FOI
  // criado, mas mostramos o que ficou de fora antes de abrir. A navegação
  // (`onImported`) só acontece quando o aluno fecha o aviso — senão a tela trocaria
  // e a lista de avisos sumiria.
  const [warnings, setWarnings] = useState<readonly string[] | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  /**
   * Ler, conferir e gravar o arquivo mora em `importProjectFile`, carregado só quando chega um
   * arquivo: a lista inicial tem teto de bytes (`initialBundleBudget`). O escopo é capturado ANTES
   * do carregamento, para uma troca de conta no meio não gravar no lugar errado.
   */
  const handleFile = async (file: File) => {
    const scope = captureProjectStorageScope()
    let result: ImportButtonResult | null
    try {
      const { importProjectFile } = await import('./importProjectFile')
      result = await importProjectFile(file, {
        scope,
        authority: () => authority.current,
        allowedExtensions,
        t,
      })
    } catch (err) {
      console.warn('[studio] importação não carregou', err)
      result = { refused: 'projects.importRefused.generic' }
    }
    // `null` = a conta ou o direito mudou no meio: nada foi gravado e não há o que dizer.
    if (!result) return
    if (onResult) onResult(result)
    else if ('refused' in result) setError(t(result.refused))
    else if (result.warnings.length > 0) {
      // Segura a navegação até o aluno ler os avisos (ver dismiss()).
      setWarnings(result.warnings)
      setPendingId(result.projectId)
    } else openImported(result.projectId)
  }

  // O projeto já foi gravado: um tropeço do host ao abri-lo não é recusa da importação.
  const openImported = (id: string) => {
    try {
      onImported(id)
    } catch (err) {
      console.warn('[studio] projeto importado, mas não abriu', err)
    }
  }

  // Fecha o modal. Se havia avisos, o projeto foi importado: navega AGORA.
  const dismiss = () => {
    setError(null)
    const id = pendingId
    setWarnings(null)
    setPendingId(null)
    if (id) openImported(id)
  }

  useImperativeHandle(ref, () => ({
    open: () => inputRef.current?.click(),
    receive: (file) => void handleFile(file),
  }))

  const open = error !== null || warnings !== null

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        name="project-import-file"
        aria-label="Importar projeto"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void handleFile(file)
        }}
      />
      {/* A pílula branca das telas-modelo (`.sz-tool-pill--quiet` de
          `@sistemazero/ui/tool-chrome.css`). O nome acessível segue "Importar" (os e2e usam). */}
      {hidden ? null : (
        <button
          type="button"
          className="sz-tool-pill sz-tool-pill--quiet"
          onClick={() => inputRef.current?.click()}
        >
          <IconUpload />
          {t('projects.import')}
        </button>
      )}
      <Modal
        open={open}
        onClose={dismiss}
        title="Importação"
        footer={
          <Button variant="primary" size="sm" onClick={dismiss}>
            {t('projects.importWarn.dismiss')}
          </Button>
        }
      >
        {error !== null ? (
          error
        ) : warnings !== null ? (
          <div role="status">
            <p className="mb-1 font-medium text-sz-fg">{t('projects.importWarn.title')}</p>
            <ul className="list-disc space-y-1 pl-5 text-sz-fg-soft">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
