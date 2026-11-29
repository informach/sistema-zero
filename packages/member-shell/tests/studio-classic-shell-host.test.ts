import { describe, expect, it } from 'bun:test'
import { buildClassicShellPage } from '@sistemazero/core/studio/classic-shell'
import {
  classicShellHostHeaders,
  classicShellHostResponse,
  classicShellUrlForHost,
} from '../src/lib/studio-classic-shell-host'

// WebKit impede Element.focus em casca de outro domínio sem interação anterior.
// A casca canônica continua única; só sua entrega precisa estar na origem do host.
describe('a origem da casca acompanha as capacidades do navegador', () => {
  const env = {
    STUDIO_CLASSIC_SHELL_ENABLED: '1',
    STUDIO_PRO_RUNTIME_URL: 'https://runtime.example.test',
  }
  const webkits = [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.6 Safari/605.1.15',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 CriOS/140.0.0.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 FxiOS/142.0 Mobile/15E148 Safari/605.1.15',
  ]
  for (const userAgent of webkits) {
    it('WebKit recebe a página fixa na origem do host: ' + userAgent, () => {
      expect(classicShellUrlForHost(env, userAgent)).toBe('/v1/classic-shell/1.html')
      expect(
        classicShellUrlForHost({ ...env, STUDIO_CLASSIC_SHELL_ENABLED: '0' }, userAgent),
      ).toBeNull()
      expect(classicShellUrlForHost({ STUDIO_CLASSIC_SHELL_ENABLED: '1' }, userAgent)).toBeNull()
    })
  }
  for (const userAgent of [
    '',
    'Mozilla/5.0 AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36',
    'Mozilla/5.0 AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0',
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 Gecko/20100101 Firefox/142.0',
  ]) {
    it('Chromium/Firefox e agente desconhecido conservam o outro site: ' + userAgent, () => {
      expect(classicShellUrlForHost(env, userAgent)).toBe(
        'https://runtime.example.test/v1/classic-shell/1.html',
      )
    })
  }
})

describe('entrega local da mesma casca canônica', () => {
  const env = {
    STUDIO_CLASSIC_SHELL_ENABLED: '1',
    STUDIO_PRO_RUNTIME_URL: 'https://runtime.example.test',
  }
  const address = 'https://kids.example.test/v1/classic-shell/1.html'
  it('GET devolve os bytes do Core e HEAD não devolve documento', async () => {
    const get = classicShellHostResponse(new Request(address), env)
    expect(get.status).toBe(200)
    expect(await get.text()).toBe(buildClassicShellPage(['https://kids.example.test']))
    expect(get.headers.get('content-security-policy')).toBe("frame-ancestors 'self'")
    expect(get.headers.get('x-frame-options')).toBe('SAMEORIGIN')
    expect(get.headers.get('set-cookie')).toBeNull()
    const head = classicShellHostResponse(new Request(address, { method: 'HEAD' }), env)
    expect(head.status).toBe(200)
    expect(await head.text()).toBe('')
    expect(Object.fromEntries(head.headers)).toEqual(classicShellHostHeaders())
  })
  it('resolve o TLS do Railway e mantém a origem pública exata na ponte', async () => {
    const request = new Request('http://localhost:8080/v1/classic-shell/1.html', {
      headers: { 'x-forwarded-host': 'kids.example.test', 'x-forwarded-proto': 'https' },
    })
    expect(await classicShellHostResponse(request, env).text()).toBe(
      buildClassicShellPage(['https://kids.example.test']),
    )
  })
  it('desligada ou sem runtime válido, responde 404', () => {
    for (const config of [
      {},
      { ...env, STUDIO_CLASSIC_SHELL_ENABLED: '0' },
      { ...env, STUDIO_PRO_RUNTIME_URL: 'http://inseguro.test' },
    ])
      expect(classicShellHostResponse(new Request(address), config).status).toBe(404)
  })
  it('não executa mutações nem aceita outro caminho', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      const response = classicShellHostResponse(new Request(address, { method }), env)
      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('GET, HEAD')
    }
    expect(classicShellHostResponse(new Request(address + '/outra'), env).status).toBe(404)
  })
  it('recusa origem ambígua, caminho/credencial no host e protocolo inválido', () => {
    const invalidOrigins: Record<string, string>[] = [
      { 'x-forwarded-host': 'kids.example.test, outra.test' },
      { 'x-forwarded-host': 'kids.example.test/caminho' },
      { 'x-forwarded-host': 'u:p@kids.example.test' },
      { 'x-forwarded-proto': 'javascript' },
    ]
    for (const headers of invalidOrigins)
      expect(classicShellHostResponse(new Request(address, { headers }), env).status).toBe(400)
  })
})
