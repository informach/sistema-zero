import { afterEach, expect, test } from 'bun:test'
import { EntradaDoDiarioSchema, gravarNoDiario } from '../src/lib/diario-de-testes'
import {
  aulaDoTeste,
  diarioDaCrianca,
  idNaConta,
  pendentesDoAparelho,
  sincronizarDiario,
} from '../src/lib/diario-na-conta'

const PERFIL = 'perfil-1'
const AULA = '11111111-1111-4111-8111-111111111111'
const PARTE = '22222222-2222-4222-8222-222222222222'

function entrada(id: string, quando: string, estado: 'aberta' | 'confirmada' = 'aberta') {
  return {
    id,
    quando,
    onde: 'Aula 3',
    caso: 'Drone com 6',
    esperava: 'Parar',
    hipotese: 'Pula a parede',
    rotulo: 'vou-verificar' as const,
    mudanca: 'Conferi antes',
    resultado: '',
    estado,
  }
}

afterEach(() => window.localStorage.clear())

test('o id na conta é sempre o mesmo para o mesmo teste e tem a forma de um UUID', async () => {
  const a = await idNaConta(PERFIL, `${AULA}:${PARTE}:1`)
  expect(a).toBe(await idNaConta(PERFIL, `${AULA}:${PARTE}:1`))
  expect(a).not.toBe(await idNaConta('outro', `${AULA}:${PARTE}:1`))
  expect(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(a)).toBe(true)
  expect(aulaDoTeste(`${AULA}:aula:1`)).toEqual({ lessonId: AULA, sectionId: null })
  expect(aulaDoTeste(`${AULA}:${PARTE}:1`)).toEqual({ lessonId: AULA, sectionId: PARTE })
  expect(aulaDoTeste('projeto:1')).toBe(null)
})

test('sobe o que é novo ou mudou, uma vez só; falha de rede fica para a próxima', async () => {
  const id = `${AULA}:${PARTE}:${Date.now()}`
  const chave = `sz:diario:${PERFIL}`
  gravarNoDiario(window.localStorage, chave, entrada(id, '2026-12-11T10:00:00.000Z'))
  const enviados: { endereco: string; corpo: { estado: string; sectionId: string | null } }[] = []
  let falhar = true
  const enviar = async (endereco: string, corpo: unknown) => {
    if (falhar) throw { status: 503 }
    enviados.push({ endereco, corpo: corpo as never })
    return {}
  }
  expect(await sincronizarDiario(PERFIL, enviar)).toBe('falhou')
  expect(pendentesDoAparelho(PERFIL)).toHaveLength(1)
  falhar = false
  expect(await sincronizarDiario(PERFIL, enviar)).toBe('ok')
  expect(enviados).toHaveLength(1)
  expect(enviados[0]?.endereco.startsWith(`/api/members/lessons/${AULA}/investigations/`)).toBe(
    true,
  )
  expect(enviados[0]?.corpo).toMatchObject({ sectionId: PARTE, estado: 'aberta' })
  expect(pendentesDoAparelho(PERFIL)).toHaveLength(0)
  await sincronizarDiario(PERFIL, enviar)
  expect(enviados).toHaveLength(1)
  // O teste mudou (a verificação chegou): sobe de novo, com o mesmo id.
  gravarNoDiario(window.localStorage, chave, entrada(id, '2026-12-11T10:05:00.000Z', 'confirmada'))
  await sincronizarDiario(PERFIL, enviar)
  expect(enviados).toHaveLength(2)
  expect(enviados[1]?.endereco).toBe(enviados[0]?.endereco)
  expect(enviados[1]?.corpo.estado).toBe('confirmada')
})

test('o resultado que chega durante o primeiro envio também vai para a conta', async () => {
  const chave = `sz:diario:${PERFIL}`
  const id = `${AULA}:${PARTE}:${Date.now()}`
  const estados: string[] = []
  const enviar = async (_url: string, corpo: { estado: string }) => {
    estados.push(corpo.estado)
  }
  gravarNoDiario(window.localStorage, chave, entrada(id, '2026-12-11T10:00:00.000Z'))
  const primeira = sincronizarDiario(PERFIL, enviar)
  gravarNoDiario(window.localStorage, chave, entrada(id, '2026-12-11T10:01:00.000Z', 'confirmada'))
  await Promise.all([primeira, sincronizarDiario(PERFIL, enviar)])
  expect(estados).toEqual(['aberta', 'confirmada'])
  expect(pendentesDoAparelho(PERFIL)).toHaveLength(0)
})

test('o diário da tela junta a conta e o que ainda não subiu; sem a conta, o do aparelho', async () => {
  const chave = `sz:diario:${PERFIL}`
  gravarNoDiario(window.localStorage, chave, entrada(`${AULA}:aula:1`, '2026-12-11T11:00:00.000Z'))
  const conta = {
    investigations: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        lessonId: AULA,
        sectionId: null,
        caso: 'Do outro aparelho',
        esperava: '',
        hipotese: 'Hipótese antiga',
        rotulo: 'sei',
        mudanca: '',
        resultado: 'Os 2 casos bateram.',
        estado: 'confirmada',
        spoken: false,
        createdAt: '2026-12-10T10:00:00.000Z',
        updatedAt: '2026-12-10T10:00:00.000Z',
        lessonTitle: 'Aula 1',
        courseSlug: 'jogos',
      },
    ],
    totals: { testes: 1, confirmadas: 1 },
  }
  const semRede = async () => {
    throw { status: 503 }
  }
  const lido = await diarioDaCrianca(PERFIL, { enviar: semRede, ler: async () => conta })
  expect(lido.diario.map((item) => item.caso)).toEqual(['Drone com 6', 'Do outro aparelho'])
  expect(EntradaDoDiarioSchema.safeParse(lido.diario[1]).success).toBe(true)
  expect(lido.diario[1]?.href).toBe(`/cursos/jogos/aulas/${AULA}`)
  expect(lido.totais).toEqual({ testes: 1, confirmadas: 1 })
  const semConta = await diarioDaCrianca(PERFIL, { enviar: semRede, ler: semRede })
  expect(semConta.totais).toBe(null)
  expect(semConta.diario).toHaveLength(1)
})
