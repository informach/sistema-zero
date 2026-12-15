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
    `${scope} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none!important}`,
    `${scope} .sz-cv-gaveta-nome{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`,
    `${scope} .blocklyToolboxSelected.sz-cv-gaveta{box-shadow:0 0 0 4px #ffffff,0 0 0 8px #0f1a33,inset 0 -5px 0 rgb(0 0 0 / 0.2)}`,
    '.cv-palavra.blocklyText,.cv-palavra .blocklyText{font-size:15px!important;font-weight:800}',
    // Proposta visual do Explorador (11/12/2026, prancha F1): o quadrado colorido de 60px com o
    // ícone e, embaixo, o NOME da gaveta (o Explorador lê palavras curtas com apoio da figura).
    `${ex} .sz-cv-gaveta{border:0!important;background:transparent!important;height:auto!important;margin:6px 4px;padding:0!important;display:flex;flex-direction:column;align-items:center}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer{display:flex;flex-direction:column;align-items:center;gap:4px;padding:2px 0}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer::before{content:"";display:block;width:60px;height:60px;border-radius:18px;background:var(--sz-cv-icone) center/36px no-repeat,var(--sz-cv-cor);box-shadow:inset 0 -4px 0 rgb(0 0 0 / 0.2)}`,
    `${ex} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none!important}`,
    `${ex} .sz-cv-gaveta-palavra{font-size:14px!important;font-weight:900!important;color:var(--sz-ink,#0f1a33)!important;text-align:center;white-space:normal;line-height:1.1}`,
    `${ex} .blocklyToolboxSelected.sz-cv-gaveta .blocklyTreeRowContentContainer::before{box-shadow:0 0 0 3px #ffffff,0 0 0 6px #0f1a33,inset 0 -4px 0 rgb(0 0 0 / 0.2)}`,
    // O bloco que a Cena Viva roda agora (L8, prancha P6; na Faísca desde o L4): o contorno aceso.
    `:is(${scope},${ex}) .sz-cv-aceso>.blocklyPath{stroke:#ffe27a!important;stroke-width:4px!important;filter:drop-shadow(0 0 6px rgb(255 192 46 / 0.9))}`,
    // Os campos em pílula branca (L3, A1): só nos blocos da Cena Viva (o Blockly põe o tipo como
    // classe do bloco); a figura já vem tingida com a cor da gaveta (`pills.ts`).
    `:is(${scope},${ex}) :is([class*="sz_cv_"],[class*="sz_frame_cv_"])>.blocklyEditableField>.blocklyFieldRect{fill:#ffffff!important;stroke:rgb(15 26 51 / 0.22)!important;stroke-width:2px!important;rx:18px;ry:18px}`,
    `:is(${scope},${ex}) :is([class*="sz_cv_"],[class*="sz_frame_cv_"])>.blocklyDropdownField>image[width="12px"]{filter:brightness(0) opacity(0.45)}`,
    // O menu da escolha em grade de toques de 72 px (F9); as setas em cruz.
    '.blocklyDropDownDiv.sz-cv-menu{background:#ffffff!important;border:3px solid var(--sz-cv-cor)!important;border-radius:22px!important;padding:8px!important;box-shadow:0 8px 0 rgb(0 0 0 / 0.12)!important}',
    '.sz-cv-menu .blocklyDropDownContent{height:auto!important;max-height:none!important;overflow:visible!important}',
    '.sz-cv-menu .blocklyDropDownArrow{background:#ffffff!important;border-color:var(--sz-cv-cor)!important}',
    '.sz-cv-menu .blocklyMenu{display:flex!important;flex-wrap:wrap;gap:8px;max-width:328px;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}',
    '.sz-cv-menu .blocklyMenuItem{box-sizing:border-box;width:72px;height:72px;min-width:0!important;margin:0!important;padding:0!important;display:flex;align-items:center;justify-content:center;border-radius:18px;background:#f2f5fb;box-shadow:inset 0 0 0 2px rgb(15 26 51 / 0.1);cursor:pointer}',
    '.sz-cv-menu .blocklyMenuItemContent{display:flex;align-items:center;justify-content:center;padding:0!important}',
    '.sz-cv-menu .blocklyMenuItem img{width:52px!important;height:52px!important}',
    '.sz-cv-menu .blocklyMenuItemCheckbox{display:none!important}',
    '.sz-cv-menu .blocklyMenuItemSelected{background:#fff4d1;box-shadow:inset 0 0 0 4px var(--sz-cv-cor)}',
    '.sz-cv-menu .blocklyMenuItemHighlight{background:#fff4d1}',
    '.sz-cv-menu--cruz .blocklyMenu{display:grid!important;grid-template-columns:repeat(3,72px);grid-template-rows:repeat(3,72px);max-width:none}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(1){grid-area:2/3}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(2){grid-area:2/1}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(3){grid-area:1/2}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(4){grid-area:3/2}',
    // O encaixe quica (A3): `translate` soma ao `transform` do SVG; sem movimento para quem pediu.
    '@keyframes sz-encaixe{0%{translate:0 0}35%{translate:0 -7px}65%{translate:0 2px}100%{translate:0 0}}',
    `@media (prefers-reduced-motion:no-preference){${scope} .sz-encaixe{animation:sz-encaixe 360ms ease-out}}`,
    // A lixeira brilha vermelha com um bloco por cima (A3). ⚠️ Sem `scale` no grupo: no SVG ele
    // escala em volta da origem errada (as máscaras da tampa entram na caixa) e a lixeira saía do
    // cartão, sumindo justo quando o bloco chegava (medido: de 96 para 186 px, fora do lugar).
    `${scope} .blocklyTrash{transition:filter .15s ease-out}`,
    `${scope} .blocklyTrash.sz-lixeira-perto{filter:drop-shadow(0 0 4px rgb(220 38 38)) drop-shadow(0 0 10px rgb(220 38 38 / 0.7))}`,
    // O bloco arrastado mora numa camada por cima de tudo e cobria a lixeira: sobre ela, ele fica
    // translúcido, e o cartão do canto (zoom e lixeira) acende junto.
    `${scope} .injectionDiv.sz-sobre-lixeira .blocklyBlockDragSurface{opacity:.4}`,
    `${scope} .injectionDiv.sz-sobre-lixeira .sz-dock-card{stroke:#dc2626;stroke-width:4px;filter:drop-shadow(0 0 8px rgb(220 38 38 / 0.6))}`,
    `@media (prefers-reduced-motion:no-preference){${scope} .blocklyBlockDragSurface{transition:opacity .12s ease-out}}`,
    // O "Começar" fantasma da bancada vazia (F8): o chapéu tracejado que se põe com um toque.
    '.sz-cv-fantasma{position:absolute;z-index:10;display:flex;align-items:center;gap:12px;height:84px;min-width:168px;padding:0 20px 0 14px;border:3px dashed #e8a317;border-radius:22px 22px 22px 6px;background:rgb(232 163 23 / 0.16);cursor:pointer;font:inherit}',
    '.sz-cv-fantasma[hidden]{display:none}',
    '.sz-cv-fantasma:focus-visible{outline:4px solid #0f1a33;outline-offset:3px}',
    '.sz-cv-fantasma__icone{display:block;width:56px;height:56px;border-radius:16px;background:var(--sz-cv-icone) center/36px no-repeat,#e8a317;box-shadow:inset 0 -4px 0 rgb(0 0 0 / 0.2)}',
    ".sz-cv-fantasma::after{content:'';width:0;height:0;border-left:16px solid #e8a317;border-top:11px solid transparent;border-bottom:11px solid transparent;opacity:.75}",
    // F8: a figura do escolhido ao lado da bandeira e a mãozinha que vem da paleta até o botão
    // (sem movimento, ela fica parada apontando o botão).
    '.sz-cv-fantasma__figura{display:block;width:60px;height:60px;object-fit:contain}',
    '.sz-cv-fantasma__figura[hidden]{display:none}',
    '.sz-cv-fantasma__mao{position:absolute;left:-18px;bottom:-22px;width:46px;height:46px;border-radius:50%;background:var(--sz-cv-mao) center/30px no-repeat,#0f1a33;box-shadow:0 3px 0 rgb(0 0 0 / 0.25);pointer-events:none}',
    '@keyframes sz-cv-fantasma{50%{scale:1.05}}',
    '@keyframes sz-cv-mao{0%{translate:-120px 12px;opacity:0}20%{opacity:1}60%,85%{translate:0 0;opacity:1}100%{translate:0 0;opacity:0}}',
    '@media (prefers-reduced-motion:no-preference){.sz-cv-fantasma{animation:sz-cv-fantasma 1.6s ease-in-out infinite}.sz-cv-fantasma__mao{animation:sz-cv-mao 2.6s ease-in-out infinite}}',
    // "Ver os blocos" (L2, cartão do escolhido): os programas do personagem brilham por 2 s.
    `:is(${scope},${ex}) .sz-cv-ver>.blocklyPath{stroke:#ffc02e!important;stroke-width:5px!important}`,
    `:is(${scope},${ex}) .sz-cv-ver{filter:drop-shadow(0 0 8px rgb(255 192 46 / 0.95))}`,
    `:is(${scope},${ex}) .injectionDiv.sz-cv-vendo .blocklyBlockCanvas>.blocklyDraggable:not(.sz-cv-ver){opacity:.4}`,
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
