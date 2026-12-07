import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { EditorialActor } from '../../src/application/editorial/editorial.service'
import { EditorialTrackService } from '../../src/application/editorial/editorial-track.service'
import { InMemoryEditorialTrackRepository } from '../fakes/editorial-track-in-memory'

/**
 * Trilhas editoriais (melhoria do admin, Lote 9): cursos por referência e do mesmo público, a
 * vitrine só com publicados e os números com piso de privacidade.
 */
const admin: EditorialActor = { userId: randomUUID(), name: 'Helena', role: 'admin' }
const staff: EditorialActor = { userId: randomUUID(), name: 'Júlio', role: 'staff' }

function setup() {
  const repository = new InMemoryEditorialTrackRepository()
  const vilao = {
    id: randomUUID(),
    title: 'Vilão em aliado',
    slug: 'vilao',
    audience: 'adult' as const,
    status: 'published' as const,
  }
  const telas = {
    id: randomUUID(),
    title: 'Telas sem briga',
    slug: 'telas',
    audience: 'adult' as const,
    status: 'draft' as const,
  }
  const cade = {
    id: randomUUID(),
    title: 'Cadê',
    slug: 'cade',
    audience: 'kids' as const,
    status: 'published' as const,
  }
  repository.courseList.push(vilao, telas, cade)
  return { repository, service: new EditorialTrackService(repository), vilao, telas, cade }
}

const base = {
  name: 'Primeiros passos da família',
  objective: 'Ajudar a família a começar com calma e sem briga.',
  audience: 'adult',
}

describe('trilhas editoriais', () => {
  test('um curso parental já existente entra na trilha da Família sem mover nem duplicar o curso', async () => {
    const { repository, service, vilao } = setup()
    const parents = {
      id: randomUUID(),
      title: 'Apoios para os pais',
      slug: 'apoios-pais',
      audience: 'kids' as const,
      learner: 'parents' as const,
      status: 'published' as const,
    }
    repository.courseList.push(parents)
    const track = await service.create(admin, { ...base, courseIds: [parents.id, vilao.id] })
    expect(track.courses.map((course) => course.courseId)).toEqual([parents.id, vilao.id])
    expect(
      (await service.published('adult')).tracks[0]?.courses.map((course) => course.courseId),
    ).toEqual([parents.id, vilao.id])
    await expect(
      service.create(admin, { ...base, audience: 'kids', courseIds: [parents.id] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    expect(repository.courseList.find((course) => course.id === parents.id)?.audience).toBe('kids')
  })
  test('só a administração monta a trilha, e só com cursos do mesmo público', async () => {
    const { service, vilao, cade } = setup()
    await expect(service.create(staff, { ...base, courseIds: [vilao.id] })).rejects.toThrow(
      'administração',
    )
    await expect(
      service.create(admin, { ...base, courseIds: [vilao.id, cade.id] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    await expect(
      service.create(admin, { ...base, courseIds: [vilao.id, vilao.id] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    await expect(
      service.create(admin, { ...base, courseIds: [randomUUID()] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
    const track = await service.create(admin, { ...base, courseIds: [vilao.id] })
    expect(track.courses.map((course) => course.title)).toEqual(['Vilão em aliado'])
  })

  test('a vitrine mostra só cursos publicados e esconde trilha arquivada ou vazia', async () => {
    const { service, vilao, telas } = setup()
    const track = await service.create(admin, { ...base, courseIds: [telas.id, vilao.id] })
    await service.create(admin, { ...base, name: 'Só rascunho', courseIds: [telas.id] })
    const { tracks } = await service.published('adult')
    expect(tracks.map((item) => item.name)).toEqual(['Primeiros passos da família'])
    expect(tracks[0]?.courses.map((course) => course.title)).toEqual(['Vilão em aliado'])
    await service.update(admin, track.id, { version: track.version, archived: true })
    expect((await service.published('adult')).tracks).toEqual([])
    expect((await service.published('kids')).tracks).toEqual([])
  })

  test('reordena com versão e recusa edição velha', async () => {
    const { service, vilao, telas } = setup()
    const track = await service.create(admin, { ...base, courseIds: [vilao.id, telas.id] })
    const reordered = await service.update(admin, track.id, {
      version: track.version,
      courseIds: [telas.id, vilao.id],
    })
    expect(reordered.courses.map((course) => course.title)).toEqual([
      'Telas sem briga',
      'Vilão em aliado',
    ])
    await expect(
      service.update(admin, track.id, { version: track.version, name: 'Nome velho' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_VERSION_CONFLICT' })
    await expect(
      service.update(admin, randomUUID(), { version: 1, name: 'Nada aqui' }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_TRACK_NOT_FOUND' })
  })

  test('quem começou e quem seguiu: abaixo de 10 pessoas o número não aparece', async () => {
    const { repository, service, vilao, telas } = setup()
    const track = await service.create(admin, { ...base, courseIds: [vilao.id, telas.id] })
    for (let i = 0; i < 12; i += 1)
      repository.starts.set(randomUUID(), new Set(i < 3 ? [vilao.id, telas.id] : [vilao.id]))
    const stats = await service.stats(track.id)
    // O curso "Telas" ficou abaixo de 10: o total e "seguiram" somem junto (nada de diferença).
    expect(stats.started).toBeNull()
    expect(stats.continued).toBeNull()
    expect(stats.courses).toEqual([
      { courseId: vilao.id, started: 12 },
      { courseId: telas.id, started: null },
    ])
    for (let i = 0; i < 10; i += 1)
      repository.starts.set(randomUUID(), new Set([vilao.id, telas.id]))
    const grown = await service.stats(track.id)
    // 22 - 13 revela o grupo de nove que não seguiu: a mesma régua vale para complementos.
    expect(grown).toMatchObject({ started: null, continued: null })
    for (let i = 0; i < 10; i += 1) repository.starts.set(randomUUID(), new Set([vilao.id]))
    expect(await service.stats(track.id)).toMatchObject({ started: 32, continued: 13 })
  })

  test('oficina ao vivo e curso para pais não entram na trilha infantil', async () => {
    const { repository, service } = setup()
    const oficina = {
      id: randomUUID(),
      title: 'Oficina ao vivo',
      slug: 'oficina',
      audience: 'kids' as const,
      status: 'published' as const,
      modality: 'live' as const,
    }
    const paraPais = {
      id: randomUUID(),
      title: 'Curso para pais',
      slug: 'pais',
      audience: 'kids' as const,
      status: 'published' as const,
      learner: 'parents' as const,
    }
    repository.courseList.push(oficina, paraPais)
    for (const course of [oficina, paraPais])
      await expect(
        service.create(admin, { ...base, audience: 'kids', courseIds: [course.id] }),
      ).rejects.toMatchObject({ code: 'EDITORIAL_INPUT_INVALID' })
  })

  test('a ordem muda inteira; lista que não é a atual vira conflito', async () => {
    const { service, vilao } = setup()
    const a = await service.create(admin, { ...base, name: 'Trilha A', courseIds: [vilao.id] })
    const b = await service.create(admin, { ...base, name: 'Trilha B', courseIds: [vilao.id] })
    await expect(
      service.reorder(staff, { audience: 'adult', trackIds: [b.id, a.id] }),
    ).rejects.toThrow('administração')
    await expect(
      service.reorder(admin, { audience: 'adult', trackIds: [b.id] }),
    ).rejects.toMatchObject({ code: 'EDITORIAL_VERSION_CONFLICT' })
    const { tracks } = await service.reorder(admin, { audience: 'adult', trackIds: [b.id, a.id] })
    expect(tracks.sort((x, y) => x.sortOrder - y.sortOrder).map((track) => track.name)).toEqual([
      'Trilha B',
      'Trilha A',
    ])
  })

  test('trilhas por faixa (T6): a tela antiga não troca os itens de uma trilha da autoria por faixa', async () => {
    const { repository, service, vilao } = setup()
    const track = await service.create(admin, { ...base, courseIds: [vilao.id] })
    repository.managed.add(track.id)
    await expect(
      service.update(admin, track.id, { version: track.version, courseIds: [] }),
    ).rejects.toThrow('Os itens desta trilha são editados em Faixas e trilhas.')
    // O resto (nome, destaque) segue pela tela antiga.
    const renamed = await service.update(admin, track.id, {
      version: track.version,
      name: 'Família sem pressa',
    })
    expect(renamed.courses.map((course) => course.courseId)).toEqual([vilao.id])
  })
})
