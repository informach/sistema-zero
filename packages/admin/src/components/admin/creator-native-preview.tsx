'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreatorCapability,
  creatorPedagogicalPresentation,
  learnerToolsView,
  type PedagogicalCreatorTool,
} from '@sistemazero/core/creator-tools'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'
import { cenaVivaEditorSetup } from '@sistemazero/member-shell/lib/cena-viva-band'
import {
  moldaToolAccessFromTools,
  pintaAllowToolsFromTools,
} from '@sistemazero/member-shell/lib/learner-tools'
import { MoldaPreview } from '@sistemazero/molda/preview'
import { PensaBoardApp } from '@sistemazero/pensa'
import { createLessonAsset, PintaLesson } from '@sistemazero/pinta/lesson'
import { SERVER_BLOCK_CATALOG, StudioEditor } from '@sistemazero/studio'
import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import {
  createPedagogicalPreviewProject,
  pedagogicalPreviewExtensionName,
} from '@sistemazero/studio/pedagogical-preview'
import { Button } from '@sistemazero/ui/button'
import { Select } from '@sistemazero/ui/select'
import { useState } from 'react'
import { createPreviewBoardTransport } from '@/lib/creator-preview-board'

/** Native editors with no account, remote persistence, progress callback or AI provider. */
export default function CreatorNativePreview({
  tool,
  band,
  capabilities,
  courseBlocks = [],
}: {
  tool: PedagogicalCreatorTool
  band: AgeBand
  capabilities: readonly CreatorCapability[]
  courseBlocks?: readonly string[]
}) {
  const [earnedBlocks, setEarnedBlocks] = useState<readonly string[]>(courseBlocks)
  const [engine, setEngine] = useState<string>(studioEssentialPackage(band)?.extensionId ?? '')
  const [studioProject, setStudioProject] = useState(() =>
    createPedagogicalPreviewProject(band, crypto.randomUUID()),
  )
  const [memory] = useState(() => ({
    pensa: createPreviewBoardTransport(),
    pinta: createLessonAsset('vector-sprite', 256, 'Desenho da prévia'),
  }))
  const presentation = creatorPedagogicalPresentation(tool, band)
  const view = learnerToolsView({
    band,
    ageBand: band,
    policy: new Map([[band, [...capabilities]]]),
    retained: [],
    legacyJourney: [],
  })
  const pack = studioEssentialPackage(band)
  const cena = cenaVivaEditorSetup(
    band === 'faisca' || band === 'explorador' ? band : null,
    studioProject,
  )
  const blocks = [...new Set([...(pack?.blocks ?? []), ...earnedBlocks])]
  const extensions = [
    ...new Set(
      SERVER_BLOCK_CATALOG.filter((entry) => blocks.includes(entry.type)).flatMap((entry) =>
        entry.extension && !STUDIO_UNRELEASED_EXTENSION_IDS.includes(entry.extension)
          ? [entry.extension]
          : [],
      ),
    ),
  ]
  const engines = [
    ...(SERVER_BLOCK_CATALOG.some((block) => !block.extension && blocks.includes(block.type))
      ? ['']
      : []),
    ...extensions,
  ]
  if (tool === 'pinta')
    return (
      <PintaLesson
        persistence="none"
        initialAsset={memory.pinta}
        presentation={presentation}
        allowTools={pintaAllowToolsFromTools(view)}
      />
    )
  if (tool === 'molda')
    return <MoldaPreview presentation={presentation} toolAccess={moldaToolAccessFromTools(view)} />
  if (tool === 'pensa')
    return (
      <PensaBoardApp
        presentation={presentation}
        aiAllowed={false}
        adapter={{
          viewerId: 'editorial-preview',
          boardStorage: 'temporary',
          mode: band === 'realizador' ? 'adult' : 'kids',
          transport: memory.pensa,
          onOpenGame: () => {},
          onOpenMission: () => {},
        }}
      />
    )
  return (
    <div className="flex h-full flex-col gap-3">
      <label className="grid max-w-lg gap-1 text-sm font-semibold">
        Simular bloco conquistado em curso
        <Select
          value=""
          onChange={(event) => {
            const value = event.target.value
            if (SERVER_BLOCK_CATALOG.some((block) => block.type === value))
              setEarnedBlocks((old) => [...new Set([...old, value])])
          }}
        >
          <option value="">Escolha um bloco para acrescentar ao repertório da prévia</option>
          {SERVER_BLOCK_CATALOG.filter(
            (block) =>
              !blocks.includes(block.type) &&
              (!block.extension || !STUDIO_UNRELEASED_EXTENSION_IDS.includes(block.extension)),
          ).map((block) => (
            <option key={block.type} value={block.type}>
              {block.category} · {block.label}
            </option>
          ))}
        </Select>
      </label>
      <p className="text-xs text-muted-foreground">
        Alterar as conquistas reinicia o projeto desta prévia. A instalação e a compatibilidade das
        extensões seguem as regras do Estúdio.
      </p>
      <label className="grid max-w-lg gap-1 text-sm font-semibold">
        Projeto de teste
        <Select
          value={engine}
          onChange={(event) => {
            const value = event.target.value
            if (!engines.includes(value)) return
            setEngine(value)
            setStudioProject(
              createPedagogicalPreviewProject(band, crypto.randomUUID(), value || null),
            )
          }}
        >
          {engines.map((id) => (
            <option key={id} value={id}>
              {id ? pedagogicalPreviewExtensionName(id) : 'Sem extensão · blocos do núcleo'}
            </option>
          ))}
        </Select>
      </label>
      {earnedBlocks.length ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setEarnedBlocks([])
            setEngine(pack?.extensionId ?? '')
            setStudioProject(createPedagogicalPreviewProject(band, crypto.randomUUID()))
          }}
        >
          Limpar conquistas simuladas
        </Button>
      ) : null}
      <div className="min-h-0 flex-1">
        <StudioEditor
          key={JSON.stringify([earnedBlocks, engine])}
          initialProject={studioProject}
          persistence="none"
          pedagogicalPresentation={presentation}
          grantedBlockIds={blocks}
          allowExtensions={extensions}
          allowedModes={['blocks']}
          allowLevelReveal={false}
          features={{
            faisca: cena.faisca,
            blockWords: presentation.supports.words,
            professional: false,
            terminal: false,
            projectHistory: false,
            firstStepsTour: false,
            export: false,
            download: false,
          }}
        />
      </div>
    </div>
  )
}
