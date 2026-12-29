import type {
  ToolboxBlockEntry,
  ToolboxCategory,
  ToolboxConfiguration,
} from '../../blockly/toolbox'
import { PROJECT_AREAS_CATEGORY, PROJECT_BLOCKS_CATEGORY } from '../../blockly/toolboxNames'
import { cenaReadyArt } from './art'
import { isCenaPlatformName } from './assetPicture'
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

/** Ninguém encosta em si mesmo: com a estrela escolhida, o Encostar nasce com ela e o gato. */
function hatFields(item: ToolboxBlockEntry, chosen: string): Record<string, string | number> {
  const fields = { ...item.fields, QUEM: chosen }
  return item.type === 'sz_frame_cv_encostar' && chosen === 'pronta:estrela'
    ? { ...fields, EM: 'pronta:gato' }
    : fields
}

/** Só os blocos novos recebem o escolhido. Inclui a gaveta "Blocos deste jogo" do Explorador. */
export function withCenaActor(
  toolbox: ToolboxConfiguration,
  chosen?: string,
): ToolboxConfiguration {
  if (!isCenaName(chosen)) return toolbox
  const visit = (category: ToolboxCategory): ToolboxCategory => {
    return {
      ...category,
      contents: category.contents.map((item) => {
        if (item.kind === 'category') return 'contents' in item ? visit(item) : item
        return isCenaHatType(item.type) ? { ...item, fields: hatFields(item, chosen) } : item
      }),
    }
  }
  return {
    ...toolbox,
    contents: toolbox.contents.map((item) =>
      item.kind === 'category' && 'contents' in item ? visit(item) : item,
    ),
  }
}

function cenaChoices(block: ToolboxBlockEntry): ToolboxBlockEntry[] {
  // As duas ações do Pensa ficam visíveis sem ter de abrir o olho para achar Sumir.
  return block.type === 'sz_cv_mostrar' ? [block, { ...block, fields: { MODO: 'sumir' } }] : [block]
}

export function faiscaToolbox(
  escolhido?: string,
  options: {
    recordedSpeech?: boolean
    /** Os blocos que a aula e o curso liberam (sem a função, todos). */
    allowed?: (type: string) => boolean
  } = {},
): FaiscaToolbox {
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
          return cenaChoices({ kind: 'block', type: entry.type })
        }),
      },
    ]
  })
  // A gaveta sem nenhum bloco liberado nesta aula não aparece.
  const palette: FaiscaToolbox = {
    kind: 'categoryToolbox',
    contents: contents.filter((c) => c.contents.length > 0),
  }
  return withCenaActor(palette, escolhido) as FaiscaToolbox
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
        contents: item.contents.flatMap((entry): ToolboxCategory['contents'] => {
          if (entry.kind !== 'block') return [entry]
          if (!options.recordedSpeech && entry.type === 'sz_cv_falar') return []
          return options.gavetas ? cenaChoices(entry) : [entry]
        }),
      }
    }),
  }
}

/** A gaveta de outros blocos no quadrado colorido da Cena Viva; o desenho vem de `gavetas.css`. */
function naCaraDaCena(
  item: ToolboxConfiguration['contents'][number],
): ToolboxConfiguration['contents'][number] {
  if (item.kind !== 'category') return item
  const { cssconfig } = item as ToolboxCategory
  return {
    ...item,
    cssconfig: {
      ...cssconfig,
      row: 'blocklyToolboxCategory sz-cv-gaveta sz-cv-gaveta--outra',
      label: `${cssconfig?.label ?? 'blocklyToolboxCategoryLabel'} sz-cv-gaveta-palavra`,
    },
  } as ToolboxConfiguration['contents'][number]
}

/**
 * A paleta do Explorador (24/12/2026): as gavetas da Cena Viva direto na coluna, sempre no mesmo
 * lugar. Saem a linha "Cena Viva", que só as escondia, o Pesquisar, "Blocos deste jogo", que
 * empurrava tudo para baixo no primeiro bloco, e as Áreas, que ofereciam um "Ao iniciar" onde
 * bloco da Cena Viva não encaixa. Quem tem outros blocos no projeto os vê embaixo, com as Áreas
 * de que eles precisam.
 */
export function exploradorToolbox(toolbox: ToolboxConfiguration): ToolboxConfiguration {
  const isCategory = (item: ToolboxConfiguration['contents'][number], name: string) =>
    item.kind === 'category' && item.name === name
  const cena = toolbox.contents.find((item) => isCategory(item, cenaVivaToolboxCategory.name))
  if (cena?.kind !== 'category' || !('contents' in cena)) return toolbox
  const drawers = cena.contents.filter((item) => item.kind === 'category')
  const areas = toolbox.contents.filter((item) => isCategory(item, PROJECT_AREAS_CATEGORY))
  const others = toolbox.contents.filter(
    (item) =>
      item !== cena &&
      item.kind !== 'search' &&
      !areas.includes(item) &&
      !isCategory(item, PROJECT_BLOCKS_CATEGORY),
  )
  return {
    ...toolbox,
    contents: [
      ...drawers,
      ...(others.length > 0 ? [...areas, ...others].map(naCaraDaCena) : []),
    ] as ToolboxConfiguration['contents'],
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
  table = false,
): string | null {
  const entry = cenaEntryOfBlock(type)
  if (!entry) return null
  const speech = cenaSpeech(entry, values, table)
  if (!entry.hat) return speech
  const who = values.QUEM ?? ''
  const label = cenaReadyArt(who)?.label ?? who.replace(/^pronta:/, '')
  return label ? `${speech} Quem faz: ${label}.` : speech
}

/**
 * A fala de `cenaBlockSpeech` é toda do código? As escolhas ditas são rótulos do catálogo; só o
 * "Quem faz" do chapéu pode trazer o nome de um desenho do projeto.
 */
export function cenaBlockSpeechIsFixed(
  type: string,
  values: Readonly<Record<string, string>>,
): boolean {
  const entry = cenaEntryOfBlock(type)
  if (!entry?.hat) return true
  const who = values.QUEM ?? ''
  return who === '' || isCenaPlatformName(who)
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
const WORD_FONT = "var(--font-baloo, sz-none),'Baloo 2',Nunito,sans-serif"
const MENU_FONT = "var(--font-nunito, sz-none),Nunito,'Baloo 2',sans-serif"
const CENA_BLOCK = ':is([class*="sz_cv_"],[class*="sz_frame_cv_"])'
const INNER_SHADOW_ID = 'sz-cv-fundo'

export function cenaDrawerCss(): string {
  const scope = '[data-sz-faisca]'
  const ex = '[data-sz-explorador]'
  const ambas = `:is(${scope},${ex})`
  const perDrawer = CENA_DRAWERS.map(
    (drawer) =>
      `:is(${scope},${ex}) .${drawerClass(drawer.id)}{--sz-cv-cor:${drawer.colour};--sz-cv-icone:url("${drawer.icon}")}`,
  ).join('')
  return [
    // Proposta visual da Faísca (11/12/2026): gavetas de 76px com o degrau por baixo, como os
    // botões da plataforma; a escolhida ganha o contorno branco e escuro.
    // O Estúdio da Faísca no desenho do canvas "Cena Viva: blocos e palco redesenhados"
    // (15/12/2026, prancha B0): a bancada clara com pontinhos, a coluna das gavetas branca com os
    // cantos da direita redondos, e o zoom em botões redondos com o traço e a lixeira cinza, sem o
    // cartão em volta. A bancada e a coluna valem também no Explorador, que tem os botões dele
    // (`BotoesDaMesa`).
    `${ambas} .injectionDiv .blocklySvg{background-color:#eaf0f8;background-image:radial-gradient(#cdd6e6 1.4px,transparent 1.6px);background-size:26px 26px}`,
    `${ambas} .injectionDiv .blocklyMainBackground{fill:transparent!important;stroke:none!important}`,
    `${ambas} .injectionDiv .blocklyToolbox{background:#ffffff!important;border-radius:0 22px 22px 0;box-shadow:2px 0 0 #e3e8f2;padding:14px 8px!important;border:0!important}`,
    `${scope} .sz-dock-card{display:none}`,
    `${scope} .sz-dock-botao{display:inline}`,
    `${scope} .sz-dock-botao circle{fill:#ffffff;stroke:#c9d2e3;stroke-width:2px}`,
    `${scope} .sz-dock-botao path{fill:none;stroke:#0f1a33;stroke-width:2.6px;stroke-linecap:round}`,
    `${scope} .blocklyZoom>image{opacity:0}`,
    `${scope} .sz-dock-traco{display:inline;stroke:#c9d2e3;stroke-width:2px;stroke-linecap:round}`,
    `${scope} .injectionDiv.sz-sobre-lixeira .sz-dock-traco{stroke:#dc2626}`,
    `${scope} .sz-cv-gaveta{background:var(--sz-cv-cor)!important;border:0!important;border-radius:22px;min-height:86px;min-width:86px;margin:9px 8px;padding:0!important;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -6px 0 rgb(0 0 0 / 0.2)}`,
    `${scope} .sz-cv-gaveta .blocklyTreeRowContentContainer{display:flex;align-items:center;justify-content:center;width:100%;height:86px}`,
    `${scope} .sz-cv-gaveta .blocklyTreeRowContentContainer::before{content:"";display:block;width:54px;height:54px;background:var(--sz-cv-icone) center/contain no-repeat;filter:drop-shadow(0 2px 0 rgb(0 0 0 / 0.22))}`,
    `${scope} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none!important}`,
    `${scope} .sz-cv-gaveta-nome{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`,
    `${scope} .blocklyToolboxSelected.sz-cv-gaveta{box-shadow:0 0 0 4px #ffffff,0 0 0 8px #1f6bff,inset 0 -6px 0 rgb(0 0 0 / 0.2)}`,
    // A palavra do bloco (canvas "Cena Viva: blocos e palco redesenhados", 15/12/2026): branca,
    // 28 px, com a sombra curta embaixo, como a figura.
    `.cv-palavra.blocklyText,.cv-palavra .blocklyText{font-family:${WORD_FONT}!important;font-size:28px!important;font-weight:800!important;fill:#ffffff!important;filter:drop-shadow(0 2px 0 rgb(0 0 0 / 0.22))}`,
    `.cv-palavra-em.blocklyText,.cv-palavra-em .blocklyText{font-family:${WORD_FONT}!important;font-size:22px!important;font-weight:800!important;fill:#ffffff!important;filter:drop-shadow(0 2px 0 rgb(0 0 0 / 0.22))}`,
    // O Explorador (24/12/2026, pedido dela: o desenho do Faísca, com o que é da idade): o quadrado
    // colorido de 72px com o ícone e, embaixo, o NOME da gaveta (ele já lê palavras curtas). Em tela
    // baixa (o tablet deitado) o quadrado encolhe para as seis gavetas e o "Mais blocos" caberem.
    `${ex}{--sz-cv-quadrado:72px}`,
    `@media (max-height:780px){${ex}{--sz-cv-quadrado:64px}}`,
    `${ex} .sz-cv-gaveta{border:0!important;background:transparent!important;height:auto!important;margin:0 2px 8px;padding:0!important;display:flex;flex-direction:column;align-items:center}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer{display:flex;flex-direction:column;align-items:center;gap:5px;padding:2px 0 0}`,
    `${ex} .sz-cv-gaveta .blocklyTreeRowContentContainer::before{content:"";display:block;width:var(--sz-cv-quadrado);height:var(--sz-cv-quadrado);border-radius:20px;background:var(--sz-cv-icone) center/64% no-repeat,var(--sz-cv-cor);box-shadow:inset 0 -5px 0 rgb(0 0 0 / 0.2)}`,
    `${ex} .sz-cv-gaveta .blocklyToolboxCategoryIcon{display:none!important}`,
    `${ex} .sz-cv-gaveta-palavra{font-family:${WORD_FONT}!important;font-size:15px!important;font-weight:800!important;color:var(--sz-ink,#0f1a33)!important;text-align:center;white-space:normal;line-height:1.1}`,
    `${ex} .blocklyToolboxSelected.sz-cv-gaveta .blocklyTreeRowContentContainer::before{box-shadow:0 0 0 3px #ffffff,0 0 0 6px #1f6bff,inset 0 -5px 0 rgb(0 0 0 / 0.2)}`,
    // No celular a paleta fica deitada em cima: os cantos redondos são os de baixo.
    `${ex} [data-sz-toolbox-layout="horizontal"] .injectionDiv .blocklyToolbox{border-radius:0 0 22px 22px;box-shadow:0 2px 0 #e3e8f2}`,
    `${ex} .sz-more-blocks-row{padding:4px 2px}`,
    // O contorno do foco do Blockly cercava a gaveta escolhida e o nome: basta o anel do quadrado.
    `${ex} .injectionDiv .blocklyToolboxCategoryContainer>.blocklyToolboxSelected.sz-cv-gaveta{outline:none!important;box-shadow:none!important}`,
    // O bloco que a Cena Viva roda agora (L8, prancha P6; na Faísca desde o L4): o contorno aceso.
    `:is(${scope},${ex}) .sz-cv-aceso>.blocklyPath{stroke:#ffe27a!important;stroke-width:4px!important;filter:drop-shadow(0 0 6px rgb(255 192 46 / 0.9))}`,
    // Os campos em pílula branca (L3, A1; canvas de 15/12/2026): só nos blocos da Cena Viva (o
    // Blockly põe o tipo como classe do bloco). O bloco: sem contorno, com o degrau escuro por
    // dentro, embaixo (o filtro `#sz-cv-fundo`, posto na página por `ensureCenaDrawerStyle`), e a
    // figura com a mesma sombra curta da palavra.
    `:is(${scope},${ex}) ${CENA_BLOCK}>.blocklyPath{stroke:none;filter:url(#${INNER_SHADOW_ID})}`,
    `:is(${scope},${ex}) ${CENA_BLOCK}>.blocklyImageField>image{filter:drop-shadow(0 2px 0 rgb(0 0 0 / 0.22))}`,
    `:is(${scope},${ex}) ${CENA_BLOCK}>.blocklyEditableField>.blocklyFieldRect{fill:#ffffff!important;stroke:none!important;rx:18px;ry:18px;filter:drop-shadow(0 2px 0 rgb(0 0 0 / 0.18))}`,
    `:is(${scope},${ex}) ${CENA_BLOCK} .sz-cv-seta{width:16px;height:16px;translate:-2px -2px}`,
    // O menu da escolha em grade de quadrados de 88 px (F9), brancos, com a palavra embaixo; o
    // escolhido com o contorno azul. As setas em cruz, com quem anda no meio.
    '.blocklyDropDownDiv.sz-cv-menu{background:#ffffff!important;border:0!important;border-radius:22px!important;padding:14px!important;box-shadow:0 12px 30px rgb(15 26 51 / 0.18),0 0 0 2px #e3e8f2!important}',
    '.sz-cv-menu .blocklyDropDownContent{height:auto!important;max-height:none!important;overflow:visible!important}',
    '.sz-cv-menu .blocklyDropDownArrow{background:#ffffff!important;border-color:#e3e8f2!important}',
    '.sz-cv-menu .blocklyMenu{display:flex!important;flex-wrap:wrap;gap:10px;max-width:392px;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}',
    '.sz-cv-menu .blocklyMenuItem{box-sizing:border-box;width:88px;height:88px;min-width:0!important;margin:0!important;padding:0!important;display:flex;align-items:center;justify-content:center;border-radius:18px;background:#ffffff;box-shadow:inset 0 0 0 2px #e3e8f2;cursor:pointer}',
    '.sz-cv-menu--largo .blocklyMenuItem{width:104px}',
    '.sz-cv-menu--cinco .blocklyMenu{max-width:540px}',
    '.sz-cv-menu--cinco .blocklyMenuItem{width:100px}',
    '.sz-cv-menu--cinco .blocklyMenuItem img{max-width:84px}',
    '.sz-cv-menu .blocklyMenuItemContent{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0!important}',
    '.sz-cv-menu .blocklyMenuItem img{display:block;max-width:92px;max-height:56px}',
    `.sz-cv-menu-palavra{font:800 14px/1 ${MENU_FONT};color:#0f1a33;white-space:nowrap}`,
    // Os nomes do Pinta e do Molda podem ter 48 letras, inclusive sem espaços.
    '.sz-cv-menu--atores .blocklyMenu{max-width:min(380px,calc(100vw - 48px));max-height:60vh;overflow-y:auto}',
    '.sz-cv-menu--atores .blocklyMenuItem{width:116px;height:auto;min-height:98px}',
    '.sz-cv-menu--atores .blocklyMenuItemContent{width:calc(100% - 12px);min-width:0;margin:8px 0}',
    '.sz-cv-menu--atores .sz-cv-menu-palavra{width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center;line-height:1.1;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}',
    '.sz-cv-menu .blocklyMenuItemCheckbox{display:none!important}',
    '.sz-cv-menu .blocklyMenuItemSelected{outline:4px solid #2f6fe0;outline-offset:-4px;background:#eaf1ff}',
    '.sz-cv-menu .blocklyMenuItemHighlight{background:#f2f6ff}',
    '.sz-cv-menu--cruz .blocklyMenu{display:grid!important;grid-template-columns:repeat(3,88px);grid-template-rows:repeat(3,88px);max-width:none}',
    '.sz-cv-menu--cruz .blocklyMenu:has(.blocklyMenuItem:nth-child(6)){grid-template-columns:repeat(4,88px);grid-template-rows:repeat(3,88px)}',
    '.sz-cv-menu--cruz .blocklyMenu:has(.blocklyMenuItem:nth-child(6)) .blocklyMenuItem:nth-child(1){grid-area:3/3}',
    '.sz-cv-menu--cruz .blocklyMenu:has(.blocklyMenuItem:nth-child(6)) .blocklyMenuItem:nth-child(2){grid-area:1/1}',
    '.sz-cv-menu--cruz .blocklyMenu:has(.blocklyMenuItem:nth-child(6)) .blocklyMenuItem:nth-child(3){grid-area:1/3}',
    '.sz-cv-menu--cruz .blocklyMenu:has(.blocklyMenuItem:nth-child(6)) .blocklyMenuItem:nth-child(4){grid-area:3/1}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(5){grid-area:1/4}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(6){grid-area:3/4}',
    '.sz-cv-menu--cruz .blocklyMenuItem:is(:nth-child(5),:nth-child(6)){background:#e4f8f1;border-color:#138277}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(1){grid-area:2/3}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(2){grid-area:2/1}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(3){grid-area:1/2}',
    '.sz-cv-menu--cruz .blocklyMenuItem:nth-child(4){grid-area:3/2}',
    '.sz-cv-menu-centro{grid-area:2/2;display:flex;align-items:center;justify-content:center}',
    '.sz-cv-menu-centro img{width:56px;height:56px}',
    // O encaixe quica (A3): `translate` soma ao `transform` do SVG; sem movimento para quem pediu.
    '@keyframes sz-encaixe{0%{translate:0 0}35%{translate:0 -7px}65%{translate:0 2px}100%{translate:0 0}}',
    `@media (prefers-reduced-motion:no-preference){${ambas} .sz-encaixe{animation:sz-encaixe 360ms ease-out}}`,
    // A lixeira brilha vermelha com um bloco por cima (A3). ⚠️ Sem `scale` no grupo: no SVG ele
    // escala em volta da origem errada (as máscaras da tampa entram na caixa) e a lixeira saía do
    // cartão, sumindo justo quando o bloco chegava (medido: de 96 para 186 px, fora do lugar).
    `${scope} .blocklyTrash{transition:filter .15s ease-out}`,
    `${scope} .blocklyTrash.sz-lixeira-perto{filter:drop-shadow(0 0 4px rgb(220 38 38)) drop-shadow(0 0 10px rgb(220 38 38 / 0.7))}`,
    // O bloco arrastado mora numa camada por cima de tudo e cobria a lixeira: sobre ela, ele fica
    // translúcido, e o cartão do canto (zoom e lixeira) acende junto.
    `${ambas} .injectionDiv.sz-sobre-lixeira .blocklyBlockDragSurface{opacity:.4}`,
    `@media (prefers-reduced-motion:no-preference){${ambas} .blocklyBlockDragSurface{transition:opacity .12s ease-out}}`,
    // O "Começar" fantasma da bancada vazia (F8): o chapéu tracejado que se põe com um toque.
    '.sz-cv-fantasma{position:absolute;z-index:10;display:flex;align-items:center;gap:12px;height:84px;min-width:168px;padding:0 20px 0 14px;border:3px dashed #e0960a;border-radius:22px 22px 22px 6px;background:rgb(224 150 10 / 0.16);cursor:pointer;font:inherit}',
    '.sz-cv-fantasma[hidden]{display:none}',
    '.sz-cv-fantasma:focus-visible{outline:4px solid #0f1a33;outline-offset:3px}',
    '.sz-cv-fantasma__icone{display:block;width:56px;height:56px;border-radius:16px;background:var(--sz-cv-icone) center/36px no-repeat,#e0960a;box-shadow:inset 0 -4px 0 rgb(0 0 0 / 0.2)}',
    // No Explorador ele também diz o nome.
    `.sz-cv-fantasma__palavra{font:800 22px/1 ${WORD_FONT};color:#0f1a33}`,
    ".sz-cv-fantasma::after{content:'';width:0;height:0;border-left:16px solid #e0960a;border-top:11px solid transparent;border-bottom:11px solid transparent;opacity:.75}",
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
  return chosenActorOfStage(
    (blocksState as { szCenaViva?: unknown } | null | undefined)?.szCenaViva,
  )
}

/**
 * O escolhido dos dados do palco. Sem escolha guardada (um projeto de aula recém-aberto), é o
 * primeiro da fileira: é ele que o palco e o painel já mostram marcado, e o "Quando" que nasce da
 * paleta tem de ser dele.
 */
export function chosenActorOfStage(stage: unknown): string | undefined {
  const data = stage as { escolhido?: unknown; casas?: unknown } | null | undefined
  if (isCenaName(data?.escolhido)) return data.escolhido
  const first: unknown = Array.isArray(data?.casas) ? data.casas[0]?.quem : undefined
  return isCenaName(first) ? first : undefined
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
  if (doc.getElementById(INNER_SHADOW_ID) || !doc.body) return
  // O degrau escuro por dentro, embaixo do bloco (o CSS não tem sombra interna em SVG): o avesso
  // da forma, subido 6 px, escurece só a beirada de baixo, recortado pela própria forma.
  const holder = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
  holder.setAttribute('width', '0')
  holder.setAttribute('height', '0')
  holder.setAttribute('aria-hidden', 'true')
  holder.style.position = 'absolute'
  holder.innerHTML = `<filter id="${INNER_SHADOW_ID}" x="-5%" y="-5%" width="110%" height="120%" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceAlpha" result="avesso"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer><feOffset in="avesso" dy="-6" result="subido"/><feFlood flood-color="#000000" flood-opacity="0.2"/><feComposite operator="in" in2="subido"/><feComposite operator="in" in2="SourceAlpha" result="degrau"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="degrau"/></feMerge></filter>`
  doc.body.appendChild(holder)
}
