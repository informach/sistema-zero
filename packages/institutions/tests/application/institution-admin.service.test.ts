import { describe, expect, test } from 'bun:test'
import {
  InstitutionAdminService,
  slugFromName,
} from '../../src/application/institution-admin.service'
import { InstitutionValidationError } from '../../src/domain/institution'
import { InMemoryStaffRepository } from '../fakes/in-memory'

const actor = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }

function setup() {
  const repo = new InMemoryStaffRepository()
  return { repo, service: new InstitutionAdminService(repo) }
}

describe('criar instituição', () => {
  test('grava com o nome aparado, o slug e o CNPJ só com dígitos', async () => {
    const { service } = setup()
    const created = await service.create(
      {
        kind: 'escola',
        name: '  Escola   Girassol ',
        contractModes: ['grade', 'grade'],
        document: '11.222.333/0001-81',
      },
      actor,
    )
    expect(created.name).toBe('Escola Girassol')
    expect(created.slug).toBe('escola-girassol')
    expect(created.contractModes).toEqual(['grade'])
    expect(created.document).toBe('11222333000181')
    expect(created.status).toBe('preparando')
  })

  test('slug repetido ganha um sufixo', async () => {
    const { repo, service } = setup()
    repo.takenSlugs.add('colegio-ipe')
    const created = await service.create(
      { kind: 'escola', name: 'Colégio Ipê', contractModes: ['grade'] },
      actor,
    )
    expect(created.slug).toMatch(/^colegio-ipe-[a-z0-9]{4}$/)
  })

  test('E1: só escola com a grade; clínica, parceira e os outros modos são recusados', async () => {
    const { repo, service } = setup()
    for (const kind of ['clinica', 'parceira']) {
      const refused = service.create({ kind, name: 'Espaço X', contractModes: ['grade'] }, actor)
      await expect(refused).rejects.toThrow('O Sistema Zero atende só escolas.')
    }
    for (const mode of ['codigo', 'vagas', 'programa']) {
      await expect(
        service.create({ kind: 'escola', name: 'Escola Y', contractModes: [mode] }, actor),
      ).rejects.toThrow('A escola contrata pela grade.')
    }
    expect(repo.institutions.size).toBe(0)
  })

  test('recusa tipo, CNPJ e modos inválidos', async () => {
    const { service } = setup()
    await expect(
      service.create({ kind: 'hospital', name: 'Hospital', contractModes: ['grade'] }, actor),
    ).rejects.toThrow(InstitutionValidationError)
    await expect(
      service.create(
        { kind: 'escola', name: 'Escola Y', contractModes: ['grade'], document: '123' },
        actor,
      ),
    ).rejects.toThrow(InstitutionValidationError)
    await expect(
      service.create({ kind: 'escola', name: 'Escola Y', contractModes: [] }, actor),
    ).rejects.toThrow(InstitutionValidationError)
  })
})

describe('editar e entrar no espaço', () => {
  test('a situação muda; os modos da escola só com a grade', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'escola', name: 'Escola Girassol', contractModes: ['grade'] },
      actor,
    )
    const updated = await service.update(inst.id, { status: 'em_uso' })
    expect(updated.status).toBe('em_uso')
    await expect(service.update(inst.id, { contractModes: ['codigo'] })).rejects.toThrow(
      InstitutionValidationError,
    )
    await expect(service.update(inst.id, { status: 'ativa' })).rejects.toThrow(
      InstitutionValidationError,
    )
  })

  test('E1: a clínica antiga muda de situação, mas não de modo', async () => {
    const { repo, service } = setup()
    const old = await repo.createInstitution({
      kind: 'clinica',
      name: 'Clínica Antiga',
      slug: 'clinica-antiga',
      contractModes: ['codigo'],
      document: null,
      createdBy: actor.id,
    })
    if (!old) throw new Error('semente')
    expect((await service.update(old.id, { status: 'encerrada' })).status).toBe('encerrada')
    await expect(service.update(old.id, { contractModes: ['grade'] })).rejects.toThrow(
      'O Sistema Zero atende só escolas.',
    )
  })

  test('a entrada da equipe exige motivo', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'escola', name: 'Escola Curumim', contractModes: ['grade'] },
      actor,
    )
    await expect(service.recordEntry(inst.id, 'ver', actor)).rejects.toThrow(
      InstitutionValidationError,
    )
    const entry = await service.recordEntry(inst.id, 'Ajudar a coordenação com as turmas', actor)
    expect(entry.actorId).toBe(actor.id)
    const detail = await service.get(inst.id)
    expect(detail.staffEntries).toHaveLength(1)
    expect('codes' in detail).toBe(false)
  })
})

describe('slug proposto', () => {
  test('slug sem acento, com mínimo de 3', () => {
    expect(slugFromName('Ateliê  Curumim!')).toBe('atelie-curumim')
    expect(slugFromName('Ip')).toBe('instituicao-ip')
    expect(slugFromName('!!!')).toBe('instituicao')
  })
})

describe('E2: o nome da unidade', () => {
  test('a escola ganha o nome da unidade, aparado; vazio ou nulo apaga; a clínica antiga não', async () => {
    const { service, repo } = setup()
    const escola = await service.create(
      { kind: 'escola', name: 'Escola Ipê Amarelo', contractModes: ['grade'] },
      actor,
    )
    expect(escola.unitName).toBeNull()
    expect((await service.update(escola.id, { unitName: '  Unidade   Centro ' })).unitName).toBe(
      'Unidade Centro',
    )
    expect((await service.update(escola.id, { unitName: '   ' })).unitName).toBeNull()
    await service.update(escola.id, { unitName: 'Unidade Norte' })
    expect((await service.update(escola.id, { unitName: null })).unitName).toBeNull()
    await expect(service.update(escola.id, { unitName: 'X' })).rejects.toThrow(
      InstitutionValidationError,
    )
    const clinica = await repo.createInstitution({
      kind: 'clinica',
      name: 'Clínica Antiga',
      slug: 'clinica-antiga',
      contractModes: ['codigo'],
      document: null,
      createdBy: actor.id,
    })
    if (!clinica) throw new Error('seed')
    await expect(service.update(clinica.id, { unitName: 'Unidade Sul' })).rejects.toThrow(
      'O Sistema Zero atende só escolas.',
    )
  })
})
