import 'server-only'
import { createHash } from 'node:crypto'
import { classifyPintaPaletteLibraryCreation } from '@sistemazero/core/creations'
import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import {
  type PensaActor,
  type PensaAssetSlot,
  type PensaCapabilities,
  PensaCapabilitiesSchema,
  type PensaCreationRef,
  type PensaKnowledgeReference,
  type PensaParticipantCapabilities,
  PensaProjectViewSchema,
  pensaRuntimeDimension,
} from '@sistemazero/core/pensa'
import type { MoldaAssetKind } from '@sistemazero/molda/assets'
import { MOLDA_TOOL_FAMILIES } from '@sistemazero/molda/tools'
import type { PintaAssetKind } from '@sistemazero/pinta/assets'
import { hasTool, learnerTools, moldaOpenBands } from '../../lib/learner-tools'
import { isPrivilegedRole } from '../../lib/studio-tier'
import type { CreationIndexView, SessionUser } from '../../lib/types'
import type { MembersClient } from '../clients'
import type { r2ReadCreationJson } from '../r2'
import { studioTierFromTools } from '../studio-unlocks'
import { PENSA_CATALOG_VERSION, pensaCatalog } from './catalog'
import { PensaUnavailable } from './errors'
import { inspectPensaGame } from './inspection'
import { redactPensaText } from './privacy'

type AssetKind = PensaAssetSlot['kind']
export const PINTA_KIND_FAMILY: Record<PintaAssetKind, AssetKind> = {
  'map-set': 'tilemap',
  'pixel-sprite': 'sprite',
  'vector-sprite': 'sprite',
  'pixel-background': 'background',
  'vector-background': 'background',
  tileset: 'tileset',
  'vector-tileset': 'tileset',
  tilemap: 'tilemap',
}
export const MOLDA_KIND_FAMILY: Record<MoldaAssetKind, AssetKind> = {
  model: 'model',
  texture: 'texture',
  sky: 'sky',
}
export interface PensaInventoryItem {
  name: string
  kind: AssetKind
  creation: PensaCreationRef
}

export function pensaInventory(
  tool: 'pinta' | 'molda',
  profileId: string,
  items: readonly CreationIndexView[],
): PensaInventoryItem[] {
  const kinds: Record<string, AssetKind> = tool === 'pinta' ? PINTA_KIND_FAMILY : MOLDA_KIND_FAMILY
  return items.flatMap((item) => {
    if (
      !('name' in item) ||
      item.deletedAt ||
      classifyPintaPaletteLibraryCreation({ tool, itemId: item.itemId, kind: item.kind }) !==
        'regular'
    )
      return []
    const kind = Object.hasOwn(kinds, item.kind) ? kinds[item.kind] : undefined
    return kind
      ? [
          {
            name: redactPensaText(item.name).text,
            kind,
            creation: {
              tool,
              profileId,
              creationId: item.itemId,
              saveRevision: String(item.revision),
              contentFingerprint: item.contentFingerprint ?? null,
            },
          },
        ]
      : []
  })
}

export type PensaContextMembers = Pick<
  MembersClient,
  'pensaTeamCapabilities' | 'pensaProjectView' | 'zappyKnowledgeSearch' | 'getMyCourseReadonly'
>

export async function loadPensaContext(
  members: PensaContextMembers,
  inputUser: SessionUser,
  inputActor: PensaActor,
  projectId: string,
  query: string,
  readGame?: typeof r2ReadCreationJson,
) {
  const actor = { ...inputActor }
  const user = {
    id: inputUser.id,
    role: inputUser.role,
    status: inputUser.status,
    hasProfile: Boolean(inputUser.activeProfile),
    profileAccountId: inputUser.activeProfile?.accountId,
    impersonating: Boolean(inputUser.act),
  }
  // Team preview, same rule as Members' `resolveKidsStaffPreviewActor`: an active privileged
  // role, never in a support session, either on the account itself or in a profile of its OWN
  // account (the Kids app makes staff pick a profile before Pensa). The role in a profile
  // session is the account's (Auth signs it from `pfl.accountId` after checking ownership).
  const staffSessionBase =
    actor.audience !== 'adult' &&
    actor.privileged &&
    actor.profileId === user.id &&
    user.status === 'active' &&
    !user.impersonating &&
    isPrivilegedRole(user.role)
  const ownAccountPreview =
    staffSessionBase && actor.profileId === actor.accountId && !user.hasProfile
  const ownProfilePreview =
    staffSessionBase && user.hasProfile && user.profileAccountId === actor.accountId
  // O adulto da equipe na própria conta (sem suporte): o Members manda as ferramentas da equipe.
  const ownAdultStaff =
    actor.audience === 'adult' &&
    actor.privileged &&
    actor.profileId === user.id &&
    actor.profileId === actor.accountId &&
    user.status === 'active' &&
    !user.impersonating &&
    isPrivilegedRole(user.role)
  /**
   * Defesa em profundidade: as ferramentas da equipe (`catalog: 'all'`) só valem para a própria
   * pessoa da equipe, numa sessão que o shell também confere. Em qualquer outro participante ou
   * sessão (suporte, perfil de outra conta, conta inativa), a resposta é recusada.
   */
  const staffToolsAllowed = (profileId: string) =>
    profileId === actor.profileId && (ownAccountPreview || ownProfilePreview || ownAdultStaff)
  const response = await members
    .pensaTeamCapabilities(
      actor,
      projectId,
      ownProfilePreview ? { staffSession: 'own-account' } : undefined,
    )
    .catch(() => {
      throw new PensaUnavailable(
        'Não consegui conferir os recursos do projeto. Sua ideia está guardada. Tente de novo.',
      )
    })
  if (response.status !== 200 || !response.body)
    throw new PensaUnavailable(
      'Não consegui conferir os recursos do projeto. Sua ideia está guardada. Tente de novo.',
    )
  const facts = response.body
  const view = facts.base
  const adult = actor.audience === 'adult'
  if (adult && view.project.audience !== 'adult')
    throw new PensaUnavailable('A plataforma está sendo atualizada. Tente novamente.')
  const inspection = facts.gameTicket
    ? await inspectPensaGame(
        facts.gameTicket,
        `pensa-${view.project.id.replaceAll('-', '')}`,
        readGame,
      )
    : null
  const authoring = inspection?.authoring ?? view.studioAuthoring
  // Trilhas por faixa (T8): as ferramentas de cada pessoa vêm do Members (a pré-visualização da
  // equipe já chega com todas e com a posse liberada); falta ou formato errado = indisponível.
  const toolsByProfile = new Map<string, LearnerToolsView>()
  for (const person of [facts.code, ...facts.art]) {
    if (toolsByProfile.has(person.profileId)) continue
    const tools = learnerTools(person)
    if (!tools || (tools.catalog === 'all' && !staffToolsAllowed(person.profileId)))
      throw new PensaUnavailable(
        'Não consegui conferir as ferramentas de uma pessoa da equipe. Tente de novo.',
      )
    toolsByProfile.set(person.profileId, tools)
  }
  const participantTools = (profileId: string) => {
    const tools = toolsByProfile.get(profileId)
    if (!tools) throw new PensaUnavailable('As ferramentas deste participante estão indisponíveis.')
    return tools
  }
  const available = (
    tool: 'pinta' | 'molda' | 'estudio-completo',
    owned: boolean,
    profileId: string,
  ) => owned && hasTool(participantTools(profileId), tool === 'estudio-completo' ? 'studio' : tool)
  if (adult && !facts.code.level) throw new PensaUnavailable('A jornada adulta está indisponível.')
  const tier = studioTierFromTools(participantTools(facts.code.profileId), facts.code.blocks)
  const catalog = pensaCatalog(tier, '3d')
  const moldaTools = (profileId: string) => {
    const open = moldaOpenBands(participantTools(profileId))
    return MOLDA_TOOL_FAMILIES.filter((tool) => open.includes(tool.band)).map((tool) => tool.id)
  }
  const code: PensaParticipantCapabilities = {
    profileId: facts.code.profileId,
    rank: facts.code.level,
    studio:
      available('estudio-completo', facts.code.access.studio, facts.code.profileId) &&
      (authoring === 'code' ? tier.pro : tier.hasPalette),
    studioAuthoring: authoring,
    pinta: available('pinta', facts.code.access.pinta, facts.code.profileId),
    molda: available('molda', facts.code.access.molda, facts.code.profileId),
    dimensions:
      authoring === 'code' ||
      tier.allowedExtensions.includes('game-3d') ||
      tier.allowedExtensions.includes('game-3d-advanced') ||
      tier.allowedExtensions.includes('world-3d')
        ? ['2d', '3d']
        : ['2d'],
    blockIds: catalog.blocks.map((block) => block.type).sort(),
    extensionIds: [...tier.allowedExtensions].sort(),
    moldaTools: moldaTools(facts.code.profileId),
    tutor: hasTool(participantTools(facts.code.profileId), 'ai'),
  }
  const participants = new Map<string, PensaParticipantCapabilities>([[code.profileId, code]])
  for (const artist of facts.art) {
    if (artist.profileId === code.profileId) continue
    if (adult && !artist.level)
      throw new PensaUnavailable(
        'Não consegui conferir os recursos de uma pessoa das artes. Tente de novo.',
      )
    participants.set(artist.profileId, {
      profileId: artist.profileId,
      rank: artist.level,
      studio: false,
      studioAuthoring: authoring,
      pinta: available('pinta', artist.access.pinta, artist.profileId),
      molda: available('molda', artist.access.molda, artist.profileId),
      dimensions: [],
      blockIds: [],
      extensionIds: [],
      moldaTools: moldaTools(artist.profileId),
      tutor: false,
    })
  }
  const resourceFacts = {
    catalogVersion: PENSA_CATALOG_VERSION,
    programmerProfileId: code.profileId,
    participants: [...participants.values()].sort((a, b) => a.profileId.localeCompare(b.profileId)),
    observedGame: inspection
      ? {
          authoring: inspection.authoring,
          runtimeExtensionId: inspection.runtimeExtensionId,
          installedExtensionIds: [...inspection.installedExtensionIds].sort(),
        }
      : null,
  }
  const capabilities: PensaCapabilities = PensaCapabilitiesSchema.parse({
    catalogVersion: resourceFacts.catalogVersion,
    programmerProfileId: code.profileId,
    participants: resourceFacts.participants,
    fingerprint: createHash('sha256').update(JSON.stringify(resourceFacts)).digest('hex'),
    observedGame: inspection
      ? {
          creation: {
            tool: 'studio',
            profileId: code.profileId,
            creationId: inspection.creationId,
            saveRevision: inspection.saveRevision,
            contentFingerprint: inspection.contentFingerprint,
          },
          authoring: inspection.authoring,
          dimension:
            pensaRuntimeDimension(inspection.runtimeExtensionId) ??
            view.revision?.definition.dimension ??
            view.draft?.definition?.dimension ??
            '2d',
          runtimeExtensionId: inspection.runtimeExtensionId,
          installedExtensionIds: inspection.installedExtensionIds,
        }
      : null,
  })
  const inventory = [
    ...(code.pinta ? pensaInventory('pinta', code.profileId, facts.code.creations.pinta) : []),
    ...(code.molda ? pensaInventory('molda', code.profileId, facts.code.creations.molda) : []),
  ]
  const references: PensaKnowledgeReference[] = catalog.documents.map((document) => ({
    kind: 'manual',
    id: document.extension,
    title: document.title,
    href: null,
  }))
  const sources: Array<{ id: string; text: string }> = []
  const knowledge = query.trim()
    ? await members
        .zappyKnowledgeSearch(redactPensaText(query).text.slice(0, 1000), 5)
        .catch(() => null)
    : null
  if (knowledge) {
    if (knowledge.status === 200 && knowledge.body) {
      for (const hit of knowledge.body.hits) {
        if (hit.kind === 'help-tutorial') {
          references.push({
            kind: 'help',
            id: hit.slug,
            title: hit.title,
            href: `/como-fazer/${encodeURIComponent(hit.slug)}`,
          })
          sources.push({ id: hit.slug, text: hit.content })
        } else {
          const course = await members.getMyCourseReadonly(hit.courseSlug).catch(() => null)
          const lesson =
            course?.status === 200
              ? course.body?.modules
                  .flatMap((module) => module.lessons)
                  .find((item) => item.id === hit.lessonId)
              : undefined
          references.push({
            kind: 'lesson',
            id: hit.lessonId,
            title: hit.lessonTitle,
            href:
              lesson && (!('locked' in lesson) || !lesson.locked)
                ? `/cursos/${encodeURIComponent(hit.courseSlug)}/aulas/${encodeURIComponent(hit.lessonId)}`
                : null,
          })
          if (lesson && (!('locked' in lesson) || !lesson.locked))
            sources.push({ id: hit.lessonId, text: hit.content })
        }
      }
    } else console.info('[pensa] conhecimento indisponível', { status: knowledge.status })
  }
  const resolved = await members.pensaProjectView(actor, projectId, capabilities)
  if (resolved.status !== 200 || !resolved.body)
    throw new PensaUnavailable(
      'Não consegui atualizar o caminho deste projeto. Sua ideia está guardada.',
      'RESOURCES_UNAVAILABLE',
      resolved.status === 403 || resolved.status === 404 ? resolved.status : 503,
    )
  return {
    capabilities,
    blocks: catalog.blocks,
    documents: catalog.documents,
    references,
    sources,
    inventory,
    gameTicket: facts.gameTicket,
    view: PensaProjectViewSchema.parse(resolved.body),
  }
}
export type PensaContext = Awaited<ReturnType<typeof loadPensaContext>>
