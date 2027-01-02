import { expect, mock, test } from 'bun:test'
import {
  concluir,
  type Medida,
  medidaSchema,
  teclasParaRever,
  vazio,
} from '../src/components/simulador/pessoal/digitacao/historico'
import {
  guardarFaixa,
  inicioDoPercurso,
  percursoVazio,
  unirPercursos,
} from '../src/components/simulador/pessoal/digitacao/percurso'
import {
  relogioDaRodada,
  resumirReferencia,
  toquesPorMinuto,
} from '../src/components/simulador/pessoal/digitacao/ritmo'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { rotaDaDigitacao } = await import('../src/server/digitacao-pessoal')
const medicao: Medida = {
  referencia: 'abnt2',
  entrada: 'teclado',
  toques: 36,
  alvos: 30,
  dePrimeira: 24,
  tempoMs: 30_000,
  comDica: false,
  erros: {},
}

test('cronômetro desconta pausa, preserva segundos ativos e não compara a rodada interrompida', () => {
  const tempo = relogioDaRodada()
  expect(tempo.toque(1000)).toBe(true)
  expect(tempo.toque(1001)).toBe(false)
  tempo.pausa(11000)
  tempo.ativa(31000)
  const r = tempo.resultado(51000)
  expect(r).toEqual({ tempoMs: 30000, interrompida: true })
  expect(toquesPorMinuto({ ...medicao, ...r })).toBe(null)
  expect(toquesPorMinuto(medicao)).toBe(72)
  expect(toquesPorMinuto({ ...medicao, entrada: 'mista' })).toBe(null)
  expect(toquesPorMinuto({ ...medicao, comDica: true })).toBe(null)
})

test('os erros de cada bloco contam para revisão em dias distintos', () => {
  const medida = resumirReferencia(
    [
      { ...medicao, erros: { ã: 2, ç: 1 } },
      { ...medicao, erros: { ã: 1 } },
    ],
    'abnt2',
  )
  expect(medida.erros).toEqual({ ã: 3, ç: 1 })
  const ontem = concluir(vazio, { dia: '2027-01-01', id: 'a', medida })
  expect(teclasParaRever(ontem)).toEqual([])
  const hoje = concluir(ontem, {
    dia: '2027-01-02',
    id: 'b',
    medida: { ...medicao, erros: { ã: 1 } },
  })
  expect(teclasParaRever(hoje)).toEqual(['ã'])
})

test('a soma dos blocos continua válida nos limites do histórico', () => {
  const bloco = { ...medicao, erros: { ç: 400 }, tempoMs: 50_000_000, toques: 6000 }
  const resumo = resumirReferencia([bloco, { ...bloco, interrompida: true }], 'abnt2')
  expect(medidaSchema.parse(resumo)).toMatchObject({
    tempoMs: 86_400_000,
    toques: 10_000,
    erros: { ç: 500 },
  })
  expect(toquesPorMinuto(resumo)).toBeNull()
})

function mediu(dia: string, id: string, ritmo = 36) {
  return concluir(vazio, { dia, id, medida: { ...medicao, toques: ritmo }, visita: 0 })
}

test('primeiro toque na Faísca continua antes das lições do Inventor e importar de novo não duplica', () => {
  const hoje = guardarFaixa(percursoVazio, 'inventor', mediu('2027-01-04', 'teste:1'))
  const ontem = guardarFaixa(percursoVazio, 'faisca', vazio, '2021-05-04')
  const unido = unirPercursos(hoje, ontem)
  expect(inicioDoPercurso(unido)).toEqual({ faixa: 'faisca', inicio: '2021-05-04' })
  expect(unirPercursos(unido, hoje)).toEqual(unido)
  const legado = guardarFaixa(unido, 'explorador', { ...vazio, classicas: ['1-0'] })
  expect(legado.faixas.explorador).toMatchObject({ inicio: null, classicas: ['1-0'] })
})

test('preserva a referência de início quando a série chega ao limite', () => {
  let acumulado = percursoVazio
  for (let i = 1; i <= 23; i++) {
    const dia = `2027-02-${String(i).padStart(2, '0')}`
    acumulado = guardarFaixa(acumulado, 'construtor', mediu(dia, `teste:${i}`, 36 + i))
  }
  const amostras = acumulado.faixas.construtor?.referencias.abnt2
  expect(amostras).toHaveLength(20)
  expect(amostras?.[0]?.id).toBe('teste:1')
  expect(amostras?.at(-1)?.id).toBe('teste:23')
})

test('sincronização exige a prova da página, isola contas e concilia aparelhos concorrentes', async () => {
  const perfil: SessionUser = {
    id: crypto.randomUUID(),
    status: 'active',
    role: 'member',
    email: '',
    firstName: '',
    lastName: '',
    activeProfile: { accountId: crypto.randomUUID() },
    kids: {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    },
    sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  }
  let atual = perfil
  let gravadas = 0
  const objetos = new Map<string, { versao: string; bytes: Buffer }>()
  const rota = rotaDaDigitacao('kids', async () => atual, {
    async ler(k) {
      return objetos.get(k) ?? { versao: 'novo', bytes: null }
    },
    async gravar(input, tag) {
      if ((objetos.get(input.key)?.versao ?? 'novo') !== tag) return false
      gravadas++
      objetos.set(input.key, {
        versao: `"${crypto.randomUUID()}"`,
        bytes: Buffer.from(input.body),
      })
      return true
    },
  })
  const pedir = (
    body?: typeof percursoVazio,
    prova = perfil.kids?.sessionId,
    viewer = atual.id,
  ) => {
    const metodo = body ? 'PUT' : 'GET'
    return rota[metodo](
      new Request('https://teste.invalid/api/meu-computador/digitacao', {
        method: metodo,
        headers: { 'x-sz-viewer': viewer, 'x-sz-session': prova ?? '' },
        body: body ? JSON.stringify(body) : undefined,
      }),
    )
  }
  const faisca = guardarFaixa(percursoVazio, 'faisca', vazio, '2021-05-04')
  const inventor = guardarFaixa(percursoVazio, 'inventor', mediu('2027-01-04', 'teste:1'))
  expect((await pedir(faisca, 'outra-sessao')).status).toBe(409)
  expect((await pedir(faisca, perfil.kids?.sessionId, 'outro-perfil')).status).toBe(409)
  expect(objetos.size).toBe(0)
  const respostas = await Promise.all([pedir(faisca), pedir(inventor)])
  expect(respostas.every((r) => r.ok)).toBe(true)
  expect(inicioDoPercurso(await (await pedir()).json())).toEqual({
    faixa: 'faisca',
    inicio: '2021-05-04',
  })
  const antes = gravadas
  expect((await pedir(inventor)).status).toBe(200)
  expect(gravadas).toBe(antes)
  atual = { ...perfil, id: crypto.randomUUID() }
  expect(await (await pedir()).json()).toEqual(percursoVazio)
  expect(objetos.size).toBe(1)
})
