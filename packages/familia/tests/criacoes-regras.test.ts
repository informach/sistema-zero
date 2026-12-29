import { describe, expect, test } from 'bun:test'
import {
  aceiteDaFerramenta,
  baixarDocumento,
  fraseDoEnvio,
  mudouEm,
  nomeDoArquivo,
  prazoDoJogoTirado,
  tamanhoDoArquivo,
} from '../src/lib/criacoes'

// A aba Criações (16/12/2026): as regras puras e a baixa do documento (link curto + gzip).
const THEO = '10000000-0000-4000-8000-000000000001'

describe('as regras da aba Criações', () => {
  test('frases, nomes e tamanhos', () => {
    expect(aceiteDaFerramenta('pinta')).toContain('.pinta.json')
    expect(aceiteDaFerramenta('molda')).toContain('.zip')
    expect(tamanhoDoArquivo(2048)).toBe('2 KB')
    expect(tamanhoDoArquivo(3 * 1024 * 1024)).toBe('3 MB')
    expect(nomeDoArquivo('gato/azul?', '.png')).toBe('gato azul.png')
    expect(nomeDoArquivo('', '.png')).toBe('criacao.png')
    expect(mudouEm('2026-12-15T12:00:00.000Z', new Date('2026-12-16T12:00:00.000Z'))).toMatch(
      /^Mudou em 15 de dez/,
    )
    expect(fraseDoEnvio(403, { error: { code: 'PARENT_REAUTH_REQUIRED' } })).toMatch(
      /^Por segurança/,
    )
    expect(
      fraseDoEnvio(409, {
        error: { code: 'GUARDIAN_CREATION_DROPS_FULL', message: 'Já há arquivos demais.' },
      }),
    ).toBe('Já há arquivos demais.')
    expect(fraseDoEnvio(500, null)).toMatch(/Tente de novo/)
  })

  test('a baixa pede o link curto e descomprime o documento', async () => {
    const pedidos: string[] = []
    const gz = await new Response(
      new Blob(['{"id":"gato"}']).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer()
    const documento = await baixarDocumento(
      async (url) => {
        pedidos.push(url)
        return Response.json({
          profileId: THEO,
          tool: 'pinta',
          id: 'gato',
          name: 'gato',
          kind: 'vector',
          formatVersion: 1,
          bytes: 10,
          encoding: 'gzip',
          url: 'https://r2.example/x',
        })
      },
      THEO,
      'pinta',
      'gato',
      (async () => new Response(gz)) as never,
    )
    expect(documento).toEqual({ nome: 'gato', texto: '{"id":"gato"}', revisao: 1 })
    expect(pedidos).toEqual([`/api/familia/children/${THEO}/creations/pinta/gato/download`])
    await expect(
      baixarDocumento(
        async () =>
          Response.json({ error: { code: 'GUARDIAN_CREATION_UNSUPPORTED' } }, { status: 409 }),
        THEO,
        'molda',
        'casa',
      ),
    ).rejects.toThrow('ainda não pode ser baixada')
  })
})

test('o jogo tirado diz quando saiu e até quando volta (dia de São Paulo)', () => {
  expect(
    prazoDoJogoTirado(
      '2026-12-18T15:00:00.000Z',
      '2027-01-17T15:00:00.000Z',
      new Date('2026-12-18T15:00:00.000Z'),
    ),
  ).toBe('Tirado em 18 de dezembro. Pode voltar até 17 de janeiro de 2027.')
})
