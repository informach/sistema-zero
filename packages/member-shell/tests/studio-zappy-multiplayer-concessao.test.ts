import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { learnerToolsFixture } from './fixtures/learner-tools'

mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'test-jwt-secret-with-32-characters'

const { createStudioZappyRoutes } = await import('../src/routes/studio-zappy')
const { extensionsForBlocks } = await import('@sistemazero/studio/earned-extensions')

/**
 * MP-52, a concessão dos blocos do Multiplayer ao Zappy (30/12/2026). Enquanto o Multiplayer estiver
 * em `STUDIO_UNRELEASED_EXTENSION_IDS`, o Zappy só aceita o projeto com ele para quem usa a extensão
 * pelo laboratório da equipe (a mesma regra que a liga no editor); quando o id sair da lista, vale a
 * regra de sempre (as extensões liberadas pelos blocos conquistados). Nenhuma outra extensão muda.
 *
 * A pergunta é a do chat com o Multiplayer instalado: passou da trava, a resposta sai pela segurança
 * determinística, sem reservar uso da IA (nenhum teste chama o modelo).
 */

const PROJECT_ID = 'projeto-1'
const MESSAGE_ID = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e001'
const QUESTION_ID = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e002'
const CHAT = 'como faço um chat para conversar com os jogadores?'

/** Os blocos que a criança conquistou num curso, com um bloco do Multiplayer (MP-30). */
const BLOCOS_COM_MULTIPLAYER = ['sz_g2d_setup_stage', 'sz_g2d_on_key', 'multiplayer_my_player']
const BLOCOS_SEM_MULTIPLAYER = ['sz_g2d_setup_stage', 'sz_g2d_on_key']

const CRIANCA = {
  id: '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e020',
  email: '',
  firstName: 'Bia',
  lastName: '',
  role: 'user',
  status: 'active',
  activeProfile: { accountId: '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e021', name: 'Bia' },
  kids: { kind: 'student' },
}

/** A equipe num perfil do Kids (a pré-visualização do Estúdio, como nas páginas do Estúdio). */
const EQUIPE_NO_PERFIL = {
  ...CRIANCA,
  id: '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e030',
  role: 'staff',
  activeProfile: { accountId: '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e031', name: 'Equipe' },
}

function pedido(extensions: string[], kind: 'classic' | 'pro' = 'classic') {
  return new Request('https://kids.test/api/studio/zappy/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      projectId: PROJECT_ID,
      clientMessageId: MESSAGE_ID,
      question: CHAT,
      context: {
        projectId: PROJECT_ID,
        mode: kind === 'pro' ? 'code' : 'blocks',
        kind,
        blocks: [],
        installedExtensions: extensions,
        selectedBlockId: null,
        lastError: null,
      },
    }),
  })
}

type Uso = { ia: number; desbloqueios: number; opcoes: number }

function membros(
  uso: Uso,
  opcoes: {
    blocos?: readonly string[]
    tools?: ReturnType<typeof learnerToolsFixture>
    teamPreview?: boolean
  } = {},
) {
  return {
    checkStudioAccess: async () => ({
      status: 200,
      body: { access: { 'estudio-completo': true } },
    }),
    getGamification: async () => ({
      status: 200,
      body: { tools: opcoes.tools ?? learnerToolsFixture(['studio', 'pro', 'ai']) },
    }),
    getStudioUnlocks: async () => {
      uso.desbloqueios++
      return { status: 200, body: { blocks: [...(opcoes.blocos ?? BLOCOS_COM_MULTIPLAYER)] } }
    },
    studioFreeOptions: async () => {
      uso.opcoes++
      return { status: 200, body: opcoes.teamPreview ? { teamPreview: true } : {} }
    },
    zappyReserveQuestion: async () => ({
      status: 200,
      body: { created: true, questionId: QUESTION_ID },
    }),
    studioAiUsage: async () => {
      uso.ia++
      throw new Error('Não pode chamar a IA')
    },
    getAiCredits: async () => ({ status: 503, body: null }),
    zappyKnowledgeSearch: async () => ({ status: 200, body: { hits: [] } }),
    zappyCompleteQuestion: async (_id: string, body: { response: unknown }) => ({
      status: 200,
      body: body.response,
    }),
  }
}

async function perguntar(input: {
  sessao: unknown
  members: ReturnType<typeof membros>
  extensions: string[]
  kind?: 'classic' | 'pro'
  /** Simula o lançamento: a lista das extensões em construção sem o Multiplayer. */
  lancado?: boolean
}) {
  const routes = createStudioZappyRoutes({
    session: { getSession: async () => input.sessao },
    members: input.members,
    ...(input.lancado ? { unreleasedExtensionIds: [] } : {}),
  } as never)
  const response = await routes.studioZappyMessage.POST(pedido(input.extensions, input.kind))
  const body = (await response.json()) as {
    error?: { code: string }
    response?: { text: string; scope: string }
  }
  return { status: response.status, body }
}

let ambiente: string | undefined
beforeEach(() => {
  ambiente = process.env.RAILWAY_ENVIRONMENT_NAME
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
})
afterEach(() => {
  if (ambiente === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
  else process.env.RAILWAY_ENVIRONMENT_NAME = ambiente
})

describe('MP-52: a concessão dos blocos do Multiplayer ao Zappy', () => {
  test('o bloco do Multiplayer pertence à extensão (premissa do teste)', () => {
    expect(extensionsForBlocks(BLOCOS_COM_MULTIPLAYER)).toContain('multiplayer')
    expect(extensionsForBlocks(BLOCOS_SEM_MULTIPLAYER)).not.toContain('multiplayer')
  })

  test('criança comum com os blocos do Multiplayer conquistados segue recusada fora do lançamento', async () => {
    const uso: Uso = { ia: 0, desbloqueios: 0, opcoes: 0 }
    const { status, body } = await perguntar({
      sessao: CRIANCA,
      members: membros(uso),
      extensions: ['game-2d', 'multiplayer'],
    })
    expect(status).toBe(403)
    expect(body.error?.code).toBe('FORBIDDEN_EXTENSION')
    expect(uso.ia).toBe(0)
    // A criança não é da equipe: o Members nem é perguntado sobre a pré-visualização.
    expect(uso.opcoes).toBe(0)
  })

  test('no Pro, a criança com o Multiplayer também segue recusada fora do lançamento', async () => {
    const uso: Uso = { ia: 0, desbloqueios: 0, opcoes: 0 }
    const { status, body } = await perguntar({
      sessao: CRIANCA,
      members: membros(uso),
      extensions: ['game-2d', 'multiplayer'],
      kind: 'pro',
    })
    expect(status).toBe(403)
    expect(body.error?.code).toBe('FORBIDDEN_EXTENSION')
  })

  test('papel de equipe sem a prova do Members, ou fora da staging, não abre o laboratório', async () => {
    for (const caso of [
      { teamPreview: false, ambiente: 'staging' },
      { teamPreview: true, ambiente: 'production' },
    ]) {
      process.env.RAILWAY_ENVIRONMENT_NAME = caso.ambiente
      const uso: Uso = { ia: 0, desbloqueios: 0, opcoes: 0 }
      const { status, body } = await perguntar({
        sessao: EQUIPE_NO_PERFIL,
        members: membros(uso, {
          blocos: BLOCOS_SEM_MULTIPLAYER,
          teamPreview: caso.teamPreview,
        }),
        extensions: ['game-2d', 'multiplayer'],
      })
      expect(status).toBe(403)
      expect(body.error?.code).toBe('FORBIDDEN_EXTENSION')
      expect(uso.ia).toBe(0)
    }
  })

  test('a equipe no laboratório (perfil, staging, prova do Members) conversa com o Zappy', async () => {
    const uso: Uso = { ia: 0, desbloqueios: 0, opcoes: 0 }
    const { status, body } = await perguntar({
      sessao: EQUIPE_NO_PERFIL,
      members: membros(uso, {
        // As ferramentas do PERFIL (sem o catálogo inteiro), como o `/gamification/me` manda.
        tools: learnerToolsFixture(['ai']),
        blocos: BLOCOS_SEM_MULTIPLAYER,
        teamPreview: true,
      }),
      extensions: ['game-2d', 'multiplayer'],
    })
    expect(status).toBe(200)
    expect(body.response?.scope).toBe('unsupported')
    expect(body.response?.text).toContain('reações da sala')
    expect(uso.opcoes).toBe(1)
    // O catálogo inteiro da equipe não lê (nem reconcilia) o currículo do perfil.
    expect(uso.desbloqueios).toBe(0)
    expect(uso.ia).toBe(0)
  })

  test('com o Multiplayer fora da lista das extensões em construção, a criança com os blocos conversa', async () => {
    for (const kind of ['classic', 'pro'] as const) {
      const uso: Uso = { ia: 0, desbloqueios: 0, opcoes: 0 }
      const { status, body } = await perguntar({
        sessao: CRIANCA,
        members: membros(uso),
        extensions: ['game-2d', 'multiplayer'],
        kind,
        lancado: true,
      })
      expect(status).toBe(200)
      expect(body.response?.text).toContain('reações da sala')
      expect(uso.ia).toBe(0)
    }
  })

  test('no lançamento a trava das outras regras não afrouxa', async () => {
    // Sem os blocos do Multiplayer, o Clássico segue recusado (a regra dos blocos conquistados).
    const semBlocos = await perguntar({
      sessao: CRIANCA,
      members: membros({ ia: 0, desbloqueios: 0, opcoes: 0 }, { blocos: BLOCOS_SEM_MULTIPLAYER }),
      extensions: ['game-2d', 'multiplayer'],
      lancado: true,
    })
    expect(semBlocos.status).toBe(403)
    expect(semBlocos.body.error?.code).toBe('FORBIDDEN_EXTENSION')
    // Outra extensão que a criança não ganhou segue recusada, com ou sem o lançamento.
    for (const lancado of [false, true]) {
      const outra = await perguntar({
        sessao: CRIANCA,
        members: membros({ ia: 0, desbloqueios: 0, opcoes: 0 }, { blocos: BLOCOS_SEM_MULTIPLAYER }),
        extensions: ['game-2d', 'game-3d'],
        lancado,
      })
      expect(outra.status).toBe(403)
      expect(outra.body.error?.code).toBe('FORBIDDEN_EXTENSION')
    }
  })

  test('o projeto sem o Multiplayer da criança segue como sempre', async () => {
    const { status, body } = await perguntar({
      sessao: CRIANCA,
      members: membros({ ia: 0, desbloqueios: 0, opcoes: 0 }, { blocos: BLOCOS_SEM_MULTIPLAYER }),
      extensions: ['game-2d'],
    })
    // Sem o Multiplayer, o chat não é assunto da sala: a pergunta passa da trava e segue para a
    // IA, que este teste recusa (a reserva lança). O que importa é não ser FORBIDDEN_EXTENSION.
    expect(body.error?.code).not.toBe('FORBIDDEN_EXTENSION')
    expect(status).not.toBe(403)
  })
})
