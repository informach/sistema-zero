import { test, mock, expect } from 'bun:test'
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
mock.module('server-only', () => ({}))
const { renderCertificatePdf } = await import('../../packages/member-shell/src/server/certificate-pdf')
const base = new URL('./certificado-frustracoes-assets/', import.meta.url)
const fixtureImages = new Map([
  ['https://cdn.sistemazero.com.br/__qa/frustracoes-fundo.png', { path: 'fundo.png', hash: '37996e52df6f753b31ee2b0dc9a0b11cb1269abfa5bd1f9f49456822aa6000cc' }],
  ['https://cdn.sistemazero.com.br/__qa/frustracoes-vivianne.png', { path: 'vivianne.png', hash: 'f64d993b3ec484ea1a919f3b96312385891393697630beea7d311d8562dc4242' }],
])
test('composição real com os PNGs originais da usuária, sem emitir certificado', async () => {
  const originalFetch = globalThis.fetch
  const served = new Set()
  globalThis.fetch = new Proxy(originalFetch, {
    apply(target, self, args) {
      const url = String(args[0] instanceof Request ? args[0].url : args[0])
      const asset = fixtureImages.get(url)
      if (!asset) return Reflect.apply(target, self, args)
      return (async () => {
        const bytes = await Bun.file(new URL(asset.path, base)).bytes()
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(asset.hash)
        served.add(url)
        return new Response(bytes, { status: 200, headers: { 'content-type': 'image/png' } })
      })()
    },
  })
  try {
    const certificate = {
      id: '00000000-0000-4000-8000-000000000000',
      serial: 'PREVIA-SEM-VALIDADE',
      studentName: 'EXEMPLO - SEM VALIDADE',
      courseTitle: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
      courseRef: 'como-ajudar-seu-filho-autista-nas-frustracoes',
      completedAt: '2026-11-30T15:00:00.000Z',
      issuedAt: '2026-11-30T15:00:00.000Z',
      revokedAt: null,
      workloadHours: 1,
    }
    const config = {
      kind: 'certificate' as const,
      title: 'Certificado de conclusão',
      introLine: 'Certificamos que',
      coursePhrase: 'concluiu o curso Como ajudar seu filho autista a lidar com frustrações e evitar crises',
      bodyText: 'Conheceu como entender a crise como comunicação e o que fazer antes, durante e depois dela.',
      accentColor: '#38204e',
      baseImageUrl: 'https://cdn.sistemazero.com.br/__qa/frustracoes-fundo.png',
      signatures: [
        { name: 'Helena Oliveira', role: 'company' as const, imageUrl: 'https://cdn.sistemazero.com.br/admin/course-publication/13db18d1b9dee4439582e89c91eef47bf9c6d40804f67ab4ab038158bc7d7335/file.webp' },
        { name: 'Vivianne Lima C. Moura', role: 'instructor' as const, credentials: 'Psicóloga Infantil / Neuropsicóloga\nCRP-04/19096', imageUrl: 'https://cdn.sistemazero.com.br/__qa/frustracoes-vivianne.png' },
      ],
    }
    const bytes = await renderCertificatePdf({ certificate, config, verifyUrl: 'https://kids.sistemazero.com.br/validar/' + certificate.id })
    expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe('%PDF-')
    expect(served.size).toBe(2)
    await mkdir('output/pdf', { recursive: true })
    await Bun.write('output/pdf/certificado-frustracoes-previa.pdf', bytes)
    await Bun.write('output/pdf/composicao.json', JSON.stringify({ certificate, config, mode: 'composition preview only; original PNG fixtures, real Helena remote asset; no issuance or course mutation', source: '51b0729f318c9786701c3cb8e992974ab4472648' }, null, 2))
  } finally {
    globalThis.fetch = originalFetch
  }
})
