import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import type { PublicOwnCertificateList } from '@sistemazero/member-shell/lib/certificate-state'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { Certificados } from '../src/components/familia/aprender/certificados'
import {
  certificadoDaPrevia,
  linhaDaPrevia,
  linhaDoCertificado,
  validarHref,
} from '../src/lib/aprender-certificados'
import { FALHOU } from '../src/lib/home-data'

/**
 * Meus certificados (Mesa da família, lote 4, prancha Certificados): a lista com os dados reais, a
 * prévia, "Baixar PDF", "Copiar link de validação" e os cursos que ainda vão gerar certificado.
 */
afterEach(cleanup)

const router = {
  back() {},
  forward() {},
  push() {},
  replace() {},
  prefetch() {},
  refresh() {},
  hmrRefresh() {},
}
const comRoteador = (children: ReactNode) => (
  <AppRouterContext.Provider value={router as never}>{children}</AppRouterContext.Provider>
)

const ID_A = 'cccccccc-0000-4000-8000-000000000001'
const ID_B = 'cccccccc-0000-4000-8000-000000000002'
const certificado = (
  fields: Partial<PublicOwnCertificateList['certificates'][number]>,
): PublicOwnCertificateList['certificates'][number] => ({
  id: ID_A,
  serial: 'SZ-2026-0001',
  studentName: 'Mariana Souza Lima',
  courseTitle: 'Telas em casa',
  courseRef: 'telas-em-casa',
  completedAt: '2026-11-28T15:00:00.000Z',
  issuedAt: '2026-11-28T15:00:00.000Z',
  revokedAt: null,
  presenterName: 'Vivianne Lima',
  lessonCount: 5,
  ...fields,
})
const lista = (certificates: PublicOwnCertificateList['certificates']) => ({
  state: 'ok' as const,
  value: { certificates, nextCursor: null, legacyState: 'known' as const },
})

describe('as frases dos certificados', () => {
  test('a linha da lista e a da prévia, só com o que veio', () => {
    expect(linhaDoCertificado(certificado({}))).toBe(
      'com Vivianne Lima · 5 aulas · concluído em 28/11/2026',
    )
    expect(linhaDoCertificado(certificado({ presenterName: null, lessonCount: undefined }))).toBe(
      'concluído em 28/11/2026',
    )
    expect(linhaDaPrevia(certificado({}))).toBe(
      '5 aulas, com Vivianne Lima · 28 de novembro de 2026',
    )
    expect(validarHref(ID_A)).toBe(`/validar/${ID_A}`)
  })

  test('a prévia nunca mostra um certificado revogado', () => {
    const revogado = certificado({ id: ID_A, revokedAt: '2026-12-01T00:00:00.000Z' })
    const valido = certificado({ id: ID_B })
    expect(certificadoDaPrevia([revogado, valido], ID_A)?.id).toBe(ID_B)
    expect(certificadoDaPrevia([revogado], null)).toBeNull()
  })
})

describe('a tela dos certificados', () => {
  test('lista, prévia com o nome completo e os cursos em andamento', async () => {
    const fetchPdf = spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 503 }),
    )
    try {
      render(
        comRoteador(
          <Certificados
            dados={{
              lista: lista([
                certificado({}),
                certificado({ id: ID_B, courseTitle: 'Jogos em família', presenterName: null }),
              ]),
              emAndamento: {
                state: 'ok',
                value: [
                  { slug: 'ritmo', titulo: 'Ritmo da casa', feitas: 2, total: 6, continuar: null },
                ],
              },
            }}
          />,
        ),
      )
      expect(screen.getByRole('button', { name: 'Baixar PDF: Telas em casa' })).toBeTruthy()
      expect(
        screen.getByRole('button', { name: 'Copiar link de validação: Jogos em família' }),
      ).toBeTruthy()
      const previa = screen.getByRole('figure')
      expect(previa.textContent).toContain('Mariana Souza Lima no curso Telas em casa')
      expect(previa.querySelector('canvas')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Ver a prévia: Jogos em família' }))
      const outra = screen.getByRole('figure')
      expect(outra.textContent).toContain('Mariana Souza Lima no curso Jogos em família')
      expect(outra.querySelector('canvas')).not.toBe(previa.querySelector('canvas'))
      expect(screen.getByText('Ritmo da casa')).toBeTruthy()
      await screen.findByRole('button', { name: 'Tentar novamente' })
      expect(fetchPdf.mock.calls.map(([url]) => url)).toEqual([
        `/api/certificates/${ID_A}/download`,
        `/api/certificates/${ID_B}/download`,
      ])
    } finally {
      fetchPdf.mockRestore()
    }
  })

  test('a lista que não pôde ser lida diz que falhou, nunca "nenhum certificado"', () => {
    render(comRoteador(<Certificados dados={{ lista: FALHOU, emAndamento: null }} />))
    expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
    expect(screen.queryByText(/Nenhum certificado ainda/) === null).toBe(true)
  })

  test('sem certificado, a lista diz e não há prévia inventada', () => {
    render(comRoteador(<Certificados dados={{ lista: lista([]), emAndamento: null }} />))
    expect(screen.getByText(/Nenhum certificado ainda/)).toBeTruthy()
    expect(screen.queryByText('Certificado de conclusão') === null).toBe(true)
  })
})
