// O perfil pode chegar depois da reserva. Ao trocar o personagem, solte
// também o ouvinte da sessão e as texturas que ainda estavam em trânsito.
export function recursosDoAvatar(signal: AbortSignal) {
  const pendentes: Array<() => void> = []
  let encerrado = signal.aborted
  function soltar() {
    if (encerrado) return
    encerrado = true
    signal.removeEventListener('abort', soltar)
    for (const limpar of pendentes.splice(0)) limpar()
  }
  if (!encerrado) signal.addEventListener('abort', soltar, { once: true })
  function registrar(limpar: () => void) {
    if (encerrado) limpar()
    else pendentes.push(limpar)
  }
  const exclusivos = new WeakSet<{ dispose(): void }>()
  function registrarExclusivo(recurso: { dispose(): void }) {
    if (exclusivos.has(recurso)) return
    exclusivos.add(recurso)
    registrar(() => recurso.dispose())
  }
  return { registrar, registrarExclusivo, soltar }
}
