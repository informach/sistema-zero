export const opcoes = ['auto', 'pc', 'toque'] as const
export type Preferencia = (typeof opcoes)[number]
const chave = 'arquipelago.controles.v1'

export function usaToque(
  preferencia: Preferencia,
  agente: string,
  plataforma: string,
  pontos: number,
  ponteiroGrosso: boolean,
) {
  if (preferencia !== 'auto') return preferencia === 'toque'
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(agente)) return true
  if (plataforma === 'MacIntel' && pontos > 1) return true
  if (/Windows NT|X11|CrOS|Macintosh/.test(agente)) return false
  return pontos > 0 && ponteiroGrosso
}

export function criarControles(container: HTMLElement) {
  let preferencia: Preferencia = 'auto'
  try {
    const salvo = localStorage.getItem(chave)
    preferencia = opcoes.find((o) => o === salvo) ?? 'auto'
  } catch {
    /* A sessão continua sem armazenamento local. */
  }
  const automatico = usaToque(
    'auto',
    navigator.userAgent,
    navigator.platform,
    navigator.maxTouchPoints,
    matchMedia('(pointer: coarse) and (hover: none)').matches,
  )
  function aplicar() {
    container.dataset.toque = String(preferencia === 'auto' ? automatico : preferencia === 'toque')
  }
  aplicar()
  return {
    get preferencia() {
      return preferencia
    },
    mudar(valor?: string) {
      const nova = opcoes.find((o) => o === valor)
      if (!nova || nova === preferencia) return
      preferencia = nova
      aplicar()
      try {
        localStorage.setItem(chave, nova)
      } catch {
        /* Só neste acesso. */
      }
    },
  }
}
