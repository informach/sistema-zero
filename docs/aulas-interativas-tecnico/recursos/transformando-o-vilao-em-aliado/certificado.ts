/** Prévia local sem validade. Executar isoladamente com bun test ./caminho/certificado.ts. */
import { mock, test } from 'bun:test'
import { resolve } from 'node:path'

mock.module('server-only', () => ({}))
mock.module('node:dns/promises', () => ({
  lookup: async () => [{ address: '93.184.216.34', family: 4 }],
}))
const { renderCertificatePdf } = await import(
  '../../../../packages/member-shell/src/server/certificate-pdf'
)
const slug = 'transformando-o-vilao-em-aliado'
const dir = resolve(import.meta.dir, '../../../aulas-interativas/pais', slug)
const { blocks } = await Bun.file(resolve(dir, `${slug}-aula-10.manifesto.json`)).json()
const config = blocks.find((b: { key: string }) => b.key === 'certificado').content
const image = await Bun.file(resolve(import.meta.dir, 'certificado.png')).bytes()
const local = 'https://cdn.sistemazero.test/certificado.png'
test('prévia do certificado com a arte local', async () => {
  const original = globalThis.fetch
  try {
    globalThis.fetch = mock(async (url: URL | string) => {
      if (String(url) !== local) throw new Error('Apenas a arte do acervo é aceita.')
      return new Response(image, { headers: { 'Content-Type': 'image/png' } })
    }) as unknown as typeof fetch
    const bytes = await renderCertificatePdf({
      certificate: {
        id: '11111111-1111-1111-1111-111111111111',
        serial: 'MODELO',
        studentName: 'MODELO SEM VALIDADE',
        workloadHours: 2,
        courseTitle: 'Transformando o vilão em aliado',
        courseRef: slug,
        completedAt: '2026-12-27T15:00:00Z',
        issuedAt: '2026-12-27T15:00:00Z',
        revokedAt: null,
      },
      config: {
        ...config,
        baseImageUrl: local,
        signatures: config.signatures.map(
          ({ name, role, credentials }: { name: string; role: string; credentials?: string }) => ({
            name,
            role,
            credentials,
          }),
        ),
      },
      verifyUrl: '',
    })
    if (bytes.length < 50000) throw new Error('A imagem base não entrou na prévia.')
    await Bun.write(resolve(dir, 'certificado-modelo.pdf'), bytes)
  } finally {
    globalThis.fetch = original
  }
})
