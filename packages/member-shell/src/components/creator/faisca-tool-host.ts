'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import type { GuardianCreationTool } from '@sistemazero/core/parent-controls/guardian-creations'
import { useEffect, useMemo } from 'react'
import { createGuardianInbox, type GuardianInbox } from '../../lib/guardian-creation-inbox'

/**
 * A caixa dos arquivos que o responsável mandou (aba "Criações" do Família), para a galeria do
 * Pinta e do Molda. A leitura que falha (sessão de suporte, rede) vira lista vazia: a galeria abre
 * como sempre e a próxima abertura tenta de novo. O `ack` falho só fica para depois.
 */
export function quietGuardianInbox(tool: GuardianCreationTool, viewerId: string): GuardianInbox {
  const inbox = createGuardianInbox(tool, { viewerId })
  return {
    list: () => inbox.list().catch(() => []),
    ack: (id) => inbox.ack(id).catch(() => undefined),
  }
}

/**
 * O que o host do Kids dá às ferramentas da Faísca (proposta "Pinta e Molda para a Faísca",
 * 16/12/2026): o "Me ajuda" da barra e a tela cheia enquanto o editor está aberto.
 *
 * A tela cheia é a MESMA marca da tela de jogo da Faísca (`html[data-faisca-tela-cheia]`, regra em
 * `community-kids/src/app/faisca.css`): o menu lateral, a barra de cima e a de abas do celular saem.
 * Só com a faixa Faísca e o editor aberto (a galeria segue com o menu).
 */
export function useFaiscaToolHost(band: AgeBand | null | undefined, editorOpen: boolean) {
  const faisca = band === 'faisca'
  useEffect(() => {
    if (!faisca || !editorOpen) return
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [faisca, editorOpen])
  const helpLabel = kidsPlatformPresentation(faisca ? 'faisca' : null).helpLabel
  const askHelp = useMemo(
    () => (faisca ? { href: '/como-fazer', label: helpLabel } : null),
    [faisca, helpLabel],
  )
  return { faisca, askHelp }
}
