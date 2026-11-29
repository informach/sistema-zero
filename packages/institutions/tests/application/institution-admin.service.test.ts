import { describe, expect, test } from 'bun:test'
import { INSTITUTION_CODE_PATTERN } from '@sistemazero/core/institutions'
import {
  codeFromName,
  InstitutionAdminService,
  slugFromName,
} from '../../src/application/institution-admin.service'
import {
  InstitutionCodeTakenError,
  InstitutionNotFoundError,
  InstitutionValidationError,
} from '../../src/domain/institution'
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
        kind: 'clinica',
        name: '  Clínica   Girassol ',
        contractModes: ['codigo', 'codigo'],
        document: '11.222.333/0001-81',
      },
      actor,
    )
    expect(created.name).toBe('Clínica Girassol')
    expect(created.slug).toBe('clinica-girassol')
    expect(created.contractModes).toEqual(['codigo'])
    expect(created.document).toBe('11222333000181')
    expect(created.status).toBe('preparando')
  })

  test('slug repetido ganha um sufixo', async () => {
    const { repo, service } = setup()
    repo.takenSlugs.add('colegio-ipe')
    const created = await service.create(
      { kind: 'escola', name: 'Colégio Ipê', contractModes: ['codigo'] },
      actor,
    )
    expect(created.slug).toMatch(/^colegio-ipe-[a-z0-9]{4}$/)
  })

  test('recusa grade fora da escola, tipo e CNPJ inválidos', async () => {
    const { service } = setup()
    await expect(
      service.create({ kind: 'clinica', name: 'Clínica X', contractModes: ['grade'] }, actor),
    ).rejects.toThrow(InstitutionValidationError)
    await expect(
      service.create({ kind: 'hospital', name: 'Hospital', contractModes: ['codigo'] }, actor),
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

describe('código da instituição', () => {
  test('o escolhido pela equipe é normalizado', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'clinica', name: 'Clínica Girassol', contractModes: ['codigo'] },
      actor,
    )
    const code = await service.createCode(inst.id, 'girassol criar', actor)
    expect(code.code).toBe('GIRASSOL-CRIAR')
  })

  test('código repetido é 409 e código inválido é 400', async () => {
    const { repo, service } = setup()
    const inst = await service.create(
      { kind: 'clinica', name: 'Clínica Girassol', contractModes: ['codigo'] },
      actor,
    )
    repo.takenCodes.add('GIRASSOL-CRIAR')
    await expect(service.createCode(inst.id, 'GIRASSOL-CRIAR', actor)).rejects.toThrow(
      InstitutionCodeTakenError,
    )
    await expect(service.createCode(inst.id, 'a!', actor)).rejects.toThrow(
      InstitutionValidationError,
    )
  })

  test('sem código escolhido, propõe um a partir do nome', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'escola', name: 'Colégio Araucária', contractModes: ['grade', 'codigo'] },
      actor,
    )
    const code = await service.createCode(inst.id, undefined, actor)
    expect(code.code).toMatch(/^ARAUCARIA-[A-Z0-9]{4}$/)
    expect(INSTITUTION_CODE_PATTERN.test(code.code)).toBe(true)
  })

  test('instituição inexistente é 404', async () => {
    const { service } = setup()
    await expect(
      service.createCode('00000000-0000-4000-8000-999999999999', 'ABCD', actor),
    ).rejects.toThrow(InstitutionNotFoundError)
  })
})

describe('editar e entrar no espaço', () => {
  test('a situação muda e a grade continua só na escola', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'clinica', name: 'Clínica Girassol', contractModes: ['codigo'] },
      actor,
    )
    const updated = await service.update(inst.id, { status: 'em_uso' })
    expect(updated.status).toBe('em_uso')
    await expect(service.update(inst.id, { contractModes: ['grade'] })).rejects.toThrow(
      InstitutionValidationError,
    )
    await expect(service.update(inst.id, { status: 'ativa' })).rejects.toThrow(
      InstitutionValidationError,
    )
  })

  test('a entrada da equipe exige motivo', async () => {
    const { service } = setup()
    const inst = await service.create(
      { kind: 'parceira', name: 'Ateliê Curumim', contractModes: ['vagas', 'programa'] },
      actor,
    )
    await expect(service.recordEntry(inst.id, 'ver', actor)).rejects.toThrow(
      InstitutionValidationError,
    )
    const entry = await service.recordEntry(inst.id, 'Ajudar a coordenação com o plano', actor)
    expect(entry.actorId).toBe(actor.id)
    expect((await service.get(inst.id)).staffEntries).toHaveLength(1)
  })
})

describe('slug e código propostos', () => {
  test('slug sem acento, com mínimo de 3', () => {
    expect(slugFromName('Ateliê  Curumim!')).toBe('atelie-curumim')
    expect(slugFromName('Ip')).toBe('instituicao-ip')
    expect(slugFromName('!!!')).toBe('instituicao')
  })

  test('código pula as palavras do tipo', () => {
    expect(codeFromName('Clínica Girassol')).toMatch(/^GIRASSOL-[A-Z0-9]{4}$/)
    expect(codeFromName('Escola')).toMatch(/^ESPACO-[A-Z0-9]{4}$/)
  })
})
