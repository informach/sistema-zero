import { isDeepStrictEqual } from 'node:util'
import {
  percursoSchema,
  percursoVazio,
  unirPercursos,
} from '../components/simulador/pessoal/digitacao/percurso'
import { isReadonlyImpersonation } from '../lib/act'
import { learnerIdentity } from '../lib/learner-identity'
import type { SessionUser } from '../lib/types'
import { bufferFromStream, gravarDiscoUgc, lerDiscoUgc } from './r2'

const limite = 2 * 1024 * 1024
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const resposta = (status: number) => new Response(null, { status, headers })

export function rotaDaDigitacao(
  publico: 'kids' | 'adult',
  sessao: () => Promise<SessionUser | null>,
  storage = { ler: lerDiscoUgc, gravar: gravarDiscoUgc },
) {
  async function atender(request: Request) {
    const atual = await sessao()
    if (!atual?.sessionExpiresAt || !(Date.parse(atual.sessionExpiresAt) > Date.now()))
      return resposta(401)
    const aluno = learnerIdentity(atual, publico)
    if (!aluno || isReadonlyImpersonation(atual)) return resposta(403)
    const prova = publico === 'kids' ? atual.kids?.sessionId : atual.regularSessionId
    if (
      !prova ||
      request.headers.get('x-sz-session') !== prova ||
      request.headers.get('x-sz-viewer') !== aluno.learnerId
    ) {
      return Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409, headers })
    }
    const ambiente = process.env.RAILWAY_ENVIRONMENT_ID ?? 'local'
    const key = `meu-computador/v2/${ambiente}/${publico}/${encodeURIComponent(aluno.learnerId)}/digitacao.json`
    try {
      if (request.method === 'GET') {
        const objeto = await storage.ler(key, null, limite)
        if (!objeto) return resposta(503)
        const dados = objeto.bytes
          ? percursoSchema.parse(JSON.parse(objeto.bytes.toString('utf8')))
          : percursoVazio
        return Response.json(dados, { headers })
      }
      if (request.method !== 'PUT') return resposta(405)
      if (!request.body) return resposta(400)
      const novos = await bufferFromStream(request.body, limite)
        .then((b) => percursoSchema.safeParse(JSON.parse(b.toString('utf8'))))
        .catch(() => null)
      if (
        !novos?.success ||
        (publico === 'adult' && Object.keys(novos.data.faixas).some((f) => f !== 'realizador'))
      )
        return resposta(422)
      // As alterações são conciliadas pelo servidor. Um conflito de ETag exige
      // reler o objeto, sem descartar o que outro aparelho acabou de guardar.
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        const objeto = await storage.ler(key, null, limite)
        if (!objeto) return resposta(503)
        const antes = objeto.bytes
          ? percursoSchema.parse(JSON.parse(objeto.bytes.toString('utf8')))
          : percursoVazio
        const unido = unirPercursos(antes, novos.data)
        if (isDeepStrictEqual(antes, unido)) return Response.json(antes, { headers })
        const body = Buffer.from(JSON.stringify(percursoSchema.parse(unido)))
        if (body.length > limite) return resposta(413)
        const salvo = await storage.gravar(
          { key, body, contentType: 'application/json' },
          objeto.versao,
          () => {},
        )
        if (salvo) return Response.json(unido, { headers })
      }
      return resposta(409)
    } catch {
      return resposta(503)
    }
  }
  return { GET: atender, PUT: atender }
}
