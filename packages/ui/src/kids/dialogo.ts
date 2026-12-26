import { type RefObject, useEffect } from 'react'

/** Abre o `<dialog>` ao montar e fecha ao desmontar: o foco volta para quem abriu. */
export function useDialogoAberto(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal()
    return () => dialogo?.close()
  }, [ref])
}
