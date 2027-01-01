import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import { type Operacao, primeiro } from '@sistemazero/arquipelago-contracts/patio/registro'
import { adjacente, type Sentido } from '@sistemazero/arquipelago-contracts/patio/regras'
import { ServicoPatio } from '../../src/application/patio'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePatio } from '../../src/infrastructure/persistence/drizzle/patio'
import { migrarBancoDeTeste } from '../fakes/banco-migrado'

const url = process.env.ARQUIPELAGO_PATIO_TEST_DATABASE_URL
test.skipIf(!url)(
  'Pátio • dois aparelhos, queda de rede, nove vitórias, reversão e prêmio único',
  async () => {
    const destino = new URL(url!)
    if (
      !['127.0.0.1', 'localhost'].includes(destino.hostname) ||
      !destino.pathname.startsWith('/arquipelago_test')
    )
      throw Error('Use banco local descartável')
    const db = createDbConnection(url!)
    try {
      await migrarBancoDeTeste(db)
      const jogador = {
        publico: 'kids' as const,
        id: randomUUID(),
        contaId: randomUUID(),
        somenteLeitura: false,
        equipe: false,
      }
      let servico = new ServicoPatio(new DrizzlePatio(db.db))
      const inicio = { id: randomUUID(), revisao: 0, operacao: { acao: 'descobrir' as const } }
      const resultados = await Promise.all([
        servico.executar(jogador, inicio),
        servico.executar(jogador, { ...inicio, id: randomUUID() }),
      ])
      expect(resultados.filter((r) => r?.ok)).toHaveLength(1)
      let atual = (await servico.executar(jogador))!.registro
      expect(atual.revisao).toBe(1)
      async function fazer(operacao: Operacao) {
        const pedido = { id: randomUUID(), revisao: atual.revisao, operacao }
        const novo = await servico.executar(jogador, pedido)
        expect(novo?.ok).toBe(true)
        atual = novo!.registro
        expect((await servico.executar(jogador, pedido))?.registro).toEqual(atual)
      }
      for (const [i, r] of patio.salas.entries()) {
        let p = r.inicio
        for (const [k, x, z, caminho] of patio.referencias[i]!.steps) {
          for (const d of caminho.slice(0, -1)) p = adjacente(r, p, d as Sentido)
          const sentido = caminho.at(-1) as Sentido
          const acao = { acao: 'empurrar' as const, apoio: p, sentido }
          await fazer(acao)
          if (i === 3 && atual.historico.length === 1) {
            expect(atual.progresso.tentativa?.estado.memoria).toBe(true)
            servico = new ServicoPatio(new DrizzlePatio(db.db))
            expect((await servico.executar(jogador))!.registro).toEqual(atual)
            await fazer({ acao: 'desfazer' })
            expect(atual.progresso.tentativa?.estado.memoria).toBe(false)
            await fazer(acao)
          }
          if (atual.progresso.tentativa)
            expect(atual.progresso.tentativa.estado[k]).toBe(x + z * r.w)
          p = adjacente(r, p, sentido)
        }
        expect(atual.progresso.concluidos).toBe(i + 1)
      }
      await fazer({ acao: 'resgatar' })
      await fazer({ acao: 'capa', usar: true })
      expect(
        (
          await servico.executar(jogador, {
            id: randomUUID(),
            revisao: atual.revisao,
            operacao: { acao: 'resgatar' },
          })
        )?.ok,
      ).toBe(false)
      expect((await servico.executar(jogador, inicio))?.registro).toEqual(atual)
      const irmao = randomUUID()
      const adulto = { ...jogador, id: jogador.contaId, publico: 'adulto' as const, contaId: null }
      expect((await servico.executar(adulto, inicio))?.registro.revisao).toBe(1)
      expect((await servico.executar(adulto))?.registro.progresso.concluidos).toBe(0)
      expect((await servico.executar(jogador))?.registro).toEqual(atual)
      expect((await servico.executar({ ...jogador, id: irmao }))!.registro).toEqual(primeiro())
      expect(
        (await servico.executar({ ...jogador, somenteLeitura: true }))!.registro.progresso
          .usarNaCapa,
      ).toBe(true)
    } finally {
      await db.close()
    }
  },
)
