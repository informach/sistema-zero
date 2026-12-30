import { expect, test } from 'bun:test'
import { recuperarMapa } from '../src/lib/recuperar-mapa'

const id = 'de47423e-ac05-4408-bd16-a72855d54e59'
const origin = 'https://kids.test'
const versao = 'a'.repeat(40)
const script = `${origin}/_next/static/chunks/biblioteca.js?dpl=${versao}`

function pagina(pathname = `/bibliotecas/${id}`) {
  const href = origin + pathname
  let n = 0
  const falha = { name: script, initiatorType: 'script', responseStatus: 404 }
  const navegacao = { name: href }
  const cache = new Map<string, string>()
  const dados = {
    location: { href, pathname, origin, search: '', reload: () => n++ },
    navigator: { onLine: true, userActivation: { hasBeenActive: false } },
    performance: {
      now: () => 4000,
      getEntriesByType: (tipo: string) => (tipo === 'navigation' ? [navegacao] : [falha]),
    },
    sessionStorage: {
      getItem: (k: string) => cache.get(k) ?? null,
      setItem: (k: string, v: string) => cache.set(k, v),
    },
  }
  return {
    dados,
    falha,
    navegacao,
    tentar: () =>
      recuperarMapa(dados as unknown as Window, versao, [falha as PerformanceResourceTiming]),
    vezes: () => n,
  }
}

test('atualiza uma vez ao faltar o script do mapa, direto e pela trilha', () => {
  for (const path of [`/bibliotecas/${id}`, `/trilhas/${id}/biblioteca/${id}`]) {
    const p = pagina(path)
    expect(p.tentar()).toBe(true)
    expect(p.tentar()).toBe(false)
    expect(p.vezes()).toBe(1)
  }
})
test('erros de API, rede, outros documentos e telas em uso não recarregam', () => {
  for (const alterar of [
    (p: ReturnType<typeof pagina>) => {
      p.falha.responseStatus = 503
    },
    (p: ReturnType<typeof pagina>) => {
      p.falha.name = `${origin}/api/bibliotecas/acervo`
    },
    (p: ReturnType<typeof pagina>) => {
      p.falha.name = script.replace(origin, 'https://outra.test')
    },
    (p: ReturnType<typeof pagina>) => {
      p.falha.name = script.replace(versao, 'anterior')
    },
    (p: ReturnType<typeof pagina>) => {
      p.dados.location.search = '?jogo=1'
    },
    (p: ReturnType<typeof pagina>) => {
      p.dados.navigator.userActivation.hasBeenActive = true
    },
    (p: ReturnType<typeof pagina>) => {
      p.dados.navigator.onLine = false
    },
    (p: ReturnType<typeof pagina>) => {
      p.navegacao.name = `${origin}/trilhas`
    },
    (p: ReturnType<typeof pagina>) => {
      p.dados.performance.now = () => 16000
    },
    (p: ReturnType<typeof pagina>) => {
      p.dados.sessionStorage.getItem = () => {
        throw Error('indisponível')
      }
    },
  ]) {
    const p = pagina()
    alterar(p)
    expect(p.tentar()).toBe(false)
    expect(p.vezes()).toBe(0)
  }
  expect(pagina('/estudio').tentar()).toBe(false)
})
