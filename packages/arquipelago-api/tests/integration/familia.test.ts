import { beforeEach, describe, expect, test } from 'bun:test'
import {
  criarSalvamentoInicial,
  PERMISSOES_PADRAO,
  PermissoesDaFamiliaPorCriancaSchema,
  SemanaDaFamiliaSchema,
} from '@sistemazero/arquipelago-contracts'
import { createLogger } from '@sistemazero/core/logging'
import { LeiturasDosMembros } from '../../src/application/leituras-dos-membros'
import { ServicoDaEquipe } from '../../src/application/servico-da-equipe'
import { ServicoDaFamilia } from '../../src/application/servico-da-familia'
import { ServicoDasCartas } from '../../src/application/servico-das-cartas'
import { ServicoDoJogo } from '../../src/application/servico-do-jogo'
import type { ModoDosDesafios } from '../../src/application/servico-dos-desafios'
import type { PoliticaDeAcesso } from '../../src/domain/acesso'
import type { ConclusaoGuardada } from '../../src/domain/desafios.port'
import type { Jogador } from '../../src/domain/jogador'
import { MembrosIndisponiveisError, type PortaDosMembros } from '../../src/domain/membros.port'
import { createServer } from '../../src/interfaces/http/server'
import { DesafiosEmMemoria, desafiosDesligados } from '../fakes/desafios'
import { FamiliaEmMemoria } from '../fakes/familia'
import { membrosDeMentira } from '../fakes/membros'
import { RepositorioEmMemoria } from '../fakes/memoria'

const TOKEN = 'token-interno-de-teste'
const LIA = '11111111-1111-4111-8111-111111111111'
const TOM = '33333333-3333-4333-8333-333333333333'
const DE_OUTRA = '55555555-5555-4555-8555-555555555555'
const CONTA = '22222222-2222-4222-8222-222222222222'
const OUTRA_CONTA = '66666666-6666-4666-8666-666666666666'
const AGORA = new Date('2026-10-28T15:00:00Z')

let repo: RepositorioEmMemoria
let familia: FamiliaEmMemoria
let politica: PoliticaDeAcesso
let modoDosDesafios: ModoDosDesafios
let membros: PortaDosMembros | null
let conclusoes: Map<string, Pick<ConclusaoGuardada, 'concluidoEm' | 'ilha'>[]>
let app: ReturnType<typeof createServer>

function montar(
  cobertura?: ReadonlySet<string> | null,
  /** O que o Members diria de "o perfil é deste responsável" (permissões por criança). */
  daConta: (perfilId: string) => boolean | null = () => null,
) {
  const logger = createLogger({ level: 'error' })
  const direito =
    cobertura === undefined
      ? undefined
      : {
          comDireito: async (jogador: Jogador) => jogador,
          daFamilia: async () => cobertura,
          daConta: async (_r: unknown, perfilId: string) => daConta(perfilId),
        }
  app = createServer({
    logger,
    servico: new ServicoDoJogo(repo, politica, () => AGORA, undefined, undefined, direito),
    cartas: new ServicoDasCartas(politica, new LeiturasDosMembros(membros)),
    equipe: new ServicoDaEquipe(
      new DesafiosEmMemoria(),
      membros,
      new LeiturasDosMembros(membros),
      () => AGORA,
    ),
    desafios: desafiosDesligados(politica),
    familia: new ServicoDaFamilia({
      familia,
      jogo: repo,
      desafios: {
        conclusoes: async (id) => (conclusoes.get(id) ?? []) as ConclusaoGuardada[],
      },
      politica,
      modoDosDesafios,
      leituras: new LeiturasDosMembros(membros),
      logger,
      agora: () => AGORA,
      ...(direito ? { direito } : {}),
    }),
    cliente: { dir: '/nao-existe', servirMapas: false },
    tokenInterno: TOKEN,
    readiness: async () => {},
  })
}

beforeEach(() => {
  repo = new RepositorioEmMemoria()
  familia = new FamiliaEmMemoria(repo)
  politica = { modo: 'aberto', publicos: new Set(['kids']), lista: new Set() }
  modoDosDesafios = 'aberto'
  membros = membrosDeMentira({ lerJogador: async () => ({ posicao: 3, total: 8, blocos: [] }) })
  conclusoes = new Map()
  montar()
})

const crianca = (id: string, conta = CONTA) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': id,
  'x-auth-account-id': conta,
  'x-auth-kids-context': 'student',
  'x-auth-user-role': 'member',
  'x-auth-user-status': 'active',
})
const responsavel = {
  'x-internal-token': TOKEN,
  'x-auth-user-id': CONTA,
  'x-auth-regular-session-id': '0d9a4d4e-8c1f-4c5e-9f6a-2b7c3d4e5f60',
  'x-auth-session-auth-time': '1796300000',
  'x-auth-user-role': 'member',
  'x-auth-user-status': 'active',
}

async function chamar(
  metodo: string,
  caminho: string,
  headers: Record<string, string>,
  corpo?: unknown,
) {
  const r = await app.handle(
    new Request(`http://local${caminho}`, {
      method: metodo,
      headers: corpo === undefined ? headers : { ...headers, 'content-type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }),
  )
  const texto = await r.text()
  let json: unknown = null
  try {
    json = JSON.parse(texto)
  } catch {}
  return { status: r.status, json }
}

/** A criança abre o jogo e guarda (é o que liga ela à conta). */
async function jogar(id: string, conta = CONTA) {
  const salvamento = criarSalvamentoInicial(AGORA)
  const r = await chamar('PUT', '/arquipelago/salvamento', crianca(id, conta), {
    revisaoBase: 0,
    salvamento,
  })
  expect(r.status).toBe(200)
}

const semana = async (perfis: string) => {
  const r = await chamar('GET', `/arquipelago/familia/semana?perfis=${perfis}`, responsavel)
  expect(r.status).toBe(200)
  return SemanaDaFamiliaSchema.parse(r.json)
}

describe('a semana da família', () => {
  for (const path of ['semana', 'limite'])
    test(`${path}: falha da cobertura responde424 sem afirmar que não existe licença`, async () => {
      montar(null)
      const result = await chamar('GET', `/arquipelago/familia/${path}?perfis=${LIA}`, responsavel)
      expect(result.status).toBe(424)
      expect(result.json).toMatchObject({ error: { code: 'DIREITO_INDISPONIVEL' } })
    })
  test('quem jogou nesta conta tem a semana; quem vê e não jogou fica em "ainda sem jogo"', async () => {
    await jogar(LIA)
    await repo.somarTempo(LIA, '2026-10-27', 1200, AGORA)
    await repo.somarTempo(LIA, '2026-10-28', 600, AGORA)
    await repo.somarTempo(LIA, '2026-10-20', 900, AGORA) // fora da janela
    conclusoes.set(LIA, [
      { concluidoEm: new Date('2026-10-26T15:00:00Z'), ilha: 'bosque' },
      { concluidoEm: new Date('2026-10-27T15:00:00Z'), ilha: 'vila-doce' },
    ])
    const s = await semana(`${LIA},${TOM}`)
    expect(s).toEqual({
      algumaCriancaVe: true,
      inicio: '2026-10-22',
      fim: '2026-10-28',
      limiteDiarioMinutos: 30,
      criancas: [
        {
          perfilId: LIA,
          desafios: { aprovados: 2, deIlhasAnteriores: 1 },
          objetos: { pinta: 0, molda: 0 },
          tempoLivre: { segundos: 1800, dias: 2 },
          // Members ligado e nenhuma sessão: zero, não `null`.
          voltaAoCurso: { dias: 0 },
        },
      ],
      aindaSemJogo: [TOM],
    })
  })

  test('criança de outra conta nunca entra, mesmo pedida pelo id', async () => {
    await jogar(DE_OUTRA, OUTRA_CONTA)
    await repo.somarTempo(DE_OUTRA, '2026-10-27', 1200, AGORA)
    const s = await semana(DE_OUTRA)
    expect(s.criancas).toEqual([])
    expect(s.aindaSemJogo).toEqual([DE_OUTRA])
  })

  test('jogo fechado para a família: nenhuma criança vê e nada é lido', async () => {
    await jogar(LIA)
    politica = { modo: 'lista', publicos: new Set(['kids']), lista: new Set([TOM]) }
    montar()
    const s = await semana(LIA)
    expect(s).toMatchObject({ algumaCriancaVe: false, criancas: [], aindaSemJogo: [] })
  })

  test('desafios desligados: sem número de desafios; Members fora: sem "ilhas anteriores"', async () => {
    await jogar(LIA)
    conclusoes.set(LIA, [{ concluidoEm: new Date('2026-10-26T15:00:00Z'), ilha: 'bosque' }])
    modoDosDesafios = 'desligado'
    montar()
    expect((await semana(LIA)).criancas[0]?.desafios).toBeNull()
    modoDosDesafios = 'aberto'
    membros = membrosDeMentira({
      lerJogador: async () => {
        throw new MembrosIndisponiveisError('rede')
      },
    })
    montar()
    expect((await semana(LIA)).criancas[0]?.desafios).toEqual({
      aprovados: 1,
      deIlhasAnteriores: null,
    })
    membros = null
    montar()
    expect((await semana(LIA)).criancas[0]?.desafios?.deIlhasAnteriores).toBeNull()
  })

  test('as criações do Pinta e do Molda postas no jogo nesta semana (A33)', async () => {
    await jogar(LIA)
    const linha = repo.salvamentos.get(LIA)
    if (!linha) throw new Error('sem salvamento')
    const dados = linha.dados as ReturnType<typeof criarSalvamentoInicial>
    const p1 = { origem: 'pinta' as const, id: 'p1' }
    const m1 = { origem: 'molda' as const, id: 'm1' }
    // A mesma pintura na geladeira e no forno conta uma vez.
    const r = await chamar('PUT', '/arquipelago/salvamento', crianca(LIA, CONTA), {
      revisaoBase: linha.revisao,
      salvamento: {
        ...dados,
        projetos: {
          geladeira: { ganhoEm: AGORA.toISOString(), aparencia: p1, aparencias: [p1] },
          forno: { ganhoEm: AGORA.toISOString(), aparencia: p1, aparencias: [p1] },
          casinha: { ganhoEm: AGORA.toISOString(), aparencia: m1, aparencias: [m1] },
        },
      },
    })
    expect(r.status).toBe(200)
    expect((await semana(LIA)).criancas[0]?.objetos).toEqual({ pinta: 1, molda: 1 })
    // O que foi posto antes da janela não conta mais.
    for (const aplicada of repo.aparencias) aplicada.registradoEm = new Date('2026-10-01T15:00:00Z')
    expect((await semana(LIA)).criancas[0]?.objetos).toEqual({ pinta: 0, molda: 0 })
  })

  test('só o responsável lê: a criança e perfis fora do formato recebem recusa', async () => {
    expect(
      (await chamar('GET', `/arquipelago/familia/semana?perfis=${LIA}`, crianca(LIA))).status,
    ).toBe(403)
    expect(
      (await chamar('GET', '/arquipelago/familia/semana?perfis=lixo', responsavel)).status,
    ).toBe(400)
  })
})

describe('a conta adulta (fase3-13)', () => {
  const adulto = {
    'x-internal-token': TOKEN,
    'x-auth-user-id': '88888888-8888-4888-8888-888888888888',
    'x-auth-user-role': 'member',
    'x-auth-user-status': 'active',
  }

  test('não tem família: limite, semana e permissões recusados, sem gravar nada', async () => {
    politica = { modo: 'aberto', publicos: new Set(['kids', 'adulto']), lista: new Set() }
    montar()
    for (const [metodo, caminho, corpo] of [
      ['GET', `/arquipelago/familia/limite?perfis=${LIA}`],
      ['PUT', '/arquipelago/familia/limite', { limiteDiarioMinutos: 60 }],
      ['GET', `/arquipelago/familia/semana?perfis=${LIA}`],
      ['GET', '/arquipelago/familia/permissoes'],
      ['PUT', '/arquipelago/familia/permissoes', PERMISSOES_PADRAO],
    ] as const)
      expect((await chamar(metodo, caminho, adulto, corpo)).status, `${metodo} ${caminho}`).toBe(
        403,
      )
    expect(familia.permissoes.size).toBe(0)
    // O jogo dela abre e não tem limite.
    expect((await chamar('GET', '/arquipelago/acesso', adulto)).json).toMatchObject({
      liberado: true,
      limiteDiarioMinutos: null,
      contabilizaTempo: false,
    })
  })
})

describe('as permissões de visita', () => {
  test('sem escolha guardada, o padrão restrito; o responsável muda e lê de volta', async () => {
    expect((await chamar('GET', '/arquipelago/familia/permissoes', responsavel)).json).toEqual(
      PERMISSOES_PADRAO,
    )
    const escolha = { visitasDeIrmaos: false, visitasDeOutrasCriancas: true, fotosNoClube: true }
    const r = await chamar('PUT', '/arquipelago/familia/permissoes', responsavel, escolha)
    expect(r).toEqual({ status: 200, json: escolha })
    expect((await chamar('GET', '/arquipelago/familia/permissoes', responsavel)).json).toEqual(
      escolha,
    )
  })

  test('o responsável pela sessão regular própria (app Família) lê e muda; mistura com o Kids não', async () => {
    const regular = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': CONTA,
      'x-auth-regular-session-id': '99999999-9999-4999-8999-999999999999',
      'x-auth-session-auth-time': '1796300000',
      'x-auth-user-role': 'member',
      'x-auth-user-status': 'active',
    }
    const escolha = { visitasDeIrmaos: true, visitasDeOutrasCriancas: false, fotosNoClube: false }
    expect(await chamar('PUT', '/arquipelago/familia/permissoes', regular, escolha)).toEqual({
      status: 200,
      json: escolha,
    })
    expect((await chamar('GET', '/arquipelago/familia/permissoes', regular)).json).toEqual(escolha)
    expect(
      (
        await chamar('GET', '/arquipelago/familia/permissoes', {
          ...regular,
          'x-auth-kids-context': 'student',
        })
      ).status,
    ).toBe(403)
  })

  test('corpo incompleto ou com chave a mais é recusado sem gravar', async () => {
    for (const corpo of [{ visitasDeIrmaos: false }, { ...PERMISSOES_PADRAO, chat: true }]) {
      expect(
        (await chamar('PUT', '/arquipelago/familia/permissoes', responsavel, corpo)).status,
      ).toBe(400)
    }
    expect(familia.permissoes.size).toBe(0)
  })

  test('a criança não lê nem muda; a sessão de suporte não entra pela sessão regular', async () => {
    expect((await chamar('GET', '/arquipelago/familia/permissoes', crianca(LIA))).status).toBe(403)
    expect(
      (await chamar('PUT', '/arquipelago/familia/permissoes', crianca(LIA), PERMISSOES_PADRAO))
        .status,
    ).toBe(403)
    const suporte = {
      ...responsavel,
      'x-auth-impersonator-id': '77777777-7777-4777-8777-777777777777',
    }
    expect((await chamar('GET', '/arquipelago/familia/permissoes', suporte)).status).toBe(403)
    expect(
      (await chamar('PUT', '/arquipelago/familia/permissoes', suporte, PERMISSOES_PADRAO)).status,
    ).toBe(403)
    expect(familia.permissoes.size).toBe(0)
  })
})

describe('as permissões por criança (16/12/2026, Mesa da família, lote 3)', () => {
  const PERMISSOES = '/arquipelago/familia/permissoes'
  const LIGADAS = { visitasDeIrmaos: true, visitasDeOutrasCriancas: true, fotosNoClube: true }

  test('sem ?porCrianca=1 a leitura continua só com os três campos (telas de antes)', async () => {
    await jogar(LIA)
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: LIA })).status,
    ).toBe(200)
    expect((await chamar('GET', PERMISSOES, responsavel)).json).toEqual(PERMISSOES_PADRAO)
    // A tela de antes devolve o que leu com um interruptor trocado: grava a família, sem perfil.
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...PERMISSOES_PADRAO, fotosNoClube: true }))
        .json,
    ).toEqual({ ...PERMISSOES_PADRAO, fotosNoClube: true })
  })

  test('a escrita com perfilId grava só a criança; a outra herda a da família', async () => {
    await jogar(LIA)
    await jogar(TOM)
    const r = await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: LIA })
    expect(r).toEqual({
      status: 200,
      json: { ...PERMISSOES_PADRAO, porCrianca: [{ perfilId: LIA, ...LIGADAS }] },
    })
    expect(PermissoesDaFamiliaPorCriancaSchema.safeParse(r.json).success).toBe(true)
    expect((await chamar('GET', `${PERMISSOES}?porCrianca=1`, responsavel)).json).toEqual(r.json)
    // A Lia tem a dela; o Tom segue a família (fotos desligadas).
    const clube = async (id: string) =>
      (await chamar('GET', '/arquipelago/clube', crianca(id))).json
    expect(await clube(LIA)).toEqual({ versao: 1, fotosNoClube: true })
    expect(await clube(TOM)).toEqual({ versao: 1, fotosNoClube: false })
    // Mudar a família muda o Tom, não a Lia (que tem escolha própria).
    const familiaToda = {
      visitasDeIrmaos: false,
      visitasDeOutrasCriancas: false,
      fotosNoClube: true,
    }
    const g = await chamar('PUT', `${PERMISSOES}?porCrianca=1`, responsavel, {
      ...familiaToda,
      porCrianca: [{ perfilId: TOM, ...LIGADAS }],
    })
    // O `porCrianca` do corpo é ignorado: só a regra da família mudou.
    expect(g.json).toEqual({ ...familiaToda, porCrianca: [{ perfilId: LIA, ...LIGADAS }] })
    expect(await clube(TOM)).toEqual({ versao: 1, fotosNoClube: true })
    const semFotos = { ...LIGADAS, fotosNoClube: false }
    await chamar('PUT', PERMISSOES, responsavel, { ...semFotos, perfilId: LIA })
    expect(await clube(LIA)).toEqual({ versao: 1, fotosNoClube: false })
  })

  test('perfil de outra família é recusado sem gravar', async () => {
    await jogar(DE_OUTRA, OUTRA_CONTA)
    // Sem o Members (dev e testes): só vale quem já jogou nesta conta.
    const r = await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: DE_OUTRA })
    expect(r.status).toBe(404)
    expect(r.json).toMatchObject({ error: { code: 'CRIANCA_NAO_ENCONTRADA' } })
    // Com o Members: `not_authorized` recusa; fora do ar, 424; perfil da família que ainda não
    // jogou é aceito.
    const NOVA = '99999999-9999-4999-8999-999999999990'
    montar(new Set(), (id) => (id === NOVA ? true : id === LIA ? null : false))
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: DE_OUTRA })).status,
    ).toBe(404)
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: LIA })).status,
    ).toBe(424)
    expect(familia.permissoesDasCriancas.size).toBe(0)
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: NOVA })).status,
    ).toBe(200)
    expect([...familia.permissoesDasCriancas.keys()]).toEqual([`${CONTA}|${NOVA}`])
    // A criança da outra conta continua com a regra da conta dela.
    expect(
      (await chamar('GET', '/arquipelago/clube', crianca(DE_OUTRA, OUTRA_CONTA))).json,
    ).toEqual({
      versao: 1,
      fotosNoClube: false,
    })
  })

  test('suporte não grava por criança; perfil fora do formato é corpo inválido', async () => {
    await jogar(LIA)
    const suporte = {
      ...responsavel,
      'x-auth-impersonator-id': '77777777-7777-4777-8777-777777777777',
    }
    expect((await chamar('PUT', PERMISSOES, suporte, { ...LIGADAS, perfilId: LIA })).status).toBe(
      403,
    )
    expect(
      (await chamar('PUT', PERMISSOES, responsavel, { ...LIGADAS, perfilId: 'lia' })).status,
    ).toBe(400)
    expect(familia.permissoesDasCriancas.size).toBe(0)
  })
})

describe('fotos no Clube para a criança (N08b)', () => {
  const clube = (headers: Record<string, string>) => chamar('GET', '/arquipelago/clube', headers)

  test('a criança lê só a permissão da conta dela: desligada até o responsável ligar', async () => {
    expect(await clube(crianca(LIA))).toEqual({
      status: 200,
      json: { versao: 1, fotosNoClube: false },
    })
    const escolha = { ...PERMISSOES_PADRAO, fotosNoClube: true }
    const r = await chamar('PUT', '/arquipelago/familia/permissoes', responsavel, escolha)
    expect(r.status).toBe(200)
    expect((await clube(crianca(LIA))).json).toEqual({ versao: 1, fotosNoClube: true })
    // Criança de outra conta continua com a escolha da conta dela.
    expect((await clube(crianca(DE_OUTRA, OUTRA_CONTA))).json).toEqual({
      versao: 1,
      fotosNoClube: false,
    })
  })

  test('adulto recebe desligado; jogo desligado recebe o bloqueio de sempre', async () => {
    politica = { modo: 'aberto', publicos: new Set(['kids', 'adulto']), lista: new Set() }
    montar()
    const adulto = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': '88888888-8888-4888-8888-888888888888',
      'x-auth-user-role': 'member',
      'x-auth-user-status': 'active',
    }
    expect((await clube(adulto)).json).toEqual({ versao: 1, fotosNoClube: false })
    politica = { modo: 'desligado', publicos: new Set(['kids']), lista: new Set() }
    montar()
    expect((await clube(crianca(LIA))).status).toBe(403)
  })
})

describe('a volta ao curso depois de jogar (29/10/2026)', () => {
  const sessoes = [
    new Date('2026-10-24T12:00:00Z'),
    new Date('2026-10-26T20:00:00Z'),
    new Date('2026-10-27T20:00:00Z'),
  ]

  test('conta os dias com aula concluída até 24 h depois de uma sessão, numa ida ao Members', async () => {
    await jogar(LIA)
    familia.sessoes.set(LIA, sessoes)
    const pedidos: unknown[] = []
    membros = membrosDeMentira({
      lerJogador: async () => ({ posicao: 3, total: 8, blocos: [] }),
      lerAulasConcluidas: async (pergunta) => {
        pedidos.push(pergunta)
        return {
          usuarios: [
            {
              userId: LIA,
              concluidasEm: [
                '2026-10-24T11:00:00.000Z', // antes da sessão daquele dia: não conta
                '2026-10-27T10:00:00.000Z', // depois da sessão de 26/10
                '2026-10-28T10:00:00.000Z', // depois da sessão de 27/10
              ],
            },
          ],
        }
      },
    })
    montar()
    const s = await semana(LIA)
    expect(s.criancas[0]?.voltaAoCurso).toEqual({ dias: 2 })
    expect(pedidos).toEqual([{ usuarios: [LIA], de: sessoes[0], ate: AGORA }])
  })

  test('Members fora ou desligado: a linha some (null) e o resto da semana fica', async () => {
    await jogar(LIA)
    familia.sessoes.set(LIA, sessoes)
    membros = membrosDeMentira({
      lerJogador: async () => ({ posicao: 3, total: 8, blocos: [] }),
      lerAulasConcluidas: async () => {
        throw new MembrosIndisponiveisError('rede')
      },
    })
    montar()
    const fora = (await semana(LIA)).criancas[0]
    expect(fora?.voltaAoCurso).toBeNull()
    expect(fora?.tempoLivre).toBeDefined()
    membros = null
    montar()
    expect((await semana(LIA)).criancas[0]?.voltaAoCurso).toBeNull()
  })
})
