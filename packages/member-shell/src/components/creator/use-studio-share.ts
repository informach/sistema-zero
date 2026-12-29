'use client'

import { conviteDoJogo, modelosDoMural } from '@sistemazero/core/mural/triagem'
import { dataUrlBase64ToBlob } from '@sistemazero/member-shell/lib/data-url'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { showcaseErrorMessage } from '@sistemazero/member-shell/lib/showcase-failure'
import { studioDescriptionInput } from '@sistemazero/member-shell/lib/studio-description-input'
import {
  createStudioPublicationAdapter,
  createStudioShareStatus,
  createStudioShareWalls,
} from '@sistemazero/member-shell/lib/studio-publication-adapter'
import type { EditableStudioProject, StudioShareAdapter } from '@sistemazero/studio'
import { projectPublicationId } from '@sistemazero/studio/project-publication'
import { useMemo } from 'react'

/** Formato de id que o hub aceita como identidade do projeto. */
const PROJECT_ID = /^[A-Za-z0-9_-]{1,128}$/
/** O link local de uma publicação antiga (Pro/Python) para o hub adotar o post de antes. */
function adoptPlayId(project: EditableStudioProject): { adoptPlayId?: string } {
  const playId = projectPublicationId(project)
  return playId ? { adoptPlayId: playId } : {}
}

/**
 * The same publication contract for the classic and Pro Kids hosts. `wallsEnabled` (lote 17, só o
 * Kids) liga a escolha do mural no Compartilhar; sem ela, o diálogo e o pedido são os de antes.
 */
export function useStudioShare(
  challenge: { key: string; title: string } | null,
  descriptionAiEnabled = true,
  wallsEnabled = false,
) {
  const adapter = useMemo<StudioShareAdapter>(
    () => ({
      proVerifiedCover: true,
      ...(wallsEnabled &&
      typeof window !== 'undefined' &&
      window.location.hostname === 'community-kids-staging.up.railway.app'
        ? {
            apresentacaoDoModelo: (nome: string) =>
              modelosDoMural.some(([title]) => title === nome) ? conviteDoJogo : null,
          }
        : {}),
      publication: createStudioPublicationAdapter(),
      // Republicar o mesmo projeto ATUALIZA o post; "Publicar como jogo novo" fica escondido.
      status: createStudioShareStatus((project) =>
        PROJECT_ID.test(project.id)
          ? {
              kind: 'free',
              projectId: project.id,
              ...adoptPlayId(project as EditableStudioProject),
            }
          : null,
      ),
      allowNewPost: true,
      // Os murais da criança (lote 17): com dois ou mais, o diálogo mostra "Onde publicar".
      ...(wallsEnabled ? { walls: createStudioShareWalls() } : {}),
      // Desafio do mês: liga o checkbox no ShareDialog (posse checada na página).
      ...(challenge ? { challenge } : {}),
      async generateDescription({ project, title }) {
        try {
          const res = await fetch('/api/studio/describe', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(studioDescriptionInput(project, title)),
          })
          if (!res.ok) return ''
          const body = (await res.json()) as {
            description?: string
            quotaExceeded?: boolean
            scope?: 'day' | 'month'
          }
          // Teto de IA da conta atingido → o ShareDialog esconde o "Gerar" e cai
          // no modo manual (o throw com code é duck-typed lá).
          if (body.quotaExceeded) {
            // ⚠️ O `scope` PRECISA viajar: sem ele o dialog dizia "a ajuda de HOJE
            // acabou" mesmo quando o teto estourado era o do MÊS, mandando a
            // criança voltar amanhã para nada.
            throw Object.assign(new Error('créditos esgotados'), {
              code: 'AI_QUOTA_EXCEEDED' as const,
              scope: body.scope,
            })
          }
          return body.description ?? ''
        } catch (error) {
          if ((error as { code?: string })?.code === 'AI_QUOTA_EXCEEDED') throw error
          return '' // fail-soft: a criança escreve do zero
        }
      },
      async publish({
        project,
        coverDataUrl,
        familyRequest,
        title,
        description,
        challengeKey,
        requestId,
        asNewPost,
        wall,
        authorship,
        origem,
      }) {
        const form = new FormData()
        if (familyRequest) form.set('familyRequest', '1')
        // A autoria do projeto (Arquiteto): o BFF confere o formato e o hub saneia.
        if (authorship !== undefined) form.set('authorship', JSON.stringify(authorship))
        // O "De onde veio" do Construtor: dado do post (a lista vazia também vai).
        if (origem) form.set('origem', JSON.stringify(origem))
        if (asNewPost) form.set('asNewPost', '1')
        // O mural escolhido (lote 17): só quando o diálogo tem escolha; ausente = o de sempre.
        if (wall) form.set('wall', wall)
        const adopt = adoptPlayId(project).adoptPlayId
        if (adopt) form.set('adoptPlayId', adopt)
        form.set('title', title)
        form.set('description', description)
        form.set('clientIdempotencyKey', requestId ?? crypto.randomUUID())
        // Tag do desafio (checkbox marcado) — o hub valida posse+mês (drop silencioso).
        if (challengeKey) form.set('challengeKey', challengeKey)
        form.set(
          'project',
          new File([JSON.stringify(project)], 'project.json', { type: 'application/json' }),
        )
        if (coverDataUrl) {
          // ⚠️ NÃO usar fetch(data:) — a CSP (connect-src) bloqueia → "Failed to fetch".
          const blob = dataUrlBase64ToBlob(coverDataUrl)
          form.set('cover', new File([blob], 'cover', { type: blob.type || 'image/png' }))
        }
        const res = await fetch('/api/studio/publish-standalone', { method: 'POST', body: form })
        const body = (await res.json().catch(() => null)) as {
          familyReview?: string
          error?: { code?: string; message?: string }
          awaitingModeration?: boolean
          muralUrl?: string
          playUrl?: string
          publicationId?: string
          updated?: boolean
          moved?: boolean
          notice?: unknown
        } | null
        if (res.status === 403 && body?.error?.code === 'MURAL_PEDIDO_DA_ATIVIDADE')
          return { familyReview: 'required' as const }
        if (res.ok && body?.familyReview === 'requested')
          return { familyReview: 'requested' as const }
        if (familyRequest && res.ok) throw new Error('Confira seu pedido no Mural.')
        if (!res.ok) throw new Error(showcaseErrorMessage(body))
        return {
          ...(body?.awaitingModeration === true ? { awaitingModeration: true } : {}),
          muralUrl: body?.muralUrl,
          playUrl: body?.playUrl,
          publicationId: body?.publicationId,
          ...(body?.updated ? { updated: true } : {}),
          ...(body?.moved ? { moved: true } : {}),
          // O aviso da troca sem a atualização do post (lote 17).
          ...(typeof body?.notice === 'string' && body.notice ? { notice: body.notice } : {}),
        }
      },
    }),
    [challenge, wallsEnabled],
  )
  return useMemo(
    () => (descriptionAiEnabled ? adapter : { ...adapter, generateDescription: undefined }),
    [adapter, descriptionAiEnabled],
  )
}
