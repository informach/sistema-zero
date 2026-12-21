'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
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
 * O que o host do Kids dá às ferramentas da Faísca, do Explorador e do Construtor (propostas "Pinta
 * e Molda para a Faísca", 16/12/2026, "para o Explorador", "para o Construtor", "do Inventor" e
 * "Arquiteto no Pinta e no Molda", 17/12/2026; "do Visionário", 18/12/2026): o "Me ajuda" da
 * barra e a tela cheia enquanto o editor está aberto. Essas faixas têm tela própria no Pinta e no
 * Molda.
 *
 * A tela cheia é a MESMA marca da tela de jogo da Faísca (`html[data-faisca-tela-cheia]`, regra em
 * `community-kids/src/app/faisca.css`): o menu lateral, a barra de cima e a de abas do celular saem.
 * Só nessas faixas e com o editor aberto (a galeria segue com o menu).
 */
export function useFaiscaToolHost(band: AgeBand | null | undefined, editorOpen: boolean) {
  const faisca = band === 'faisca'
  const explorador = band === 'explorador'
  // O Construtor (proposta de 17/12/2026) só tem tela própria com o formato novo ligado
  // (`CONSTRUTOR_FORMATO.grava`, o passo B do rollout); antes disso segue no editor comum, com o menu.
  const construtor = band === 'construtor' && CONSTRUTOR_FORMATO.grava
  // O Inventor (plano "Pinta e Molda do Inventor", 17/12/2026) segue a mesma régua, com o
  // interruptor dele (`INVENTOR_FORMATO.grava`): no passo A, o editor comum com o menu.
  const inventor = band === 'inventor' && INVENTOR_FORMATO.grava
  // O Arquiteto (plano "Arquiteto no Pinta e no Molda", 17/12/2026): a mesma régua, com
  // `ARQUITETO_FORMATO.grava`. Faixa pelo nome exato, nunca o `creatorBandLayout`.
  const arquiteto = band === 'arquiteto' && ARQUITETO_FORMATO.grava
  // O Visionário (plano "Pinta e Molda do Visionário", 18/12/2026): a mesma régua, com
  // `VISIONARIO_FORMATO.grava` (desligado, o passo A: o editor comum com o menu).
  const visionario = band === 'visionario' && VISIONARIO_FORMATO.grava
  const telaPropria = faisca || explorador || construtor || inventor || arquiteto || visionario
  useEffect(() => {
    if (!telaPropria || !editorOpen) return
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [telaPropria, editorOpen])
  const helpLabel = kidsPlatformPresentation(telaPropria ? (band ?? null) : null).helpLabel
  const askHelp = useMemo(
    () => (telaPropria ? { href: '/como-fazer', label: helpLabel } : null),
    [telaPropria, helpLabel],
  )
  // "Pedir orientação à equipe" do painel Apoios do Visionário no Pinta (18/12/2026): leva aos
  // Recados do Kids, onde a equipe responde. Só com a tela da faixa do Visionário.
  const askGuidance = useMemo(
    () => (visionario ? { href: '/recados', label: 'Pedir orientação à equipe' } : null),
    [visionario],
  )
  return { faisca, explorador, construtor, inventor, arquiteto, visionario, askHelp, askGuidance }
}
