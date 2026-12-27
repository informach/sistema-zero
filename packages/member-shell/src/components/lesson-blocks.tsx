'use client'

import { CommerceBlockSchema } from '@sistemazero/core/commerce'
import { conhecaBlockIssue } from '@sistemazero/core/learning'
import { PensaLessonBlockSchema } from '@sistemazero/core/learning/pensa-block'
import { renderMarkdown } from '../lib/markdown'
import type {
  AudioBlock,
  CertificateBlock,
  ComingSoonBlock,
  ConhecaBlock,
  DialogueBlock,
  EbookBlock,
  EmbedBlock,
  ImageBlock,
  LessonBlockView,
  MaterialsBlock,
  MoldaBlock,
  MoldaStateView,
  PintaBlock,
  PintaStateView,
  QuizBlock,
  QuizStateView,
  RichTextBlock,
  StudioBlock,
  StudioStateView,
  VideoBlock,
} from '../lib/types'
import { CertificateBlockView } from './certificate-block'
import { CommerceLessonBlock } from './commerce/commerce-card'
import { ConhecaBlockView } from './conheca/conheca-block'
import { DialogueBlockView } from './dialogue-block'
import { EbookBlockView } from './ebook/ebook-block'
import { InteractiveLessonBlock } from './lesson-interactive'
import { useLessonPlayer } from './lesson-player-context'
import { LessonVideo } from './lesson-video'
import { MaterialsBlockView } from './materials-block'
import { MoldaBlockView } from './molda/molda-block'
import { PensaBlockView } from './pensa/pensa-block'
import { PintaBlockView } from './pinta/pinta-block'
import { QuizBlockView } from './quiz-block'
import { StudioBlockView } from './studio/studio-block'

/**
 * Renderer dos blocos de aula (união discriminada por `kind`). O `content` chega
 * `unknown` da API — cada renderer faz o narrowing e falha graciosamente.
 * SEGURANÇA: nunca interpolamos `src` cru em embed de vídeo — extraímos o ID e
 * montamos a URL canônica (youtube-nocookie/player.vimeo, na allowlist da CSP);
 * HTML arbitrário só roda em iframe `sandbox` SEM allow-same-origin.
 */
export function LessonBlocks({
  blocks,
  enableStudioShare = false,
  enableHelpLinks = false,
}: {
  blocks: LessonBlockView[]
  enableStudioShare?: boolean
  enableHelpLinks?: boolean
}) {
  const ordered = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder)
  return (
    <div className="flex flex-col gap-6">
      {ordered.map((block) => (
        <BlockRenderer
          key={block.id}
          block={block}
          enableStudioShare={enableStudioShare}
          enableHelpLinks={enableHelpLinks}
        />
      ))}
    </div>
  )
}

function BlockRenderer({
  block,
  enableStudioShare,
  enableHelpLinks,
}: {
  block: LessonBlockView
  enableStudioShare: boolean
  enableHelpLinks: boolean
}) {
  const player = useLessonPlayer()
  const content = block.content as Record<string, unknown> | null
  if (!content || typeof content !== 'object') return null

  switch (block.kind) {
    case 'gift':
    case 'purchase': {
      const parsed = CommerceBlockSchema.safeParse(content)
      return parsed.success ? (
        <CommerceLessonBlock blockId={block.id} content={parsed.data} />
      ) : null
    }
    case 'interactive':
      return <InteractiveLessonBlock block={block} />
    case 'rich_text':
      return <RichText content={content as unknown as RichTextBlock} helpLinks={enableHelpLinks} />
    case 'dialogue':
      return (
        <DialogueBlockView
          content={content as unknown as DialogueBlock}
          mascot={player?.dialogueMascot?.(
            (content as unknown as DialogueBlock).pose ?? 'speaking',
          )}
        />
      )
    case 'video':
      return <LessonVideo content={content as unknown as VideoBlock} />
    case 'image':
      return <ImageView content={content as unknown as ImageBlock} />
    case 'audio':
      return <Audio content={content as unknown as AudioBlock} />
    case 'quiz':
      return (
        <QuizBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as unknown as QuizBlock}
          quizState={(block.quizState as QuizStateView | null | undefined) ?? null}
        />
      )
    case 'embed':
      return <Embed content={content as unknown as EmbedBlock} />
    case 'ebook':
      return <EbookBlockView blockId={block.id} content={content as unknown as EbookBlock} />
    case 'certificate':
      return (
        <CertificateBlockView blockId={block.id} content={content as unknown as CertificateBlock} />
      )
    case 'studio':
      return (
        <StudioBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as unknown as StudioBlock}
          studioState={(block.studioState as StudioStateView | null | undefined) ?? null}
          enableShare={
            enableStudioShare && Boolean((content as unknown as StudioBlock).showcase?.enabled)
          }
        />
      )
    case 'pinta':
      return (
        <PintaBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as unknown as PintaBlock}
          pintaState={(block.pintaState as PintaStateView | null | undefined) ?? null}
        />
      )
    case 'molda':
      return (
        <MoldaBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as unknown as MoldaBlock}
          moldaState={(block.moldaState as MoldaStateView | null | undefined) ?? null}
        />
      )
    case 'pensa': {
      const parsed = PensaLessonBlockSchema.safeParse(content)
      return parsed.success ? (
        <PensaBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={parsed.data}
          pensaState={block.pensaState ?? null}
        />
      ) : null
    }
    case 'coming_soon':
      return <ComingSoon content={content as unknown as ComingSoonBlock} />
    case 'conheca':
      return conhecaBlockIssue(content) === null ? (
        <ConhecaBlockView block={block} content={content as unknown as ConhecaBlock} />
      ) : null
    case 'materials':
      return (
        <MaterialsBlockView
          blockId={block.id}
          blockRevision={block.blockRevision}
          content={content as unknown as MaterialsBlock}
          // Este renderer é o do app ADULTO (o kids tem o `kids-lesson-blocks.tsx`), e lá não
          // existe `/como-fazer`: o item vira texto em vez de um link que abre 404.
          helpLinks={enableHelpLinks}
        />
      )
    default:
      return null
  }
}

/** Recado padrão da aula em produção quando o autor não escreveu o dele. */
export const COMING_SOON_DEFAULT_MESSAGE =
  'Esta aula ainda está sendo preparada. Assim que o conteúdo estiver pronto, ele aparece aqui.'

/**
 * Bloco "em breve": a aula está EM PRODUÇÃO. Quando ele existe, é o ÚNICO bloco que
 * o members serve ao aluno (os demais e os anexos ficam no servidor) e a conclusão é
 * recusada — ver `LESSON_COMING_SOON`. Aqui é só o recado; o portão é o backend.
 */
function ComingSoon({ content }: { content: ComingSoonBlock }) {
  // Sem `role="status"`: é conteúdo ESTÁTICO renderizado com a página, não um aviso
  // que aparece depois — uma região `aria-live` aqui só arriscaria anúncio fora de
  // ordem durante a carga.
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
      <p className="font-medium text-foreground">Em breve</p>
      <p className="text-sm text-muted-foreground">
        {content.message?.trim() || COMING_SOON_DEFAULT_MESSAGE}
      </p>
    </div>
  )
}

// ── rich_text: markdown SIMPLES renderizado de forma controlada (sem HTML cru) ─
// O conversor é puro e unit-testado em `@/lib/markdown` (superfície XSS-sensível).
function RichText({ content, helpLinks = false }: { content: RichTextBlock; helpLinks?: boolean }) {
  const markdown = content.markdown ?? ''
  if (!markdown) return null
  // App adulto: `[texto](/como-fazer/<slug>)` vira texto (a biblioteca de ajuda é do Kids).
  return <div className="lesson-prose">{renderMarkdown(markdown, { helpLinks })}</div>
}

function ImageView({ content }: { content: ImageBlock }) {
  if (!content.url) return null
  return (
    <figure>
      {/* aspect-ratio reserva a altura ANTES do load → sem layout shift (CLS). */}
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={content.url} alt={content.alt ?? ''} className="size-full object-contain" />
      </div>
      {content.caption ? (
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">
          {content.caption}
        </figcaption>
      ) : null}
    </figure>
  )
}

function Audio({ content }: { content: AudioBlock }) {
  if (!content.url) return null
  return (
    // biome-ignore lint/a11y/useMediaCaption: áudio de aula sem faixa de legenda disponível
    <audio controls preload="metadata" src={content.url} className="w-full" />
  )
}

// ── embed: html roda APENAS em iframe sandbox (sem allow-same-origin) ─────────
// Autoria v3: sempre largura total em 16:9 (sem altura/URL configuráveis).
// Bloco legado só-src (sem html) → "não suportado" (recriar na autoria v3).
// `content.sandbox` (allowlist validada no members) é IGNORADO de propósito:
// o renderer fixa `allow-scripts` — o default mais restrito que ainda roda o
// interativo; honrar tokens por bloco abriria a porta p/ allow-same-origin.
function Embed({ content }: { content: EmbedBlock }) {
  if (!content.html) return <UnsupportedBlock label="Conteúdo interativo não suportado" />
  return (
    <iframe
      srcDoc={content.html}
      title="Conteúdo interativo"
      sandbox="allow-scripts"
      className="aspect-video w-full rounded-lg border border-border bg-black"
    />
  )
}

function UnsupportedBlock({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-dashed border-border py-10 text-sm text-muted-foreground">
      {label}
    </div>
  )
}
