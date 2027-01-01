import { pageSessionId } from './session-fetch'

export function demoResumeUrl(demos: string, revisionId: string, variantId: string | null) {
  const query = new URLSearchParams({ resume: revisionId })
  if (variantId) query.set('variantId', variantId)
  return `${demos}?${query}`
}

type DemoScript = HTMLScriptElement & {
  takeRead?: (
    target: string,
    viewer: string,
    session: string | null,
    signal: AbortSignal,
  ) => Promise<Response | null> | undefined
}

export function takeDocumentRead(url: string, viewerId: string, signal: AbortSignal) {
  if (typeof document === 'undefined') return
  const script = document.querySelector<DemoScript>('script[data-sz-demo]')
  return script?.takeRead?.(url, viewerId, pageSessionId(), signal)
}
