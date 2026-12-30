// Só na abertura do documento. Durante um deploy o servidor novo pode já
// não ter os scripts do HTML anterior. Repetir o render usaria a mesma URL.
const rota = /^\/(?:bibliotecas|trilhas\/[a-f0-9-]{36}\/biblioteca)\/[a-f0-9-]{36}\/?$/i
const chave = 'sz:kids:mapa:ultima-atualizacao'

export function recuperarMapa(janela: Window, edicao = process.env.NEXT_PUBLIC_EDICAO_MAPAS) {
  try {
    const { location, performance, navigator } = janela
    if (
      !edicao ||
      !rota.test(location.pathname) ||
      location.search ||
      !navigator.onLine ||
      navigator.userActivation?.hasBeenActive ||
      performance.now() > 15_000 ||
      performance.getEntriesByType('navigation')[0]?.name !== location.href
    )
      return false
    const recursos = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const ausente = recursos.some((r) => {
      if (r.responseStatus !== 404 || (r.initiatorType !== 'script' && r.initiatorType !== 'link'))
        return false
      const url = new URL(r.name)
      return (
        url.origin === location.origin &&
        url.pathname.startsWith('/_next/static/chunks/') &&
        /\.(js|css)$/.test(url.pathname) &&
        url.searchParams.get('dpl') === edicao
      )
    })
    if (!ausente) return false
    // Um limite por aba, mesmo se mais de uma versão entrar em sequência.
    // Não guardar o endereço da biblioteca nem os dados da sessão.
    const agora = Date.now()
    if (agora - Number(janela.sessionStorage.getItem(chave)) < 60_000) return false
    janela.sessionStorage.setItem(chave, String(agora))
    location.reload()
    return true
  } catch {
    // Sem medição ou armazenamento disponível, manter a recuperação manual.
    return false
  }
}
