import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { DrizzlePedidoMuralRepository } from '../../src/infrastructure/persistence/drizzle/pedido-mural.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Os pedidos do Mural do Explorador (members 0321) com as migrations reais: um pedido aberto por
 * perfil e projeto (o índice único parcial e o `on conflict` com o predicado dele), as transições
 * só a partir do estado certo e os CHECKs. Só roda com `ACCESS_RIGHTS_TEST_DATABASE_URL` local.
 */
describe.skipIf(!accessRightsDatabaseUrl)('os pedidos do Mural no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const perfil = randomUUID()
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 11, 12, minute))
  const capa = 'data:image/png;base64,iVBORw0KGgo='
  const repo = () => new DrizzlePedidoMuralRepository(database.connection.db)
  const abrir = (projetoId: string, minute: number) =>
    repo().abrir({
      profileId: perfil,
      projetoId,
      titulo: 'Gato na praia',
      descricao: null,
      capa,
      agora: at(minute),
    })

  // A preparação aplica todo o histórico em um banco descartável. Os testes mantêm o prazo padrão.
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.connection.db.execute(
      sql`delete from members.mural_requests where profile_id = ${perfil}::uuid`,
    )
    await database?.close()
  })

  test('um pedido aberto por projeto; recusado, o projeto pode ser pedido de novo', async () => {
    const primeiro = await abrir('gato', 0)
    expect(primeiro.criado).toBe(true)
    const repetido = await abrir('gato', 1)
    expect(repetido).toEqual({ pedido: primeiro.pedido, criado: false })
    expect(await repo().contarAbertos(perfil)).toBe(1)
    const recusado = await repo().decidir({
      profileId: perfil,
      id: primeiro.pedido.id,
      estado: 'recusado',
      recado: 'Tire o seu nome do título.',
      agora: at(2),
    })
    expect(recusado).toMatchObject({ estado: 'recusado', recado: 'Tire o seu nome do título.' })
    expect(
      await repo().decidir({
        profileId: perfil,
        id: primeiro.pedido.id,
        estado: 'aprovado',
        recado: null,
        agora: at(3),
      }),
    ).toBeNull()
    const novo = await abrir('gato', 4)
    expect(novo.criado).toBe(true)
    expect(novo.pedido.id).not.toBe(primeiro.pedido.id)
  })

  test('aprovado libera uma publicação; publicado guarda o post e fecha o pedido', async () => {
    const { pedido } = await abrir('peixe', 10)
    expect(await repo().aprovado(perfil, 'peixe')).toBeNull()
    await repo().decidir({
      profileId: perfil,
      id: pedido.id,
      estado: 'aprovado',
      recado: null,
      agora: at(11),
    })
    expect((await repo().aprovado(perfil, 'peixe'))?.id).toBe(pedido.id)
    const play = randomUUID()
    const publicado = await repo().publicar({
      profileId: perfil,
      id: pedido.id,
      playId: play,
      agora: at(12),
    })
    expect(publicado).toMatchObject({ estado: 'publicado', playId: play })
    expect(await repo().aprovado(perfil, 'peixe')).toBeNull()
    expect(
      await repo().publicar({ profileId: perfil, id: pedido.id, playId: play, agora: at(13) }),
    ).toBeNull()
    expect((await repo().pendentes(perfil, 10)).map((item) => item.projetoId)).toEqual(['gato'])
    expect((await repo().doPerfil(perfil, 2)).map((item) => item.projetoId)).toEqual([
      'peixe',
      'gato',
    ])
  })

  test('o recado da aprovação (0334) fica gravado e publicar não o apaga', async () => {
    const { pedido } = await abrir('farol', 30)
    const aprovado = await repo().decidir({
      profileId: perfil,
      id: pedido.id,
      estado: 'aprovado',
      recado: 'Adorei o farol!',
      agora: at(31),
    })
    expect(aprovado).toMatchObject({ estado: 'aprovado', recado: 'Adorei o farol!' })
    const publicado = await repo().publicar({
      profileId: perfil,
      id: pedido.id,
      playId: randomUUID(),
      agora: at(32),
    })
    expect(publicado).toMatchObject({ estado: 'publicado', recado: 'Adorei o farol!' })
  })

  test('os CHECKs recusam o recado no pendente e a capa que não é miniatura', async () => {
    // A data vai como texto com cast: o postgres.js recusa o `Date` cru num `sql` (e a recusa fazia
    // as inserções abaixo falharem por outro motivo, não pelo CHECK).
    const quando = at(20).toISOString()
    const insert = (values: { status: string; refusal: string | null; cover: string | null }) =>
      database.connection.db.execute(
        values.status === 'pendente'
          ? sql`insert into members.mural_requests (id, profile_id, project_id, title, cover, status, refusal_note, created_at)
              values (${randomUUID()}::uuid, ${perfil}::uuid, ${`x-${randomUUID()}`}, 'Jogo', ${values.cover}, ${values.status}, ${values.refusal}, ${quando}::timestamptz)`
          : sql`insert into members.mural_requests (id, profile_id, project_id, title, cover, status, refusal_note, decided_at, created_at)
              values (${randomUUID()}::uuid, ${perfil}::uuid, ${`x-${randomUUID()}`}, 'Jogo', ${values.cover}, ${values.status}, ${values.refusal}, ${quando}::timestamptz, ${quando}::timestamptz)`,
      )
    // `execute` devolve a consulta (thenable), e o `rejects` pede uma Promise de verdade.
    // 23514: a recusa é do CHECK, não de outro erro da consulta.
    for (const values of [
      { status: 'pendente', refusal: 'não', cover: null },
      { status: 'aprovado', refusal: '', cover: null },
      { status: 'recusado', refusal: null, cover: 'https://fora.test/capa.png' },
      { status: 'inventado', refusal: null, cover: null },
    ])
      await expect(Promise.resolve().then(() => insert(values))).rejects.toMatchObject({
        cause: { code: '23514' },
      })
    // O recado na aprovação passa (desde a 0334).
    await insert({ status: 'aprovado', refusal: 'Adorei!', cover: null })
  })
  test('a família decide a versão exata, uma aba antiga não aprova a nova e o aviso é único', async () => {
    const profileId = randomUUID()
    const pedido = {
      profileId,
      projetoId: 'versao',
      titulo: 'Jogo',
      descricao: null,
      capa: null,
      agora: at(1),
      revisao: { versao: 'a'.repeat(64), texto: 'Texto', detalhes: 'Versão original' },
    }
    const a = await repo().abrir(pedido)
    const decisao = {
      profileId,
      id: a.pedido.id,
      estado: 'aprovado' as const,
      recado: null,
      agora: at(2),
    }
    expect(await repo().decidir({ ...decisao, profileId: randomUUID() })).toBeNull()
    expect(await repo().decidir(decisao)).toMatchObject({ estado: 'aprovado' })
    expect((await repo().aprovado(profileId, 'versao'))?.revisao).toEqual(pedido.revisao)
    const b = await repo().abrir({
      ...pedido,
      revisao: { ...pedido.revisao, versao: 'b'.repeat(64) },
    })
    expect(b.pedido.id).not.toBe(a.pedido.id)
    expect(await repo().decidir(decisao)).toBeNull()
    expect(await repo().aprovado(profileId, 'versao')).toBeNull()
    expect(await repo().pendentes(profileId, 10)).toHaveLength(1)
    const auto = { ...pedido, projetoId: 'auto', aviso: randomUUID() }
    await Promise.all([repo().abrir(auto), repo().abrir(auto)])
    expect(await repo().avisos(profileId)).toHaveLength(1)
    expect(await repo().avisos(randomUUID())).toHaveLength(0)
    expect(await repo().contarAbertos(profileId)).toBe(1)
  })
})
