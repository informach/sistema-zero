import type { AgeBand } from '@sistemazero/core/age-bands'
import { type ReactNode, useEffect, useState } from 'react'
import { MoldaHostChromeProvider } from '../../../molda/src/components/hostChrome'
import { MoldaApp } from '../../../molda/src/components/MoldaApp'
import type { MoldaAsset } from '../../../molda/src/core/model'
import { createMemoryPersistence as createMoldaMemory } from '../../../molda/src/state/memoryPersistence'
import { getDefaultMoldaPersistence } from '../../../molda/src/state/persistence'
import { findTemplate as findMoldaTemplate } from '../../../molda/src/templates/catalog'
import '../../../molda/src/styles/molda.css'
import {
  type PensaBoardDocument,
  type PensaBoardNode,
  pensaBoardNode,
  pensaBoardThumb,
} from '@sistemazero/core/pensa'
import {
  FAISCA_HISTORIAS_PRONTAS,
  quadroDaHistoria,
} from '../../../pensa/src/board/faisca/historiasProntas'
import { faiscaStarterBoard } from '../../../pensa/src/board/faiscaStarterBoard'
import { HISTORIAS_DO_EXPLORADOR, ideiaDaHistoria } from '../../../pensa/src/board/galeria/quadros'
import { PensaBoardApp } from '../../../pensa/src/board/PensaBoardApp'
import { PensaHostChromeProvider } from '../../../pensa/src/components/hostChrome'
import { PensaApp } from '../../../pensa/src/components/PensaApp'
import { PensaApiError, type PensaHostAdapter } from '../../../pensa/src/core/types'
import '../../../pensa/src/styles/pensa.css'
import { PintaHostChromeProvider } from '../../../pinta/src/components/hostChrome'
import { PintaApp } from '../../../pinta/src/components/PintaApp'
import { PintaStorageBudgetError } from '../../../pinta/src/core/localStorageErrors'
import type { PintaAsset } from '../../../pinta/src/core/project'
import { createMemoryPersistence } from '../../../pinta/src/state/memoryPersistence'
import { findTemplate, type PintaTemplateId } from '../../../pinta/src/templates/catalog'
import { montarModeloDaCenaViva } from '../../../pinta/src/templates/cenaViva'
import '../../../pinta/src/styles/pinta.css'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { studioPresentationForTier } from '../../../member-shell/src/lib/studio-presentation'
import { createEmptyProject } from '../../../studio/src/core/project'
import { ProjectList } from '../../../studio/src/projects/ProjectList'
import { pythonEnvironmentFixture } from '../../../studio/src/state/fixtures/pythonEnvironment'
import { persistProject, setStorageNamespace } from '../../../studio/src/state/persistence'
import { StudioHostChromeProvider } from '../../../studio/src/studio/host-chrome'

const DIA = 86_400_000
const AGORA = Date.now()
const chrome = {
  menu: null,
  status: null,
  back: { label: 'Voltar para Criar', href: '/criar', onNavigate() {} },
  account: { label: 'Guardado na sua conta' },
}

/** As marcas de um servidor de mentira: tirar guarda por 30 dias, trazer de volta apaga a marca. */
function marcasDeMentira(tirados: readonly string[] = []) {
  let removed = tirados.map((itemId, i) => ({
    id: `marca-${itemId}`,
    itemId,
    expiresAt: new Date(AGORA + (30 - i * 12) * DIA).toISOString(),
  }))
  return {
    list: async () => ({ checkedAt: new Date(AGORA).toISOString(), removed, renames: [] }),
    remove: async (itemId: string) => {
      removed = [
        { id: `marca-${itemId}`, itemId, expiresAt: new Date(AGORA + 30 * DIA).toISOString() },
        ...removed.filter((m) => m.itemId !== itemId),
      ]
    },
    resolve: async (id: string) => {
      removed = removed.filter((m) => m.id !== id)
    },
  }
}

/* ------------------------------------------------------------------ Pinta */
function doCatalogo(id: PintaTemplateId): PintaAsset[] {
  return findTemplate(id)?.build().assets ?? []
}
function desenhos(): PintaAsset[] {
  const lista: [PintaAsset | undefined, string, string, number][] = [
    [montarModeloDaCenaViva('sapo'), 'dragao-verde', 'Dragão verde', 1],
    [montarModeloDaCenaViva('gato'), 'gato-laranja', 'Gato laranja', 2],
    [doCatalogo('fantasminha')[0], 'fantasminha', 'Fantasminha', 3],
    [doCatalogo('heroi')[0], 'heroi-corajoso', 'Herói corajoso', 4],
    [doCatalogo('slime')[0], 'slime-feliz', 'Slime feliz', 5],
    [doCatalogo('ceu-com-sol')[0], 'meu-ceu', 'Meu céu', 6],
    [montarModeloDaCenaViva('peixe'), 'peixe-torto', '', 9],
  ]
  const saida = lista.flatMap(([asset, name, title, dias]) =>
    asset ? [{ ...asset, name, ...(title ? { title } : {}), updatedAt: AGORA - dias * DIA }] : [],
  )
  const fase = doCatalogo('fase-plataforma').map((asset, i) => ({
    ...asset,
    updatedAt: AGORA - (7 + i) * DIA,
  }))
  return [...saida, ...fase]
}

/** As cenas com um desenho já aberto. */
const ABERTOS: Record<string, string> = { vetor: 'dragao-verde', pixel: 'heroi-corajoso' }

function pinta(cena: string, faixa: AgeBand): ReactNode {
  const todos = cena === 'vazia' ? [] : desenhos()
  const base = createMemoryPersistence(
    cena === 'muitos'
      ? [
          ...todos,
          ...Array.from({ length: 9 }, (_, i) => ({
            ...montarModeloDaCenaViva('estrela'),
            name: `estrela-${i + 1}`,
            updatedAt: AGORA - (20 + i) * DIA,
          })),
        ]
      : todos,
  )
  const tirado = todos.find((a) => a.name === 'peixe-torto')?.id
  const aberto = todos.find((a) =>
    cena === 'mapa' ? a.kind === 'tilemap' : a.name === ABERTOS[cena],
  )?.id
  const persistence =
    cena === 'falha'
      ? {
          ...base,
          listGalleryIndex: async () => {
            throw new Error('sem rede')
          },
          listAllAssets: async () => {
            throw new Error('sem rede')
          },
        }
      : cena === 'naocriou' || cena === 'cheio'
        ? {
            ...base,
            persistAsset: async () => {
              throw cena === 'cheio' ? new PintaStorageBudgetError(0) : new Error('não gravou')
            },
          }
        : cena === 'versao'
          ? {
              ...base,
              subscribe: () => () => {},
              getReadIssues: () => [
                { id: 'nova', name: 'vila', status: 'unsupported' as const, version: 99 },
              ],
            }
          : cena === 'mudancas'
            ? {
                ...base,
                needsRetainedRecovery: () => true,
                describeRetainedRecovery: async () => [],
                loadRetainedRecoveryFiles: async () => new Map(),
              }
            : base
  return (
    <PintaHostChromeProvider value={chrome}>
      <PintaApp
        persistence={persistence}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', faixa),
          studioOwned: true,
          onOpenStudio() {},
          sendToStudio: async () => ({ ok: true }),
          drawingMarks: marcasDeMentira(tirado ? [tirado] : []),
          ...(cena === 'sumiu' ? { initialAssetId: 'nao-existe' } : {}),
          ...(aberto ? { initialAssetId: aberto } : {}),
          ...(cena === 'missao'
            ? {
                initialIntent: {
                  projectRef: { id: 'plano', name: 'O robô e o foguete' },
                  artKind: 'sprite' as const,
                  style: 'either' as const,
                },
              }
            : {}),
        }}
      />
    </PintaHostChromeProvider>
  )
}

/* ---------------------------------------------------------------- Estúdio */
async function estudio(cena: string, faixa: AgeBand): Promise<ReactNode> {
  const nomes = [
    'O robô e o foguete',
    'Chuva de estrelas',
    'O gato e a bola',
    'Festa dos peixes',
    'Pulo do sapo',
    'Corre, robô!',
    ...(cena === 'muitos' ? Array.from({ length: 14 }, (_, i) => `Ilha ${i + 1}`) : []),
    'Jogo velho',
  ]
  const ids = nomes.map((_, i) => `01J0000000000000000000GA${String(i).padStart(2, '0')}`)
  // Um armazenamento novo a cada cena: apagar deixaria a marca de apagado no caminho.
  setStorageNamespace(`prova-${Date.now()}`)
  if (cena !== 'vazia')
    for (const [i, nome] of nomes.entries()) {
      const id = ids[i]
      if (id)
        await persistProject({
          ...createEmptyProject(id, nome),
          updatedAt: AGORA - (i + 1) * DIA,
        })
    }
  // Conta de teste com as conquistas de cada prancha e sem abrir o interpretador.
  const comCodigo = ['arquiteto', 'visionario', 'realizador'].includes(faixa)
  const allowedExtensions = [
    'cena-viva',
    'jogo-de-treino',
    'game-2d',
    ...(faixa === 'construtor' ? [] : ['game-3d', 'world-3d']),
    ...(comCodigo ? ['game-2d-advanced', 'game-3d-advanced'] : []),
  ]
  const python = comCodigo ? await pythonEnvironmentFixture('classic') : null
  const contexto = python && {
    catalog: python.environment.catalog,
    runtime: python.project.runtime,
    releaseStatus: 'active' as const,
  }
  const ultimo = ids[ids.length - 1]
  return (
    <StudioHostChromeProvider value={chrome}>
      <div className="sz-studio-root min-h-0 flex-1 overflow-y-auto">
        <ProjectList
          onOpenProject={() => {}}
          theme="light"
          {...(faixa === 'faisca' || faixa === 'explorador'
            ? {
                cenaVivaCreation: faixa,
                allowedExtensions: ['cena-viva', 'game-2d', 'game-3d'],
              }
            : {
                allowedExtensions,
                extensionPresentation: studioPresentationForTier({
                  allowedExtensions,
                  presentationPolicy: { band: faixa, catalog: 'earned' },
                }),
                professional: comCodigo,
                pythonCreation: contexto
                  ? {
                      environments: [
                        {
                          kind: 'classic' as const,
                          key: contexto.runtime.manifestSha256,
                          label: 'Python',
                          context: contexto,
                        },
                      ],
                      prepare: async () => contexto,
                    }
                  : undefined,
              })}
          gameMarks={marcasDeMentira(cena === 'vazia' || !ultimo ? [] : [ultimo])}
        />
      </div>
    </StudioHostChromeProvider>
  )
}

/* ------------------------------------------------------------------ Molda */
function MoldaAberto({ faixa, modelo }: { faixa: AgeBand; modelo: MoldaAsset }): ReactNode {
  const [guardado, setGuardado] = useState(false)
  useEffect(() => {
    void getDefaultMoldaPersistence()
      .save(modelo)
      .then(() => setGuardado(true))
  }, [modelo])
  return guardado ? (
    <MoldaHostChromeProvider value={chrome}>
      <MoldaApp
        adapter={{
          presentation: creatorPedagogicalPresentation('molda', faixa),
          studioOwned: true,
          onOpenStudio() {},
          initialAssetId: modelo.id,
        }}
      />
    </MoldaHostChromeProvider>
  ) : null
}
function molda(cena: string, faixa: AgeBand): ReactNode {
  const nomes = ['casa-da-praia', 'carro-azul', 'arvore-grande', 'foguete-veloz', 'meus-cristais']
  const ordem = ['casa', 'carro', 'arvore', 'nave', 'cristal', 'personagem'] as const
  const modelos =
    cena === 'vazia'
      ? []
      : ordem.flatMap((id, i) => {
          const modelo = findMoldaTemplate(id)?.build()
          return modelo
            ? [{ ...modelo, name: nomes[i] ?? 'teste-do-bloco', updatedAt: AGORA - (i + 1) * DIA }]
            : []
        })
  // Aberto, o modelo é lido do navegador, como no app.
  if (cena === 'dentro' && modelos[0]) return <MoldaAberto faixa={faixa} modelo={modelos[0]} />
  const base = createMoldaMemory(modelos)
  const tirado = modelos.find((m) => m.name === 'teste-do-bloco')?.id
  const persistence = {
    ...base,
    ...(cena === 'falha'
      ? {
          listSummaries: async () => {
            throw new Error('sem rede')
          },
          loadAll: async () => {
            throw new Error('sem rede')
          },
        }
      : {}),
    ...(cena === 'naocriou'
      ? {
          save: async () => {
            throw new Error('não gravou')
          },
        }
      : {}),
    ...(cena === 'guardadas' || cena === 'versao'
      ? {
          getReadIssues: () => [
            {
              id: 'quebrada',
              name: 'casa-do-gato',
              status: cena === 'versao' ? ('unsupported' as const) : ('invalid' as const),
            },
          ],
        }
      : {}),
  }
  return (
    <MoldaHostChromeProvider value={chrome}>
      <MoldaApp
        persistence={persistence}
        adapter={{
          presentation: creatorPedagogicalPresentation('molda', faixa),
          studioOwned: true,
          onOpenStudio() {},
          onOpenCenarios: faixa === 'faisca' || faixa === 'explorador' ? undefined : () => {},
          modelMarks: marcasDeMentira(tirado ? [tirado] : []),
          ...(cena === 'sumiu' ? { initialAssetId: 'nao-existe' } : {}),
        }}
      />
    </MoldaHostChromeProvider>
  )
}

/* ------------------------------------------------------------------ Pensa */
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
function comFigura(doc: PensaBoardDocument, quadro: string, figura: string): PensaBoardDocument {
  const grupo = doc.nodes.find((node) => node.kind === 'group' && node.text === quadro)
  if (!grupo) throw new Error(quadro)
  return {
    ...doc,
    nodes: [
      ...doc.nodes,
      {
        ...pensaBoardNode('text', grupo.x + 40, 200),
        labels: [`figura:${figura}`],
        groupId: grupo.id,
      },
    ],
  }
}
function historia(i: number, titulo: string, acontece?: string, final?: string) {
  const pronta = HISTORIAS_DO_EXPLORADOR[i]
  if (!pronta) throw new Error('história')
  let doc = ideiaDaHistoria(pronta, titulo)
  if (acontece) doc = comFigura(doc, 'Acontece', acontece)
  if (final) doc = comFigura(doc, 'Final', final)
  return doc
}
/** Um quadro com os quatro tipos, um grupo com ideias dentro e as ligações entre elas. */
function planoDoJogo(): PensaBoardDocument {
  const no = (
    texto: string,
    x: number,
    y: number,
    resto: Partial<PensaBoardNode> = {},
  ): PensaBoardNode => ({ ...pensaBoardNode('text', x, y), text: texto, ...resto })
  const grupo: PensaBoardNode = { ...pensaBoardNode('group', 24, 24), text: 'A fazer' }
  const heroi = no('Desenhar o herói no Pinta', 44, 74, { groupId: grupo.id })
  const fase = no('Montar a fase 2', 44, 164, { groupId: grupo.id })
  const duvida = no('Quantas chaves abrem a porta?', 380, 60, {
    role: 'question',
    labels: ['porta'],
  })
  const chaves = no('A porta pede duas chaves', 380, 260, { role: 'alternative' })
  const decisao = no('Uma chave em cada fase.\nTestei com três amigos.', 740, 260, {
    role: 'decision',
  })
  const ficha = no('Ficha do herói\nNome: Sapo saltador\nCor: verde', 740, 40)
  const ligar = (de: PensaBoardNode, ate: PensaBoardNode, label = '') => ({
    id: crypto.randomUUID(),
    from: de.id,
    to: ate.id,
    label,
  })
  return {
    version: 1,
    title: 'Plano do jogo',
    nodes: [grupo, heroi, fase, duvida, chaves, decisao, ficha],
    links: [ligar(fase, duvida, 'acontece na'), ligar(duvida, chaves), ligar(chaves, decisao)],
  }
}
function historiaCheia(): PensaBoardDocument {
  const [sapo] = FAISCA_HISTORIAS_PRONTAS
  if (!sapo) throw new Error('história')
  return quadroDaHistoria(sapo)
}
/** Cenas com um quadro aberto: a primeira ideia da lista. */
const QUADRO_ABERTO = ['dentro', 'comeco']
function pensa(cena: string, faixa: AgeBand): ReactNode {
  const docs =
    cena === 'vazia'
      ? []
      : [
          historia(0, 'O sapo e o robô', 'robo'),
          historia(1, 'Gato na praia', 'estrela', 'gato'),
          historia(2, 'Foguete à noite', 'foguete'),
          historia(3, 'O cachorro sumiu'),
          historia(0, 'Festa dos peixes', 'peixe', 'estrela'),
          historia(1, 'Ideia velha'),
        ]
  if (cena === 'pronta') docs.unshift(docs.splice(4, 1)[0] as PensaBoardDocument)
  if (cena === 'comeco') docs.unshift(faiscaStarterBoard())
  if (cena === 'dentro') docs.unshift(faixa === 'faisca' ? historiaCheia() : planoDoJogo())
  const quadros = new Map(
    docs.map((document, i) => [
      uuid(i + 1),
      {
        id: uuid(i + 1),
        revision: 1,
        updatedAt: new Date(AGORA - (i + 1) * DIA).toISOString(),
        document,
      },
    ]),
  )
  const atual = quadros.get(uuid(1))
  const versoes =
    atual && cena === 'dentro'
      ? [12, 11, 10, 9].map((revision, i) => {
          const nodes = atual.document.nodes.slice(0, Math.max(1, atual.document.nodes.length - i))
          const ids = new Set(nodes.map((n) => n.id))
          const links = atual.document.links.filter((l) => ids.has(l.from) && ids.has(l.to))
          return {
            ...atual,
            revision,
            updatedAt: new Date(AGORA - (i + 1) * DIA).toISOString(),
            document: { ...atual.document, nodes, links },
          }
        })
      : []
  if (atual && versoes.length) atual.revision = 13
  const plano = (n: number, name: string, feitas: number, amigos: number) => ({
    project: {
      id: uuid(100 + n),
      name,
      status: 'active',
      paused: false,
      metadataRevision: 1,
      ownerProfileId: uuid(200),
      teamRevision: 1,
      executionRevision: 1,
      createdAt: new Date(AGORA - DIA).toISOString(),
      updatedAt: new Date(AGORA - DIA).toISOString(),
    },
    summary: null,
    completedMissions: feitas,
    totalMissions: 5,
    needsReview: 0,
    lifecycle: 'building',
    memberCount: amigos,
  })
  const transport = {
    async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
      const responder = (valor: unknown) => valor as T
      if (path === '/boards') {
        if (cena === 'falha') throw new PensaApiError('fora', 503, 'X')
        return responder(
          [...quadros.values()].map(({ document, ...q }) => ({
            ...q,
            title: document.title,
            thumb: pensaBoardThumb(document),
            faisca: null,
          })),
        )
      }
      if (atual && path === `/boards/${atual.id}/versions`) {
        return responder(
          versoes.map(({ id, revision, updatedAt, document }) => ({
            id,
            revision,
            updatedAt,
            title: document.title,
            nodeCount: document.nodes.length,
            linkCount: document.links.length,
          })),
        )
      }
      const versao = versoes.find(
        ({ id, revision }) => path === `/boards/${id}/versions/${revision}`,
      )
      if (versao) return responder(versao)
      if (path.startsWith('/boards/')) {
        const id = path.slice(8)
        if (init?.method === 'PUT') {
          if (cena === 'naocriou') throw new PensaApiError('fora', 503, 'X')
          const { document } = init.body as { document: PensaBoardDocument }
          const board = { id, revision: 1, updatedAt: new Date(AGORA).toISOString(), document }
          quadros.set(id, board)
          return responder({ board, conflict: false })
        }
        const quadro = quadros.get(id)
        if (!quadro) throw new PensaApiError('não achei', 404, 'NOT_FOUND')
        return responder(quadro)
      }
      if (path === '/projects/join') throw new PensaApiError('não vale', 404, 'NOT_FOUND')
      if (path.startsWith('/projects?status=active'))
        return responder(
          cena === 'desligado' && faixa !== 'explorador'
            ? []
            : [plano(1, 'Chuva de estrelas', 1, 0), plano(2, 'A volta do cachorro', 3, 1)],
        )
      if (path.startsWith('/projects?')) return responder([])
      throw new PensaApiError('fora', 503, 'X')
    },
  }
  const adapter: PensaHostAdapter = {
    transport,
    viewerId: 'prova',
    mode: 'kids',
    theme: 'light',
    aiAllowed: cena !== 'desligado',
    ...(cena === 'desligado' ? { aiOff: 'familia' as const } : {}),
    onOpenMission() {},
    onOpenGame() {},
    onOpenStudio: async () => {},
    ideasInStudio: async () => [uuid(2)],
    ideaMarks: marcasDeMentira(cena === 'vazia' ? [] : [uuid(6)]),
  }
  return (
    <PensaHostChromeProvider value={chrome}>
      {cena === 'planos' || cena === 'desligado' ? (
        <PensaApp adapter={adapter} onOpenBoards={() => {}} />
      ) : (
        <PensaBoardApp
          adapter={adapter}
          presentation={creatorPedagogicalPresentation('pensa', faixa)}
          aiAllowed
          initialBoardId={
            cena === 'sumiu' ? uuid(99) : QUADRO_ABERTO.includes(cena) ? uuid(1) : null
          }
          onOpenPlanner={() => {}}
        />
      )}
    </PensaHostChromeProvider>
  )
}

export const TELAS_DAS_GALERIAS: Record<
  string,
  (cena: string, faixa: AgeBand) => ReactNode | Promise<ReactNode>
> = { estudio, pinta, molda, pensa }
