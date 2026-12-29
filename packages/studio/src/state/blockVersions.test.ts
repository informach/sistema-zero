import { describe, expect, it } from 'bun:test'
import { createEmptyProject, type Project } from '#core'
import { projectMetadataSnapshot } from '../core/projectMetadata'
import { prepareEditableStudioProject } from './editableProjectValidation'
import { assembleProjectRecord, projectToMetaRecord } from './projectStorageRecords'
import { sanitizeStoredBlockVersions, sanitizeStoredProject } from './projectValidation'
import { createStudioStores } from './studioStores'

/**
 * As versões nomeadas DENTRO do projeto de blocos (Construtor e Explorador, 11/12/2026): guardar
 * os blocos com nome e data, voltar a uma versão sem perder a de agora, e o projeto de antes (sem a
 * chave) abrindo e salvando igual.
 */
const ID = '01J0000000000000000000VBLK'

const blocos = (id: string) => ({
  szBehaviorAreasVersion: 7,
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'sz_frame_events',
        id: `area-${id}`,
        x: 40,
        y: 40,
        inputs: { CHILDREN: { block: { type: 'sz_js_on_click_anywhere', id } } },
      },
    ],
  },
})

function loja(blocksState: unknown = blocos('agora')) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project: { ...createEmptyProject(ID, 'Pega estrela'), blocksState },
    isDirty: false,
    saveError: null,
  })
  return stores.project
}

describe('versões dos blocos no projeto', () => {
  it('guardar põe os blocos de agora no projeto, com nome e data, e marca para salvar', () => {
    const store = loja()
    expect(store.getState().saveBlockVersion('Versão 1', 1000)).toBeNull()
    const project = store.getState().project as Project
    expect(project.blockVersions).toHaveLength(1)
    expect(project.blockVersions?.[0]).toMatchObject({
      name: 'Versão 1',
      createdAt: 1000,
      blocksState: blocos('agora'),
    })
    expect(store.getState().isDirty).toBe(true)
    // A versão é uma cópia: mexer nos blocos de agora não muda a guardada.
    expect(project.blockVersions?.[0]?.blocksState).not.toBe(project.blocksState)
    expect(store.getState().saveBlockVersion('   ')).toBe('Dê um nome curto para a versão.')
  })

  it('voltar troca os blocos e guarda antes os de agora como uma versão nova', () => {
    const store = loja(blocos('primeiro'))
    store.getState().saveBlockVersion('Funcionava', 1000)
    store.setState({
      project: { ...(store.getState().project as Project), blocksState: blocos('quebrado') },
    })
    const funcionava = (store.getState().project as Project).blockVersions?.[0]?.id ?? ''
    expect(store.getState().restoreBlockVersion(funcionava, 2000)).toBeNull()
    const project = store.getState().project as Project
    expect(project.blocksState).toEqual(blocos('primeiro'))
    expect(project.blockVersions?.map((v) => v.name)).toEqual([
      'Funcionava',
      'Antes de voltar a Funcionava',
    ])
    expect(project.blockVersions?.[1]?.blocksState).toEqual(blocos('quebrado'))
    expect(store.getState().restoreBlockVersion('nao-existe')).toBe(
      'Esta versão não está mais no projeto.',
    )
  })

  it('sem os blocos carregados, no Pro ou em observação, não guarda', () => {
    expect(loja(null).getState().saveBlockVersion('V')).toBe(
      'Espere os blocos carregarem e tente de novo.',
    )
    const pro = loja()
    pro.setState({ project: { ...(pro.getState().project as Project), kind: 'pro' } })
    expect(pro.getState().saveBlockVersion('V')).toBe('As versões valem nos projetos de blocos.')
    const observando = loja()
    observando.setState({ editingAccess: 'observer' })
    expect(observando.getState().saveBlockVersion('V')).toBe('Este projeto está em observação.')
  })

  it('as versões vão no registro leve do projeto e voltam na leitura', () => {
    const store = loja()
    store.getState().saveBlockVersion('Versão 1', 1000)
    const project = store.getState().project as Project
    const meta = projectToMetaRecord(project)
    expect((meta as { blockVersions?: unknown }).blockVersions).toEqual(project.blockVersions)
    const lido = assembleProjectRecord(
      ID,
      meta,
      { id: ID, files: project.files },
      { id: ID, ir: project.ir },
      undefined,
      { id: ID, blocksState: project.blocksState },
    )
    const aberto = sanitizeStoredProject(lido, ID)
    expect(aberto?.blockVersions).toEqual(project.blockVersions)
  })

  it('o documento da conta e do host leva as versões (o mesmo caminho da nuvem)', async () => {
    const store = loja()
    store.getState().saveBlockVersion('Versão 1', 1000)
    const project = store.getState().project as Project
    const host = await prepareEditableStudioProject(JSON.parse(JSON.stringify(project)))
    expect(host && 'blockVersions' in host ? host.blockVersions : null).toEqual(
      project.blockVersions ?? null,
    )
    expect(project.formatVersion).toBeDefined()
  })

  it('projeto de antes, sem versões, abre e salva sem a chave', async () => {
    const antigo = { ...createEmptyProject(ID, 'Antigo'), blocksState: blocos('a') }
    expect('blockVersions' in projectToMetaRecord(antigo)).toBe(false)
    expect(projectMetadataSnapshot(antigo).unknown).toEqual({})
    const aberto = sanitizeStoredProject(antigo, ID)
    expect(aberto && 'blockVersions' in aberto).toBe(false)
    const host = await prepareEditableStudioProject(antigo)
    expect(host && 'blockVersions' in host).toBe(false)
  })

  it('a versão que esta abertura não reconhece fica de fora sem impedir o projeto', () => {
    const boa = { id: 'v1', name: 'Boa', createdAt: 1, blocksState: blocos('b') }
    const estranha = {
      id: 'v2',
      name: 'De uma extensão que saiu',
      createdAt: 2,
      blocksState: { blocks: { languageVersion: 0, blocks: [{ type: 'bloco_que_nao_existe' }] } },
    }
    expect(sanitizeStoredBlockVersions([boa, estranha], [])?.map((v) => v.id)).toEqual(['v1'])
    expect(sanitizeStoredBlockVersions(undefined, [])).toBeUndefined()
    expect(sanitizeStoredBlockVersions('torto', [])).toBeUndefined()
    const aberto = sanitizeStoredProject(
      { ...createEmptyProject(ID, 'P'), blocksState: blocos('a'), blockVersions: [boa, estranha] },
      ID,
    )
    expect(aberto?.blockVersions?.map((v) => v.id)).toEqual(['v1'])
  })
})
