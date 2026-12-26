'use client'

import { usePecasDoKids } from '@sistemazero/ui/kids'
import { Spinner } from '@sistemazero/ui/spinner'
import { ArrowRight, Download, ExternalLink, Play } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { downloadLessonAttachment, lessonAttachmentUrl } from '../lib/attachment-download'
import { formatBytes, friendlyFileType } from '../lib/format'
import { useLearningRequestInstance } from '../lib/learning-request-instance'
import { helpLinkHref, renderMarkdown } from '../lib/markdown'
import type { MaterialItem, MaterialsBlock } from '../lib/types'
import { videoEmbedUrl } from '../lib/video-embed'
import { useLessonContentLocation } from './lesson-content-location'
import { useLessonCopy } from './lesson-copy-context'
import { useLessonPlayer } from './lesson-player-context'

/**
 * **Materiais complementares** — o bloco que substituiu os "materiais de apoio".
 *
 * Ele é um bloco de aula como outro qualquer: a autora o põe no ponto que quiser da parte
 * (inclusive embaixo do vídeo, na coluna de conteúdo) e a ordem dos itens é a que ela montou.
 * O antigo `<details>` "Materiais de apoio" ficava em posição FIXA no pé de toda seção, fora da
 * ordem dela — era exatamente isso que precisava morrer.
 *
 * ⚠️ **Só ganchos de classe, zero cor aqui.** `sz-lesson-materials*` e `data-material` são o
 * contrato com o CSS de cada app (o kids veste com o relevo e a pílula da marca; o adulto, sóbrio),
 * o mesmo padrão dos outros ganchos `sz-lesson-*`. Renomear um deles quebra o desenho dos DOIS
 * apps em silêncio.
 */
const HELP_LINK_PREFIX = /^\/como-fazer\/[a-z0-9]+(?:-[a-z0-9]+)*(?:[?#].*)?$/

function isHelpLink(url: string): boolean {
  return HELP_LINK_PREFIX.test(url)
}

/** O caminho da aula em que o bloco está (as duas comunidades usam a mesma rota). */
function lessonReturnPath(
  player: { lessonId: string; courseSlug: string } | null | undefined,
): string | undefined {
  if (!player?.lessonId || !player.courseSlug) return undefined
  return `/cursos/${encodeURIComponent(player.courseSlug)}/aulas/${encodeURIComponent(player.lessonId)}`
}

export function MaterialsBlockView({
  blockId,
  blockRevision,
  content,
  helpLinks: helpLinksProp = true,
}: {
  /** `false` no app adulto, que não tem `/como-fazer`: o item vira texto, sem link quebrado. */
  helpLinks?: boolean
  blockId: string
  blockRevision?: string
  content: MaterialsBlock
}) {
  const player = useLessonPlayer()
  const contentLocation = useLessonContentLocation(),
    location = player ?? contentLocation
  // A aula também pode desligar (cursos para pais: a biblioteca é da área da criança).
  const helpLinks = helpLinksProp && player?.helpLinks !== false
  const { material, erroDoServidor } = useLessonCopy()
  const kids = usePecasDoKids()
  const paraSeguir = kids ? material.baixeParaSeguir : material.obrigatorio
  const [baixando, setBaixando] = useState<string | null>(null)
  const [baixados, setBaixados] = useState<Set<string>>(() => new Set())
  const [sessionChanged, setSessionChanged] = useState(false)
  const capture = useLearningRequestInstance(
    `${player?.viewerId ?? 'preview'}:${location?.lessonId ?? ''}:${blockId}:${blockRevision ?? ''}`,
    () => {
      setBaixando(null)
      setBaixados(new Set())
      setSessionChanged(true)
    },
  )
  const downloadKey = (itemId: string) => `${blockRevision ?? ''}:${itemId}`
  const required =
    player?.materialRequiredItems?.find((entry) => entry.blockId === blockId)?.itemIds ?? []
  const saved = player?.learningProgress?.blocks.find(
    (progress) => progress.blockId === blockId && progress.revision === blockRevision,
  )
  const confirmed = Array.isArray(saved?.answers.downloadedMaterialItemIds)
    ? saved.answers.downloadedMaterialItemIds
    : []

  async function baixar(item: Extract<MaterialItem, { kind: 'file' }>) {
    if (baixando || !location || sessionChanged) return
    const isCurrent = capture()
    const url = lessonAttachmentUrl(
      location.courseSlug,
      location.lessonId,
      item.attachmentId,
      // Só o material obrigatório leva o item: o registro (que conta a conclusão e quem baixou, na
      // Saúde do curso) não pode travar o download de um material opcional.
      required.includes(item.id) && player?.viewerId && blockRevision
        ? { blockId, itemId: item.id, viewerId: player.viewerId, blockRevision }
        : undefined,
    )
    setBaixando(item.id)
    try {
      const r = await downloadLessonAttachment(url, item.label ?? 'material', isCurrent)
      if (!isCurrent() || (!r.ok && r.reason === 'stale')) return
      if (r.ok) {
        setBaixados((ids) => new Set(ids).add(downloadKey(item.id)))
        if (required.includes(item.id)) player?.refreshAfterLearning?.()
      } else if (r.reason === 'refused')
        toast.error(erroDoServidor(r, 'Não foi possível baixar o material.'))
      else {
        toast.info('O material pode abrir em outra aba. Confira se o download começou.')
        if (required.includes(item.id))
          window.setTimeout(() => player?.refreshAfterLearning?.(), 1000)
      }
    } finally {
      if (isCurrent()) setBaixando(null)
    }
  }

  // Autoria isolada não possui localização de aula. Na prévia autorizada, as referências só
  // montam a URL: o BFF reconfere a autoridade real e nenhum marcador de aluno é enviado.
  const podeBaixar = location !== null && !sessionChanged

  if (content.items.length === 0) return null
  return (
    <div className="sz-lesson-materials" data-kids={kids || undefined}>
      {sessionChanged ? (
        <p role="status">A sessão mudou. Atualize a página para abrir os materiais.</p>
      ) : null}
      {content.title ? <h3 className="sz-lesson-materials-title">{content.title}</h3> : null}
      {/* ⚠️ Com título, o `<h3>` acima já nomeia a lista; sem ele, um leitor de tela anunciaria
          "lista de 3 itens" sem dizer de quê. Nomear nos DOIS casos faria o nome ser dito duas
          vezes seguidas. */}
      <ul
        className="sz-lesson-materials-list"
        aria-label={content.title ? undefined : 'Materiais complementares'}
      >
        {content.items.map((item) => (
          <li key={item.id} className="sz-lesson-material" data-material={item.kind}>
            {item.kind === 'file' ? (
              <>
                <button
                  type="button"
                  onClick={() => baixar(item)}
                  disabled={
                    baixando !== null ||
                    !podeBaixar ||
                    (required.includes(item.id) && (!blockRevision || !player?.viewerId))
                  }
                  className="sz-lesson-material-action"
                  aria-label={`${baixando === item.id ? 'Preparando download de' : baixados.has(downloadKey(item.id)) || confirmed.includes(item.id) ? 'Baixar novamente' : 'Baixar'} ${item.label ?? 'material'}${required.includes(item.id) ? `, ${paraSeguir.toLowerCase()}` : ''}`}
                >
                  {kids ? <CapaDoMaterial tipo={item.kind} /> : null}
                  <span className="sz-lesson-material-icon" aria-hidden>
                    {baixando === item.id ? (
                      <Spinner className="size-4" />
                    ) : (
                      <Download className="size-4" />
                    )}
                  </span>
                  <span className="sz-lesson-material-copy">
                    <span className="sz-lesson-material-label">{item.label}</span>
                    {required.includes(item.id) && (
                      <span className="sz-lesson-material-required">{paraSeguir}</span>
                    )}
                    <span className="sz-lesson-material-meta">
                      {podeBaixar ? descricaoDoArquivo(item) : material.baixaNaAula}
                    </span>
                  </span>
                  <span className="sz-lesson-material-cta" aria-live="polite">
                    {baixando === item.id
                      ? 'Preparando…'
                      : baixados.has(downloadKey(item.id)) || confirmed.includes(item.id)
                        ? 'Baixado'
                        : 'Baixar'}
                  </span>
                </button>
                {item.note ? <p className="sz-lesson-material-note">{item.note}</p> : null}
              </>
            ) : null}

            {item.kind === 'link' && isHelpLink(item.url) && !helpLinks ? (
              <span className="sz-lesson-material-action">
                <span className="sz-lesson-material-label">{item.label}</span>
              </span>
            ) : item.kind === 'link' ? (
              <>
                <a
                  // Ajuda interna abre na mesma aba e conserva a volta à aula.
                  href={
                    isHelpLink(item.url)
                      ? helpLinkHref(item.url, lessonReturnPath(player))
                      : item.url
                  }
                  target={isHelpLink(item.url) ? undefined : '_blank'}
                  rel={isHelpLink(item.url) ? undefined : 'noopener noreferrer'}
                  className="sz-lesson-material-action"
                  {...(isHelpLink(item.url) ? { 'data-sz-help-link': '' } : {})}
                >
                  {kids ? <CapaDoMaterial tipo={item.kind} /> : null}
                  <span className="sz-lesson-material-icon" aria-hidden>
                    {isHelpLink(item.url) ? (
                      <ArrowRight className="size-4" />
                    ) : (
                      <ExternalLink className="size-4" />
                    )}
                  </span>
                  <span className="sz-lesson-material-label">{item.label}</span>
                  {kids ? (
                    <span className="sz-lesson-material-cta" aria-hidden>
                      Abrir
                    </span>
                  ) : null}
                  {/* ⚠️ SÓ para o leitor de tela. MEDIDO num celular de 390px: visível, "abre em outra
                      aba" ocupa 120px e o NOME do link fica com 108 — o aviso maior que a coisa. O
                      ícone de link externo já diz isso a quem enxerga. */}
                  {!isHelpLink(item.url) && (
                    <span className="sz-lesson-material-meta sr-only">abre em outra aba</span>
                  )}
                </a>
                {item.note ? <p className="sz-lesson-material-note">{item.note}</p> : null}
              </>
            ) : null}

            {item.kind === 'video' ? <MaterialVideo item={item} /> : null}

            {item.kind === 'image' ? (
              <figure className="sz-lesson-material-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.alt ?? ''} loading="lazy" />
                {item.caption ? <figcaption>{item.caption}</figcaption> : null}
              </figure>
            ) : null}

            {item.kind === 'text' ? (
              <div className="lesson-prose sz-lesson-material-text">
                {renderMarkdown(item.markdown, {
                  helpReturnPath: lessonReturnPath(player),
                  helpLinks,
                })}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * ⚠️ O vídeo só vira iframe quando `videoEmbedUrl` reconhece o host (Vimeo ou YouTube nocookie,
 * os dois que a CSP dos apps libera). Qualquer outro provedor vira LINK: um iframe bloqueado pela
 * CSP não avisa nada, e a criança ficaria olhando um retângulo branco.
 */
function MaterialVideo({ item }: { item: Extract<MaterialItem, { kind: 'video' }> }) {
  const embed = videoEmbedUrl(item.url)
  if (!embed)
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="sz-lesson-material-action"
      >
        <span className="sz-lesson-material-icon" aria-hidden>
          <Play className="size-4" />
        </span>
        <span className="sz-lesson-material-label">{item.label ?? 'Assistir ao vídeo'}</span>
        <span className="sz-lesson-material-meta sr-only">abre em outra aba</span>
      </a>
    )
  return (
    <figure className="sz-lesson-material-figure">
      {/* A caixa reserva a altura ANTES de o iframe carregar — sem pulo de layout. */}
      <div className="sz-lesson-material-video">
        {/* ⚠️ `allow` E `allowFullScreen`: o atributo legado ainda é o que Vimeo e YouTube leem
            para desenhar o botão de tela cheia dentro do player. */}
        <iframe
          src={embed}
          title={item.label ?? 'Vídeo complementar'}
          allow="fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
      </div>
      {item.label ? <figcaption>{item.label}</figcaption> : null}
    </figure>
  )
}

/** A ficha representa um arquivo ou link, sem abrir uma URL externa para gerar uma miniatura. */
function CapaDoMaterial({ tipo }: { tipo: 'file' | 'link' }) {
  return (
    <span className="kz-material-capa" aria-hidden>
      {tipo === 'file' ? (
        <>
          <i />
          <i />
          <i />
        </>
      ) : (
        <ExternalLink />
      )}
    </span>
  )
}

function descricaoDoArquivo(item: Extract<MaterialItem, { kind: 'file' }>) {
  return [friendlyFileType(item.fileType), formatBytes(item.sizeBytes)].filter(Boolean).join(' · ')
}
