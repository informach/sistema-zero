import { test, mock, expect } from 'bun:test'
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import published from './certificado-frustracoes.published-config.json'
mock.module('server-only', () => ({}))
const { renderCertificatePdf } = await import('../../packages/member-shell/src/server/certificate-pdf')

test('PDF com configuração publicada e imagens reais, sem emissão', async () => {
  const assets = []
  for (const url of [published.config.baseImageUrl, ...published.config.signatures.map(signature => signature.imageUrl)]) {
    const response = await fetch(url)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('image/')
    const bytes = await response.bytes()
    expect(bytes.length).toBeGreaterThan(1000)
    assets.push({ url, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
  }
  const config = {
    ...published.config,
    kind: 'certificate' as const,
    signatures: published.config.signatures.map(signature => ({
      ...signature,
      role: signature.role === 'company' ? 'company' as const : 'instructor' as const,
    })),
  }
  const bytes = await renderCertificatePdf({
    certificate: published.certificate,
    config,
    verifyUrl: 'https://kids.sistemazero.com.br/validar/' + published.certificate.id,
  })
  expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe('%PDF-')
  await mkdir('output/pdf', { recursive: true })
  await Bun.write('output/pdf/certificado-frustracoes-previa.pdf', bytes)
  await Bun.write('output/pdf/composicao.json', JSON.stringify({
    ...published,
    assets,
    mode: 'Actual published configuration and public CDN images; synthetic learner; no issuance or course mutation',
  }, null, 2))
})
