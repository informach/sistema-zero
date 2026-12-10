import { describe, expect, mock, test } from 'bun:test'
import { inflateSync } from 'node:zlib'
import { PDFDocument } from '@cantoo/pdf-lib'
import sharp from 'sharp'
import { certificateReadReceipt } from './support/certificate-read-fixture'

// `server-only` lança fora do React Server — neutraliza para testar o renderizador puro.
mock.module('server-only', () => ({}))

// DNS é stubado: os testes usam hosts não-resolvíveis (`.test`) com fetch mockado; sem isto a
// checagem anti-DNS-rebinding (`resolvesToPublicAddress`) barraria a imagem. `dnsAddresses` é
// mutável p/ o teste de rebinding (hostname público resolvendo p/ IP privado). O teste de
// redirect a host privado segue passando (o salto privado é IP LITERAL, barrado sincronamente
// por `isSafeRemoteUrl` antes de qualquer resolução).
let dnsAddresses: { address: string; family: number }[] = [{ address: '93.184.216.34', family: 4 }]
mock.module('node:dns/promises', () => ({
  lookup: async () => dnsAddresses,
}))

const { renderCertificatePdf } = await import('../src/server/certificate-pdf')

const CERT = {
  id: '11111111-1111-1111-1111-111111111111',
  serial: 'SZ-2026-ABCDEFGH',
  studentName: 'Maria Silva',
  courseTitle: 'Curso de Lógica',
  courseRef: 'curso-logica',
  completedAt: '2026-06-23T00:00:00.000Z',
  issuedAt: '2026-06-23T00:00:00.000Z',
  revokedAt: null,
}

function pdfHeader(bytes: Uint8Array): string {
  return Buffer.from(bytes.slice(0, 5)).toString('latin1')
}

/**
 * O texto desenhado, para conferir O QUE o certificado diz. O pdf-lib comprime cada fluxo de
 * conteúdo (FlateDecode) e escreve o texto das fontes padrão como hexadecimal WinAnsi
 * (`<…> Tj`); por isso a busca é pelo hexadecimal da frase.
 */
function textoDesenhado(bytes: Uint8Array): string {
  const bruto = Buffer.from(bytes).toString('latin1')
  let texto = ''
  for (const fluxo of bruto.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    try {
      texto += inflateSync(Buffer.from(fluxo[1] ?? '', 'latin1')).toString('latin1')
    } catch {
      // Fluxo que não é Flate (imagem, por exemplo): não tem texto.
    }
  }
  return texto.toLowerCase()
}
const hex = (frase: string) => Buffer.from(frase, 'latin1').toString('hex')

describe('renderCertificatePdf', () => {
  test('gera um PDF válido com QR (config + verifyUrl)', async () => {
    const bytes = await renderCertificatePdf({
      certificate: CERT,
      config: { issuerName: 'Equipe Sistema Zero', accentColor: '#0891B2', message: 'Parabéns!' },
      verifyUrl: 'https://comunidade.sistemazero.com.br/validar/abc',
    })
    expect(pdfHeader(bytes)).toBe('%PDF-')
    // QR + texto + moldura → bem acima do PDF vazio.
    expect(bytes.byteLength).toBeGreaterThan(2000)
  })

  test('sem imagem base: a frase do curso no lugar da linha genérica, e o parágrafo sai (06/10/2026)', async () => {
    // O PDF dizia "concluiu" duas vezes ("concluiu com êxito o curso / Cadê Todo Mundo? /
    // concluiu Cadê Todo Mundo?") e não imprimia o parágrafo do que a criança programou.
    const bytes = await renderCertificatePdf({
      certificate: CERT,
      config: {
        title: 'Certificado de Criador',
        introLine: 'Certificamos que',
        coursePhrase: 'completou o curso Cadê Todo Mundo?',
        bodyText: 'Programou o toque que revela os personagens e a contagem dos achados.',
      },
      verifyUrl: '',
    })
    const texto = textoDesenhado(bytes)
    // Anti-vácuo: a extração acha o nome, então a ausência abaixo quer dizer alguma coisa.
    expect(texto).toContain(hex('Maria Silva'))
    expect(texto).toContain(hex('CERTIFICADO DE CRIADOR'))
    expect(texto).toContain(hex('completou o curso Cad'))
    expect(texto).not.toContain(hex('concluiu'))
    expect(texto).not.toContain(hex('Curso de L'))
    expect(texto).toContain(hex('Programou o toque'))
  })

  test('sem imagem base e sem frase: a linha genérica com o título, sem "o aluno"', async () => {
    const texto = textoDesenhado(
      await renderCertificatePdf({ certificate: CERT, config: {}, verifyUrl: '' }),
    )
    expect(texto).toContain(hex('Certificamos que'))
    expect(texto).not.toContain(hex('o aluno'))
    expect(texto).toContain(hex('concluiu com '))
    expect(texto).toContain(hex('Curso de L'))
  })

  test('tolera config vazia e verifyUrl vazio (sem QR)', async () => {
    const bytes = await renderCertificatePdf({ certificate: CERT, config: {}, verifyUrl: '' })
    expect(pdfHeader(bytes)).toBe('%PDF-')
  })

  test('cor de destaque inválida não quebra (cai no padrão)', async () => {
    const bytes = await renderCertificatePdf({
      certificate: CERT,
      config: { accentColor: 'roxo' },
      verifyUrl: 'https://x/validar/abc',
    })
    expect(pdfHeader(bytes)).toBe('%PDF-')
  })

  test('embute imagem base WebP do uploader do admin no layout overlay', async () => {
    const webp = await sharp({
      create: {
        width: 1600,
        height: 900,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .webp()
      .toBuffer()
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(async () => {
      return new Response(new Uint8Array(webp), { headers: { 'content-type': 'image/webp' } })
    }) as unknown as typeof fetch

    try {
      const bytes = await renderCertificatePdf({
        certificate: CERT,
        config: {
          baseImageUrl: 'https://cdn.sistemazero.test/certificado.webp',
          introLine: 'Certificamos que o aluno',
          coursePhrase: 'concluiu o curso',
          bodyText: 'Criou um projeto e praticou lógica de programação.',
        },
        verifyUrl: '',
      })
      const pdf = await PDFDocument.load(bytes)
      const { width, height } = pdf.getPage(0).getSize()
      expect(Math.round(width)).toBe(842)
      expect(Math.round(height)).toBe(474)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  test('não embute imagem cujo hostname RESOLVE p/ IP privado (anti DNS rebinding)', async () => {
    const fetchMock = mock(async () => new Response(new Uint8Array([0x89, 0x50]), { status: 200 }))
    const originalFetch = globalThis.fetch
    globalThis.fetch = fetchMock as unknown as typeof fetch
    dnsAddresses = [{ address: '169.254.169.254', family: 4 }] // metadados de nuvem
    try {
      const bytes = await renderCertificatePdf({
        certificate: CERT,
        config: { baseImageUrl: 'https://rebind.sistemazero.test/certificado.png' },
        verifyUrl: '',
      })
      // Imagem barrada ANTES do fetch → cai no layout "marca" (A4 retrato 595pt), não no overlay.
      const pdf = await PDFDocument.load(bytes)
      expect(Math.round(pdf.getPage(0).getSize().height)).toBe(595)
      expect(fetchMock).not.toHaveBeenCalled()
    } finally {
      globalThis.fetch = originalFetch
      dnsAddresses = [{ address: '93.184.216.34', family: 4 }]
    }
  })

  test('barra IPv4-mapeado em IPv6 hex (::ffff:169.254.169.254 dos metadados)', async () => {
    // O `new URL` normaliza `::ffff:169.254.169.254` p/ `::ffff:a9fe:a9fe` (hex,
    // sem ponto): o guard precisa reconstruir o IPv4 dos hextets, senão escapava.
    const fetchMock = mock(async () => new Response(new Uint8Array([0x89, 0x50]), { status: 200 }))
    const originalFetch = globalThis.fetch
    globalThis.fetch = fetchMock as unknown as typeof fetch
    try {
      const bytes = await renderCertificatePdf({
        certificate: CERT,
        config: { baseImageUrl: 'http://[::ffff:169.254.169.254]/latest/meta-data/' },
        verifyUrl: '',
      })
      // Barrada sincronamente (antes do fetch) → cai no layout "marca" A4 retrato 595pt.
      const pdf = await PDFDocument.load(bytes)
      expect(Math.round(pdf.getPage(0).getSize().height)).toBe(595)
      expect(fetchMock).not.toHaveBeenCalled()
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  test('não segue redirect de imagem para host privado', async () => {
    const fetchMock = mock(async () => {
      return new Response(null, {
        status: 302,
        headers: { location: 'http://169.254.169.254/latest/meta-data' },
      })
    })
    const originalFetch = globalThis.fetch
    globalThis.fetch = fetchMock as unknown as typeof fetch

    try {
      const bytes = await renderCertificatePdf({
        certificate: CERT,
        config: { baseImageUrl: 'https://cdn.sistemazero.test/certificado.png' },
        verifyUrl: '',
      })
      expect(pdfHeader(bytes)).toBe('%PDF-')
      expect(fetchMock).toHaveBeenCalledTimes(1)
      const firstCall = fetchMock.mock.calls[0] as unknown as [unknown, RequestInit] | undefined
      expect(firstCall?.[1]).toMatchObject({ redirect: 'manual' })
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})

/**
 * O que o certificado precisa para ser aceito no abatimento de horas (30/11/2026, decisão da
 * dona): carga horária na linha da data, o nome do curso em negrito, a empresa (razão social e
 * CNPJ) embaixo da assinatura da empresa e a formação embaixo da do ministrante.
 */
describe('carga horária, empresa e ministrante (v3)', () => {
  const SIGNATURES = [
    { name: 'Helena Oliveira', role: 'company' as const },
    {
      name: 'Vivianne Lima C. Moura',
      role: 'instructor' as const,
      credentials: 'Psicóloga Infantil / Neuropsicóloga\nCRP-04/19096',
    },
  ]

  async function comImagemBase(config: Record<string, unknown>, workloadHours?: number | null) {
    const webp = await sharp({
      create: { width: 1600, height: 1131, channels: 4, background: '#ffffff' },
    })
      .webp()
      .toBuffer()
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock(
      async () => new Response(new Uint8Array(webp), { headers: { 'content-type': 'image/webp' } }),
    ) as unknown as typeof fetch
    try {
      return textoDesenhado(
        await renderCertificatePdf({
          certificate: { ...CERT, workloadHours },
          config: { baseImageUrl: 'https://cdn.sistemazero.test/certificado.webp', ...config },
          verifyUrl: '',
        }),
      )
    } finally {
      globalThis.fetch = originalFetch
    }
  }

  test('com imagem base: a carga na linha da data, a empresa e o ministrante embaixo dos nomes', async () => {
    const texto = await comImagemBase(
      { coursePhrase: 'concluiu o curso Curso de Lógica', signatures: SIGNATURES },
      2,
    )
    expect(texto).toContain(hex('Concluído em 22/06/2026 · Carga horária de 2 horas'))
    expect(texto).toContain(hex('Pela Informach'))
    expect(texto).toContain(hex('CNPJ 43.588.758/0001-03'))
    expect(texto).toContain(hex('Ministrante · Psicóloga Infantil / Neuropsicóloga'))
    expect(texto).toContain(hex('CRP-04/19096'))
    // O nome do curso sai num pedaço à parte (em negrito), separado de "concluiu o curso ".
    expect(texto).toContain(hex('concluiu o curso '))
    expect(texto).toContain(hex('Curso de Lógica'))
    expect(texto).not.toContain(hex('concluiu o curso Curso de L'))
  })

  test('1 hora no singular; sem carga, a linha da data fica como antes', async () => {
    expect(await comImagemBase({}, 1)).toContain(hex('Carga horária de 1 hora'))
    const sem = await comImagemBase({}, null)
    expect(sem).toContain(hex('Concluído em 22/06/2026'))
    expect(sem).not.toContain(hex('Carga hor'))
  })

  test('assinatura sem papel continua só com o nome (o certificado de sempre)', async () => {
    const texto = await comImagemBase({ signatures: [{ name: 'Helena Oliveira' }] }, 2)
    expect(texto).toContain(hex('Helena Oliveira'))
    expect(texto).not.toContain(hex('Pela Informach'))
    expect(texto).not.toContain(hex('Ministrante'))
  })

  test('sem imagem base: carga na linha do "Emitido em" e a empresa embaixo do nome', async () => {
    const texto = textoDesenhado(
      await renderCertificatePdf({
        certificate: { ...CERT, workloadHours: 4 },
        config: { signatures: [{ name: 'Helena Oliveira', role: 'company' }] },
        verifyUrl: '',
      }),
    )
    expect(texto).toContain(hex('Emitido em 22/06/2026 · Carga horária de 4 horas'))
    expect(texto).toContain(hex('Pela Informach'))
    expect(texto).toContain(hex('CNPJ 43.588.758/0001-03'))
  })

  test('formação longa encolhe até caber na coluna e sai inteira (full review)', async () => {
    const { fitCaptionSize } = await import('../src/server/certificate-pdf')
    const { PDFDocument: Doc, StandardFonts } = await import('@cantoo/pdf-lib')
    const font = await (await Doc.create()).embedFont(StandardFonts.Helvetica)
    // A régua do core aceita até 60 caracteres por linha (mais o "Ministrante · " na frente).
    const longa = `Ministrante · ${'Especialista em Análise do Comportamento Aplicada pela PUC'.padEnd(60, '.')}`
    const size = fitCaptionSize(font, longa, 7.5, 232)
    expect(size).toBeLessThan(7.5)
    expect(font.widthOfTextAtSize(longa, size)).toBeLessThanOrEqual(232)
    // Linha curta fica no tamanho de sempre.
    expect(fitCaptionSize(font, 'CRP-04/19096', 7.5, 232)).toBe(7.5)

    const texto = await comImagemBase(
      {
        signatures: [
          SIGNATURES[0],
          {
            name: 'Vivianne',
            role: 'instructor',
            credentials: longa.replace('Ministrante · ', ''),
          },
        ],
      },
      2,
    )
    expect(texto).toContain(hex('Especialista em An'))
  })

  test('a frase do curso em pedaços: o nome do curso em negrito, a frase inteira sem ele', async () => {
    const { coursePhraseParts, completionLine } = await import('../src/server/certificate-pdf')
    expect(coursePhraseParts('concluiu o curso Lógica', 'Lógica')).toEqual([
      { text: 'concluiu o curso ', bold: false },
      { text: 'Lógica', bold: true },
    ])
    expect(coursePhraseParts('completou a trilha', 'Lógica')).toEqual([
      { text: 'completou a trilha', bold: false },
    ])
    expect(completionLine('2026-06-23T00:00:00.000Z', 12)).toBe(
      'Concluído em 22/06/2026 · Carga horária de 12 horas',
    )
    expect(completionLine('2026-06-23T00:00:00.000Z')).toBe('Concluído em 22/06/2026')
  })
})

/**
 * O PDF emitido fica guardado no R2 e todo download serve o guardado. Sem a versão do desenho na
 * chave, o conserto do "concluiu" duplicado (06/10/2026) só valia para emissões novas: quem já
 * tinha o certificado baixava o PDF velho para sempre.
 */
describe('a chave do PDF guardado leva a versão do desenho', () => {
  test('certificates/<id>.v<versão>.<impressão>.pdf, e a versão já passou da 2 (30/11/2026)', async () => {
    const { CERTIFICATE_LAYOUT_VERSION, certificatePdfKey } = await import(
      '../src/routes/certificate'
    )
    expect(CERTIFICATE_LAYOUT_VERSION).toBeGreaterThanOrEqual(3)
    const key = certificatePdfKey(CERT.id, { workloadHours: 2, config: {}, verifyBase: '' })
    expect(key).toMatch(
      new RegExp(`^certificates/${CERT.id}\\.v${CERTIFICATE_LAYOUT_VERSION}\\.[0-9a-f]{16}\\.pdf$`),
    )
    // As chaves da v1 e da v2 não podem voltar a ser servidas.
    expect(key).not.toBe(`certificates/${CERT.id}.pdf`)
    expect(key).not.toBe(`certificates/${CERT.id}.v2.pdf`)
  })

  test('a carga horária e a config do bloco mudam a chave (o PDF guardado é refeito)', async () => {
    const { certificatePdfKey } = await import('../src/routes/certificate')
    const base = certificatePdfKey(CERT.id, { workloadHours: 2, config: {}, verifyBase: '' })
    expect(certificatePdfKey(CERT.id, { workloadHours: 2, config: {}, verifyBase: '' })).toBe(base)
    expect(certificatePdfKey(CERT.id, { workloadHours: 3, config: {}, verifyBase: '' })).not.toBe(
      base,
    )
    expect(
      certificatePdfKey(CERT.id, {
        workloadHours: 2,
        config: { signatures: [{ name: 'Vivianne', role: 'instructor' }] },
        verifyBase: '',
      }),
    ).not.toBe(base)
  })

  // Revisão da A4: o PDF guardado no R2 privado é o mesmo para o Família e o Escola. Sem a base da
  // verificação na chave, o PDF montado sem o QR (app sem `APP_PUBLIC_URL`) era servido depois a
  // quem tinha a base, para sempre.
  test('a base da verificação (o QR) muda a chave: o PDF sem QR nunca serve o pedido com QR', async () => {
    const { certificatePdfKey } = await import('../src/routes/certificate')
    const semQr = certificatePdfKey(CERT.id, { workloadHours: 2, config: {}, verifyBase: '' })
    const comQr = certificatePdfKey(CERT.id, {
      workloadHours: 2,
      config: {},
      verifyBase: 'https://familia.example',
    })
    expect(comQr).not.toBe(semQr)
    expect(
      certificatePdfKey(CERT.id, {
        workloadHours: 2,
        config: {},
        verifyBase: 'https://outra.example',
      }),
    ).not.toBe(comQr)
  })

  test('a rota monta o PDF com o QR da base configurada, na chave dessa base', async () => {
    const { createCertificateRoutes, certificatePdfKey } = await import('../src/routes/certificate')
    const guardado = new Map<string, Uint8Array<ArrayBuffer>>()
    const storage = {
      head: async (key: string) => {
        const bytes = guardado.get(key)
        return bytes
          ? { contentType: 'application/pdf', contentLength: bytes.length, etag: null }
          : null
      },
      get: async (key: string) => {
        const bytes = guardado.get(key)
        if (!bytes) throw new Error('Artefato não preparado no armazenamento do teste.')
        return {
          body: new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(bytes)
              controller.close()
            },
          }),
          contentType: 'application/pdf',
          contentLength: bytes.length,
        }
      },
      put: async ({ key, body }: { key: string; body: Buffer | Uint8Array }) => {
        guardado.set(key, new Uint8Array(body))
      },
    }
    const unused = async (): Promise<never> => {
      throw new Error('Operação não prevista nesta prova de PDF.')
    }
    const members: Parameters<typeof createCertificateRoutes>[0]['members'] = {
      getCertificateState: unused,
      validateCertificate: unused,
      listOwnCertificates: unused,
      exportOwnCertificate: unused,
      issueCertificate: async () => ({
        status: 200,
        body: { certificate: CERT, config: {}, readReceipt: certificateReadReceipt() },
      }),
    }
    const ctx = { params: Promise.resolve({ lessonId: 'aula', blockId: 'bloco' }) }
    const baixar = async (verifyBase: string) =>
      new Uint8Array(
        await (
          await createCertificateRoutes({
            members,
            session: { getSession: async () => null },
            storage,
            verifyBase: () => verifyBase,
          }).certificateIssue.POST(new Request('http://x/c'), ctx)
        ).arrayBuffer(),
      )
    // Primeiro um app sem a base (o PDF sem QR fica guardado), depois um com a base.
    const semQr = await baixar('')
    const comQr = await baixar('https://familia.example/')
    expect(guardado.has(certificatePdfKey(CERT.id, { config: {}, verifyBase: '' }))).toBe(true)
    expect(
      guardado.has(
        certificatePdfKey(CERT.id, { config: {}, verifyBase: 'https://familia.example' }),
      ),
    ).toBe(true)
    // O QR é a única imagem do layout sem imagem base (o dicionário da imagem fica fora dos fluxos).
    const imagem = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1').includes('/Image')
    expect(imagem(semQr)).toBe(false)
    expect(imagem(comQr)).toBe(true)
  })

  test('a rota monta, guarda e serve o PDF NA chave da versão; o da v1 nunca é lido', async () => {
    const { createCertificateRoutes, certificatePdfKey } = await import('../src/routes/certificate')
    // Um R2 de mentira injetado na rota (o mock do módulo `server/r2` vazaria para a suíte).
    const guardado = new Map<string, Uint8Array<ArrayBuffer>>()
    const lidas: string[] = []
    const storage = {
      head: async (key: string) => {
        lidas.push(key)
        const bytes = guardado.get(key)
        return bytes
          ? { contentType: 'application/pdf', contentLength: bytes.length, etag: null }
          : null
      },
      get: async (key: string) => {
        const bytes = guardado.get(key)
        if (!bytes) throw new Error('Artefato não preparado no armazenamento do teste.')
        return {
          body: new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(bytes)
              controller.close()
            },
          }),
          contentType: 'application/pdf',
          contentLength: bytes.length,
        }
      },
      put: async ({ key, body }: { key: string; body: Buffer | Uint8Array }) => {
        guardado.set(key, new Uint8Array(body))
      },
    }
    // O members é chamado nas duas vezes (é idempotente); o PDF só é MONTADO na primeira.
    let emissoes = 0
    const unused = async (): Promise<never> => {
      throw new Error('Operação não prevista nesta prova de PDF.')
    }
    const members: Parameters<typeof createCertificateRoutes>[0]['members'] = {
      getCertificateState: unused,
      validateCertificate: unused,
      listOwnCertificates: unused,
      issueCertificate: async () => {
        emissoes++
        return {
          status: 200,
          body: { certificate: CERT, config: {}, readReceipt: certificateReadReceipt() },
        }
      },
      exportOwnCertificate: async () => ({
        status: 200,
        body: { certificate: CERT, config: {}, readReceipt: certificateReadReceipt() },
      }),
    }
    const routes = createCertificateRoutes({
      members,
      session: { getSession: async () => null },
      storage,
    })
    const ctx = { params: Promise.resolve({ lessonId: 'aula', blockId: 'bloco' }) }
    // O PDF velho, na chave sem versão: é o que quem emitiu antes de 06/10/2026 tem guardado.
    guardado.set(`certificates/${CERT.id}.pdf`, new Uint8Array([1, 2, 3]))

    const primeira = await routes.certificateIssue.POST(new Request('http://x/c'), ctx)
    expect(primeira.status).toBe(200)
    const pdf = new Uint8Array(await primeira.arrayBuffer())
    expect(pdfHeader(pdf)).toBe('%PDF-')
    const key = certificatePdfKey(CERT.id, { config: {}, verifyBase: '' })
    expect(guardado.has(key)).toBe(true)

    // O segundo download serve o guardado, da MESMA chave versionada.
    const segunda = await routes.certificateIssue.POST(new Request('http://x/c'), ctx)
    expect(new Uint8Array(await segunda.arrayBuffer())).toEqual(pdf)
    expect(lidas).toEqual([key, key])
    expect(lidas).not.toContain(`certificates/${CERT.id}.pdf`)
    expect(lidas).not.toContain(`certificates/${CERT.id}.v2.pdf`)
    expect(emissoes).toBe(2)
  })
})
