import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { MeusCertificados } from '../src/components/kids/espaco/certificados'
import { renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

const originalFetch = globalThis.fetch
const certificado = (n: number, extra: object = {}) => ({
  id: `11111111-1111-4111-8111-11111111111${n}`,
  serial: `SZ-2026-048${n}`,
  studentName: 'Ana',
  courseTitle: `Curso ${n}`,
  courseRef: `curso-${n}`,
  completedAt: '2026-12-12T15:00:00.000Z',
  issuedAt: '2026-12-12T15:00:00.000Z',
  revokedAt: null,
  ...extra,
})
let resposta: () => Response
beforeEach(() => {
  resposta = () =>
    Response.json({ certificates: [certificado(1)], nextCursor: null, legacyState: 'known' })
  globalThis.fetch = Object.assign(
    mock(async () => resposta()),
    originalFetch,
  )
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const PROXIMO = {
  titulo: 'O sapo na lagoa',
  capa: null,
  faltam: 2,
  href: '/cursos/sapo/aulas/a1',
  comecado: true,
}
const abrir = (faixa: AgeBand, proximo: typeof PROXIMO | null = PROXIMO) =>
  renderNaFaixa(faixa)(
    <ComRota>
      <MeusCertificados capas={{ 'Curso 1': '/capa.webp' }} proximo={proximo} />
    </ComRota>,
  )
const espera = (texto: string | RegExp) =>
  waitFor(() => expect(screen.queryAllByText(texto).length > 0).toBe(true))
const tem = (texto: string | RegExp) => screen.queryAllByText(texto).length > 0

test('um cartão por certificado, com a capa, a data, o número e o próximo', async () => {
  const { container } = abrir('construtor')
  await espera('Curso 1')
  expect(container.querySelector('.kz-certificado img')?.getAttribute('src')).toBe('/capa.webp')
  expect(tem(/12 de dezembro/)).toBe(true)
  expect(tem('Nº SZ-2026-0481')).toBe(true)
  expect(tem('O próximo entra aqui')).toBe(true)
  expect(tem('Faltam 2 aulas.')).toBe(true)
  expect(screen.getByRole('link', { name: 'Continuar o curso' }).getAttribute('href')).toBe(
    PROXIMO.href,
  )
})

test('o curso que ainda não começou não se "continua"', async () => {
  abrir('inventor', { ...PROXIMO, comecado: false })
  await espera('Curso 1')
  expect(screen.queryByRole('link', { name: 'Começar o curso' }) !== null).toBe(true)
  expect(tem('Continuar o curso')).toBe(false)
})

test('Explorador não vê o número; a Faísca só mostra, e o papel fica com um adulto', async () => {
  abrir('explorador')
  await espera('Curso 1')
  expect(tem(/SZ-2026/)).toBe(false)
  expect(tem('Baixar')).toBe(true)
  cleanup()
  abrir('faisca')
  await espera('Quer no papel ou no celular da família?')
  expect(tem('Baixar')).toBe(false)
  expect(tem('Chamar um adulto')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar o certificado de Curso 1' }))
  expect(within(screen.getByRole('dialog')).queryByText('Baixar') === null).toBe(true)
})

test('"Mostrar" abre o certificado grande; o link só do Arquiteto em diante', async () => {
  const aberto = async (faixa: AgeBand) => {
    cleanup()
    abrir(faixa)
    await espera('Curso 1')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar o certificado de Curso 1' }))
    return within(screen.getByRole('dialog'))
  }
  const construtor = await aberto('construtor')
  expect(construtor.getByText('Certificado nº SZ-2026-0481')).toBeTruthy()
  expect(construtor.getByText(/12 de dezembro de 2026/)).toBeTruthy()
  expect(construtor.queryByText('Copiar link') === null).toBe(true)
  for (const faixa of ['arquiteto', 'visionario', 'realizador'] as const)
    expect((await aberto(faixa)).queryByText('Copiar link') !== null).toBe(true)
})

test('cancelado não se baixa, e o antigo em conferência é dito', async () => {
  resposta = () =>
    Response.json({
      certificates: [certificado(1, { revokedAt: '2026-12-20T12:00:00.000Z' }), certificado(2)],
      nextCursor: null,
      legacyState: 'classification_pending',
    })
  abrir('construtor')
  await espera('Este não dá para baixar agora.')
  expect(screen.getAllByRole('button', { name: /^Baixar/ })).toHaveLength(1)
  expect(tem(/está conferindo um certificado antigo seu\. Os outros estão aqui\./)).toBe(true)
})

test('sem nenhum, o caminho para o primeiro; sem resposta, "Tentar de novo"', async () => {
  resposta = () => Response.json({ certificates: [], nextCursor: null, legacyState: 'known' })
  abrir('explorador')
  await espera('O primeiro vai aparecer aqui!')
  expect(screen.getByRole('link', { name: 'Ver as trilhas' }).getAttribute('href')).toBe('/trilhas')
  cleanup()
  abrir('faisca')
  await espera('Ver meu curso')
  expect(screen.getByRole('link', { name: 'Ver meu curso' }).getAttribute('href')).toBe(
    PROXIMO.href,
  )
  cleanup()
  resposta = () => new Response('{}', { status: 503 })
  abrir('construtor')
  await espera('Os certificados não vieram agora')
  expect(screen.queryByRole('button', { name: 'Tentar de novo' }) !== null).toBe(true)
})
