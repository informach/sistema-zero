import type {
  ToolboxBlockEntry,
  ToolboxCategory,
  ToolboxConfiguration,
} from '../../blockly/toolbox'
import { cenaReadyArt } from './art'
import { cenaVivaToolboxCategory } from './blocks'
import {
  CENA_DRAWERS,
  type CenaDrawer,
  cenaEntryOfBlock,
  cenaFieldParts,
  cenaSpeech,
  isCenaName,
} from './catalog'

/**
 * O editor no jeito da faixa Faísca (C4): a paleta é SÓ a das 6 gavetas da Cena Viva, no topo,
 * cada uma com a cor e o ÍCONE (o guia pede não depender só da cor), sem nome à vista. Módulo
 * puro: o `BlocklyPanel` monta a paleta e injeta o CSS das gavetas.
 */

const drawerClass = (id: CenaDrawer) => `sz-cv-gaveta--${id}`

/**
 * A paleta da faixa Faísca. Os chapéus nascem com o personagem escolhido na fileira do palco
 * (`escolhido`), como a prancha mostra: "o escolhido é o que aparece nos Quando".
 */
/** A paleta da Faísca: só gavetas (categorias) da Cena Viva. */
export interface FaiscaToolbox extends ToolboxConfiguration {
  kind: 'categoryToolbox'
  contents: ToolboxCategory[]
}

export function faiscaToolbox(
  escolhido?: string,
  options: {
    recordedSpeech?: boolean
    /** Os blocos que a aula e o curso liberam (sem a função, todos). */
    allowed?: (type: string) => boolean
  } = {},
): FaiscaToolbox {
  const chosen = isCenaName(escolhido) ? escolhido : undefined
  const contents = cenaVivaToolboxCategory.contents.flatMap((item, index): ToolboxCategory[] => {
    if (item.kind !== 'category') return []
    const drawer = CENA_DRAWERS[index]
    if (!drawer) return []
    return [
      {
        ...item,
        cssconfig: {
          row: `blocklyToolboxCategory sz-cv-gaveta ${drawerClass(drawer.id)}`,
          label: 'blocklyToolboxCategoryLabel sz-cv-gaveta-nome',
        },
        contents: item.contents.flatMap((entry): ToolboxBlockEntry[] => {
          if (entry.kind !== 'block') return []
          // Sem a autorização dos responsáveis não há gravador, e o "falar" não teria o que tocar.
          if (entry.type === 'sz_cv_falar' && !options.recordedSpeech) return []
          if (options.allowed && !options.allowed(entry.type)) return []
          const block: ToolboxBlockEntry = { kind: 'block', type: entry.type }
          return [
            chosen && cenaEntryOfBlock(entry.type)?.hat
              ? { ...block, fields: { QUEM: chosen } }
              : block,
          ]
        }),
      },
    ]
  })
  // A gaveta sem nenhum bloco liberado nesta aula não aparece.
  return { kind: 'categoryToolbox', contents: contents.filter((c) => c.contents.length > 0) }
}

/**
 * A categoria da Cena Viva na paleta comum (faixa Explorador, com palavras): sem a autorização
 * dos responsáveis, sem o "falar", como na paleta da Faísca.
 */
export function cenaRegularCategory(
  options: {
    recordedSpeech?: boolean
    /**
     * O jeito do Explorador (proposta visual de 11/12/2026, prancha F1): cada gaveta vira o
     * quadrado colorido com o ícone e o nome embaixo (o CSS é o de `cenaDrawerCss`, no escopo
     * `[data-sz-explorador]`).
     */
    gavetas?: boolean
  } = {},
): ToolboxCategory {
  return {
    ...cenaVivaToolboxCategory,
    contents: cenaVivaToolboxCategory.contents.map((item, index) => {
      if (item.kind !== 'category') return item
      const drawer = CENA_DRAWERS[index]
      return {
        ...item,
        ...(options.gavetas && drawer
          ? {
              cssconfig: {
                row: `blocklyToolboxCategory sz-cv-gaveta ${drawerClass(drawer.id)}`,
                label: 'blocklyToolboxCategoryLabel sz-cv-gaveta-palavra',
              },
            }
          : {}),
        contents: options.recordedSpeech
          ? item.contents
          : item.contents.filter(
              (entry) => !(entry.kind === 'block' && entry.type === 'sz_cv_falar'),
            ),
      }
    }),
  }
}

/** O nome da gaveta (o texto escondido da categoria) → a fala ao segurar. */
export function cenaDrawerSpeech(name: string): string | null {
  return CENA_DRAWERS.find((drawer) => drawer.name === name)?.speech ?? null
}

/**
 * O que a voz diz ao segurar um bloco: a ação com as escolhas de agora ("Andar, para a direita,
 * duas casas."), e quem faz nos chapéus. Null para bloco que não é da Cena Viva.
 */
export function cenaBlockSpeech(
  type: string,
  values: Readonly<Record<string, string>>,
): string | null {
  const entry = cenaEntryOfBlock(type)
  if (!entry) return null
  const speech = cenaSpeech(entry, values)
  if (!entry.hat) return speech
  const who = values.QUEM ?? ''
  const label = cenaReadyArt(who)?.label ?? who.replace(/^pronta:/, '')
  return label ? `${speech} Quem faz: ${label}.` : speech
}

/** Os nomes dos campos de um bloco da Cena Viva (para quem lê os valores do bloco). */
export function cenaBlockFieldNames(type: string): readonly string[] {
  const entry = cenaEntryOfBlock(type)
  return entry ? cenaFieldParts(entry).map((part) => part.name) : []
}

/**
 * O CSS das gavetas: o quadrado colorido de 56 × 64 px com o ícone branco no meio (as medidas do
 * protótipo), o nome escondido só da vista (leitor de tela e "segurar para ouvir" continuam com
 * ele), e as palavras da faixa Explorador com 15 px. Escopo: o editor no modo Faísca.
 */
export function cenaDrawerCss(): string {
  const scope = '[data-sz-faisca]'
  const ex = '[data-sz-explorador]'
  const perDrawer = CENA_DRAWERS.map(
    (drawer) =>
      `:is(${scope},${ex}) .${drawerClass(drawer.id)}{--sz-cv-cor:${drawer.colour};--sz-cv-icone:url("${drawer.icon}")}`,
  ).join('')
  return [
    // Proposta visual da Faísca (11/12/2026): gavetas de 76px com o degrau por baixo, como os
    // botões da plataforma; a escolhida ganha o contorno branco e escuro.
    `${scope} .sz-cv-gaveta{background:var(--sz-cv-cor)!important;border:0!important;border-radius:20px;min-height:76px;min-width:76px;margin:8px 6px;padding:0!important;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -5px 0 rgb(0 0 0 / 0.2)}`,
    `${scope} .sz-cv-gaveta .blocklyTreeRowContentContainer{display:flex;align-items:center;justify-content:center;width:100%;height:76px}`,
    `${scope} .sz-cv-gaveta .blocklyTreeRowContentContainer::before{content:"";display:block;width:50px;height:50px;background:var(--sz-cv-icone) center/contain no-repeat}`,
    `${scope} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none}`,
    `${scope} .sz-cv-gaveta-nome{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`,
    `${scope} .blocklyToolboxSelected.sz-cv-gaveta{box-shadow:0 0 0 4px #ffffff,0 0 0 8px #0f1a33,inset 0 -5px 0 rgb(0 0 0 / 0.2)}`,
    '.cv-palavra.blocklyText,.cv-palavra .blocklyText{font-size:15px!important;font-weight:800}',
    // Proposta visual do Explorador (11/12/2026, prancha F1): o quadrado colorido de 60px com o
    // ícone e, embaixo, o NOME da gaveta (o Explorador lê palavras curtas com apoio da figura).
    `${ex} .sz-cv-gaveta{border:0!important;background:transparent!important;margin:6px 4px;padding:0!important;display:flex;flex-direction:column;align-items:center}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer{display:flex;flex-direction:column;align-items:center;gap:4px;padding:2px 0}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer::before{content:"";display:block;width:60px;height:60px;border-radius:18px;background:var(--sz-cv-icone) center/36px no-repeat,var(--sz-cv-cor);box-shadow:inset 0 -4px 0 rgb(0 0 0 / 0.2)}`,
    `${ex} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none}`,
    `${ex} .sz-cv-gaveta-palavra{font-size:14px!important;font-weight:900!important;color:var(--sz-ink,#0f1a33)!important;text-align:center;white-space:normal;line-height:1.1}`,
    `${ex} .blocklyToolboxSelected.sz-cv-gaveta .blocklyTreeRowContentContainer::before{box-shadow:0 0 0 3px #ffffff,0 0 0 6px #0f1a33,inset 0 -4px 0 rgb(0 0 0 / 0.2)}`,
    // O bloco que a Cena Viva roda agora (L8, prancha P6): o contorno amarelo aceso.
    `${ex} .sz-cv-aceso>.blocklyPath{stroke:#ffe27a!important;stroke-width:4px!important;filter:drop-shadow(0 0 6px rgb(255 192 46 / 0.9))}`,
    // "Ver os blocos" (L2, cartão do escolhido): os programas do personagem brilham por 2 s.
    `:is(${scope},${ex}) .sz-cv-ver>.blocklyPath{stroke:#ffc02e!important;stroke-width:5px!important}`,
    `:is(${scope},${ex}) .sz-cv-ver{filter:drop-shadow(0 0 8px rgb(255 192 46 / 0.95))}`,
    perDrawer,
  ].join('\n')
}

/** O personagem escolhido na fileira do palco, lido do estado salvo dos blocos (ou undefined). */
export function chosenActorOf(blocksState: unknown): string | undefined {
  const data = (blocksState as { szCenaViva?: { escolhido?: unknown } } | null | undefined)
    ?.szCenaViva
  return isCenaName(data?.escolhido) ? data.escolhido : undefined
}

/** O tipo é um chapéu ou um comando da Cena Viva (para o "tocar para encaixar"). */
export function isCenaHatType(type: string): boolean {
  return cenaEntryOfBlock(type)?.hat === true
}
export function isCenaCommandType(type: string): boolean {
  const entry = cenaEntryOfBlock(type)
  return entry !== undefined && !entry.hat
}

const DRAWER_STYLE_ID = 'sz-cena-viva-gavetas'

/** Põe o CSS das gavetas na página uma vez (os menus do Blockly moram fora do Estúdio). */
export function ensureCenaDrawerStyle(doc: Document = document): void {
  if (doc.getElementById(DRAWER_STYLE_ID)) return
  const style = doc.createElement('style')
  style.id = DRAWER_STYLE_ID
  style.textContent = cenaDrawerCss()
  doc.head.appendChild(style)
}
