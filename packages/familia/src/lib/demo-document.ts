// Texto constante. Nenhum dado da conta ou da URL é interpolado no código.
// O parser do documento começa só a leitura. Em navegações internas, o React
// não executa este script e o cliente segue com seu GET normal.
export const demoDocumentRead = `(() => {
  const node = document.currentScript
  const session = document.querySelector('meta[name="sz-session"]')?.content
  if (!node || !session || document.prerendering || document.hidden) return
  const { url, viewer } = node.dataset
  if (!viewer || !url?.startsWith('/api/familia/children/')) return
  const controller = new AbortController()
  const events = new AbortController()
  const { signal } = controller
  const cancel = () => {
    delete node.takeRead
    clearTimeout(timer)
    events.abort()
    controller.abort()
  }
  const timer = setTimeout(cancel, 3000)
  window.addEventListener('pagehide', cancel, { signal: events.signal })
  window.addEventListener('sz:session-changed', cancel, { signal: events.signal })
  window.addEventListener('storage', e => {
    if (!e.key || e.key === 'sz:familia:session-change') cancel()
  }, { signal: events.signal })
  const started = performance.now()
  const read = fetch(url, {
    method: 'GET', cache: 'no-store', mode: 'same-origin', signal,
    headers: { 'content-type': 'application/json', 'x-sz-session': session, 'x-sz-viewer': viewer }
  }).catch(() => null)
  node.takeRead = (target, account, current, active) => {
    delete node.takeRead
    if (target !== url || viewer !== account || current !== session ||
        active.aborted || performance.now() - started >= 3000) {
      cancel()
      return
    }
    clearTimeout(timer)
    events.abort()
    active.addEventListener('abort', cancel, { once: true })
    return read
  }
})()`
