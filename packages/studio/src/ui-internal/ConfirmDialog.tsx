import type { JSX, ReactNode } from 'react'
import { Button } from './Button'
import { BotaoDeDesistir, PeDaJanela } from './formulario'
import { Modal } from './Modal'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  /** Sem ele: "Agora não" no Kids e "Cancelar" nos outros apps. */
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  danger?: boolean
  busy?: boolean
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  danger,
  busy,
}: ConfirmDialogProps): JSX.Element | null {
  const principal = (
    <Button
      variant={danger ? 'danger' : 'primary'}
      size="sm"
      onClick={() => void onConfirm()}
      disabled={busy}
    >
      {confirmLabel}
    </Button>
  )
  const outra = (
    <BotaoDeDesistir onClick={onCancel} disabled={busy}>
      {cancelLabel}
    </BotaoDeDesistir>
  )
  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onCancel}
      title={title}
      kids={{ largura: 'comum', presa: busy }}
      footer={<PeDaJanela principal={principal} outra={outra} />}
    >
      {children}
    </Modal>
  )
}
