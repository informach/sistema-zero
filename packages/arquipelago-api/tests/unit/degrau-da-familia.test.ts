import { describe, expect, test } from 'bun:test'
import {
  DegrauDaFamilia,
  VALIDADE_DA_FALHA_MS,
  VALIDADE_DO_DEGRAU_MS,
} from '../../src/application/degrau-da-familia'
import type { Jogador } from '../../src/domain/jogador'
import { MembrosHttp } from '../../src/infrastructure/members/membros-http'

const crianca: Jogador = {
  id: 'p1',
  publico: 'kids',
  contaId: 'C1',
  equipe: false,
  somenteLeitura: false,
}

function montar(responder: (conta: string) => Promise<boolean>) {
  let agora = 1_000_000
  const lidas: string[] = []
  const degrau = new DegrauDaFamilia({
    leitor: {
      lerDegrau: async (conta) => {
        lidas.push(conta)
        const planoCompleto = await responder(conta)
        return { degrau: planoCompleto ? 'completo' : 'instituicao', planoCompleto }
      },
    },
    agora: () => agora,
  })
  return { degrau, lidas, avancar: (ms: number) => (agora += ms) }
}

describe('DegrauDaFamilia (lote 12)', () => {
  test('pela CONTA da criança, com cache de um minuto', async () => {
    const { degrau, lidas, avancar } = montar(async () => false)
    expect((await degrau.comDegrau(crianca)).planoCompleto).toBe(false)
    expect((await degrau.comDegrau({ ...crianca, id: 'p2' })).planoCompleto).toBe(false)
    expect(lidas).toEqual(['c1'])
    avancar(VALIDADE_DO_DEGRAU_MS + 1)
    await degrau.comDegrau(crianca)
    expect(lidas).toEqual(['c1', 'c1'])
  })

  test('adulto: a conta é a própria pessoa', async () => {
    const { degrau, lidas } = montar(async () => true)
    await degrau.comDegrau({ ...crianca, id: 'A1', publico: 'adulto', contaId: null })
    expect(lidas).toEqual(['a1'])
  })

  test('falha aberta, e tenta de novo depois da janela da falha', async () => {
    let falhar = true
    const { degrau, lidas, avancar } = montar(async () => {
      if (falhar) throw new Error('fora do ar')
      return false
    })
    expect(await degrau.planoCompleto('c1')).toBe(true)
    expect(await degrau.planoCompleto('c1')).toBe(true)
    expect(lidas).toHaveLength(1)
    falhar = false
    avancar(VALIDADE_DA_FALHA_MS + 1)
    expect(await degrau.planoCompleto('c1')).toBe(false)
    expect(lidas).toHaveLength(2)
  })

  test('um campo a mais na resposta do Members não reabre o jogo (formato não estrito)', async () => {
    const respostas: unknown[] = []
    const membros = new MembrosHttp({
      url: 'http://members.local',
      token: 'token-de-teste',
      fetch: (async (entrada: RequestInfo | URL) => {
        expect(String(entrada)).toContain('/members/internal/arquipelago/degrau?accountId=c1')
        return Response.json(respostas.shift())
      }) as unknown as typeof fetch,
    })
    respostas.push({ degrau: 'instituicao', planoCompleto: false, campoNovo: { a: 1 } })
    expect((await membros.lerDegrau('c1')).planoCompleto).toBe(false)

    respostas.push({ degrau: 'plano-pelo-codigo', planoCompleto: false, outroCampo: true })
    expect(await new DegrauDaFamilia({ leitor: membros }).planoCompleto('c1')).toBe(false)

    // Sem o `planoCompleto` (ou com tipo errado) é falha de formato: aí a falha aberta vale.
    respostas.push({ degrau: 'instituicao' })
    expect(await new DegrauDaFamilia({ leitor: membros }).planoCompleto('c1')).toBe(true)
  })

  test('equipe e serviço sem Members: nada é lido e o jogador segue sem o campo', async () => {
    const { degrau, lidas } = montar(async () => false)
    const equipe = await degrau.comDegrau({ ...crianca, equipe: true })
    expect(equipe.planoCompleto).toBeUndefined()
    expect(lidas).toEqual([])
    const semMembers = new DegrauDaFamilia({ leitor: null })
    expect((await semMembers.comDegrau(crianca)).planoCompleto).toBeUndefined()
    expect(await semMembers.daConta({ contaId: 'c1', equipe: false, somenteLeitura: false })).toBe(
      undefined,
    )
  })
})
