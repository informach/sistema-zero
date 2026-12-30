import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
/**
 * Contrato público entre o <PintaApp> e o HOST (community-kids). O Pinta não
 * conhece o Estúdio nem faz rede: capabilities entram por callbacks opcionais
 * — ausentes, a UI degrada escondendo o recurso (mesmo padrão do Pensa).
 */
import type { PintaAsset, PintaProjectRef } from './project'

/** Uma animação nomeada da folha (from/to = índices row-major na folha inteira). */
export interface PintaSpriteAnimMeta {
  name: string
  from: number
  to: number
  fps: number
  loop: boolean
}

/** Metadados de SPRITESHEET que atravessam a ponte (quadro + animações nomeadas). */
/**
 * Caixa de colisão tirada do DESENHO, em FRAÇÃO do quadro (0..1).
 *
 * Fração e não pixel porque o mesmo desenho entra no jogo em qualquer tamanho.
 * União de TODOS os quadros: por quadro, a caixa pulsaria com a animação.
 */
export interface PintaSpriteHitbox {
  x: number
  y: number
  w: number
  h: number
}

export interface PintaSpriteMeta {
  frameW: number
  frameH: number
  /** Logical rows per expression bank (normal, feliz, triste, bravo, surpreso). */
  faceRows?: number
  animations: PintaSpriteAnimMeta[]
  /** OMITIDA quando o desenho preenche o quadro inteiro (payload byte-idêntico). */
  hitbox?: PintaSpriteHitbox
}

/** Metadados de TILESET que atravessam a ponte (tamanho + índices sólidos). */
export interface PintaTilesetMeta {
  tileSize: number
  solid: number[]
  /** Índices de peça PLATAFORMA (one-way). Omitido quando vazio (retrocompat). */
  platform?: number[]
}

/**
 * Metadados de MAPA DE TILES que atravessam a ponte: a grade jogável + a folha
 * de peças EMBUTIDA (auto-contida — a criança pode nunca ter enviado o tileset
 * separado). Mesmo shape do `ProjectTilemapMeta` do Estúdio (o dono do formato,
 * que re-sanitiza na chegada).
 */
export interface PintaTilemapMeta {
  tileSize: number
  cols: number
  rows: number
  /** Formato do bloco do Estúdio: células por espaço, linhas por `;`, `.` = vazio. */
  grid: string
  solid: number[]
  /** Índices de peça PLATAFORMA (one-way). Omitido quando vazio (retrocompat). */
  platform?: number[]
  /**
   * Grade SÓ das camadas "da frente" (desenhadas por cima do jogador). Mesmo
   * formato do `grid`. Omitida quando o mapa não tem camada de frente. O Jogo 2D
   * Avançado (gk) desenha essa grade na opção "frente" do "Desenhar o mapa".
   */
  frontGrid?: string
  tileset: { dataUrl: string; width: number; height: number }
}

/** Cena enviada ao Estúdio: a legada (1–3) ou a regional 4 no wire canônico. O Estúdio
 * da raiz continua recusando a 4 sem a admissão PNG 5 privada. */
export type PintaSceneWire =
  | import('@sistemazero/core/studio/pinta-scene').PintaScene
  | import('@sistemazero/core/studio/pinta-region-scene').PintaRegionSceneWire
  | import('@sistemazero/core/studio/pinta-projected-scene').PintaProjectedSceneWire

export interface PintaExportedAsset {
  regional?: import('@sistemazero/core/studio/pinta-regional-marker').PintaRegionalMarker
  maps?: Array<Omit<PintaExportedAsset, 'maps'>>
  scene?: PintaSceneWire
  /** Id do desenho no Pinta — reenvio do mesmo desenho = upsert no destino. */
  id: string
  /** Nome kebab-case (vira o nome que os blocos do Estúdio referenciam). */
  name: string
  /** PNG como `data:image/png;base64,...`. */
  dataUrl: string
  width: number
  height: number
  /**
   * Metadados de SPRITESHEET (quando o asset é um sprite animado): o Estúdio usa
   * para o SELETOR de animação por nome no bloco "Animar sprite" (a criança escolhe
   * "andar"/"pular" em vez de digitar os índices). Ausente = fallback manual.
   */
  sprite?: PintaSpriteMeta
  /** Metadados de TILESET (quando o asset é um tileset): seletor de tiles sólidos. */
  tileset?: PintaTilesetMeta
  /**
   * Metadados de MAPA (quando o asset é um tilemap): grade + folha embutida —
   * o bloco "Criar mapa do meu desenho" do Estúdio monta tudo sozinho.
   */
  tilemap?: PintaTilemapMeta
  /**
   * Só mapas com camada "da frente": a grade das camadas desenhadas POR CIMA do
   * jogador (copa de árvore, telhado). Usado pelo "Jogar meu mapa".
   */
  tilemapFront?: PintaTilemapMeta
}

export interface PintaSendResult {
  ok: boolean
  /** Nome final no destino (pode ganhar sufixo em colisão). */
  name?: string
  /** Mensagem de erro amigável quando `ok: false`. */
  error?: string
}

/**
 * Resultado do REENVIO automático ao Estúdio (`resyncToStudio`), espelho do
 * `MoldaStudioResyncResult`. `reason` é OPCIONAL de propósito: o host que só
 * devolve `{updated: false}` (o desenho não está na biblioteca) continua valendo;
 * só `'failed'` (com `error` opcional) vira aviso para a criança.
 */
export type PintaStudioResyncResult =
  | { updated: true }
  | { updated: false; reason?: 'not-linked' | 'failed'; error?: string }

/**
 * Intent inicial vindo do PENSA (07/2026): abre o "Criar novo" pré-configurado
 * com o vínculo de projeto (agrupamento + paleta). `artKind` sugere o TIPO
 * (personagem/cenário/peças); a criança ainda escolhe o estilo (pixel/vetor).
 */
export interface PintaInitialIntent {
  projectRef: PintaProjectRef
  artKind?: 'sprite' | 'background' | 'tileset' | 'tilemap'
  style?: 'pixel' | 'vector' | 'either'
}

/**
 * Um retângulo do MOLDE, em pixels da tela. `marked` = a face marcada (a frente de um objeto),
 * desenhada em rosa; as outras, no contorno discreto.
 */
export interface PintaGuideRect {
  x: number
  y: number
  width: number
  height: number
  marked?: boolean
}

/**
 * Tela com MOLDE pedida pelo host (28/10/2026, o Arquipélago abre o Pinta com a planificação de um
 * objeto): um cenário de pixel com o tamanho pedido e o contorno de cada face numa camada de
 * baixo, trancada ("Molde"), e a camada de cima livre para pintar. Abre UMA vez no mount, depois
 * que a galeria carrega; se já existe um desenho com este nome e este tamanho, reabre ele.
 */
export interface PintaInitialCanvas {
  /** Nome do desenho (kebab-case, como os outros; o mesmo nome reabre o mesmo desenho). */
  name: string
  width: number
  height: number
  guide: readonly PintaGuideRect[]
}

export type PintaTaskSession = import('@sistemazero/ui/pensa-mission-session').PensaMissionSession

export interface PintaHostAdapter {
  presentation?: CreatorPedagogicalPresentation
  presentationControls?: import('@sistemazero/ui/creator-presentation').CreatorPresentationController
  /** Tema fixado pelo host; ausente = claro (default kids). */
  theme?: 'light' | 'dark'
  /**
   * A criança tem o Estúdio Completo? Só muda a COPY do sucesso da ponte
   * ("já está lá" vs "quando o Estúdio for liberado, seu desenho estará lá").
   */
  studioOwned?: boolean
  /** Navega para o Estúdio (link no sucesso da ponte). */
  onOpenStudio?: () => void
  /**
   * Guarda o desenho na biblioteca pessoal que o Estúdio lê ("Meus desenhos").
   * Ausente = o botão "Usar no Estúdio" não aparece.
   */
  sendToStudio?: (asset: PintaExportedAsset) => Promise<PintaSendResult> | PintaSendResult
  /**
   * REENVIO automático ao salvar (08/2026) — o outro lado do botão "Editar" do
   * Estúdio: a criança abre o desenho pelo jogo, ajusta, e o jogo se atualiza
   * sozinho. Chamado ao parar de desenhar (e ao sair/trocar de aba).
   *
   * ⚠️ Só atualiza o que JÁ foi enviado uma vez: o HOST devolve
   * `{updated:false}` quando o desenho não está na biblioteca do Estúdio. Sem
   * essa regra, todo rascunho cairia lá sozinho e o "Usar no Estúdio" deixaria
   * de ser a decisão explícita que é hoje. Ausente = nada acontece.
   * `{updated:false, reason:'failed'}` (ou a promise rejeitada) = a ponte
   * FALHOU de verdade: o Pinta avisa a criança para salvar de novo.
   */
  resyncToStudio?: (asset: PintaExportedAsset) => Promise<PintaStudioResyncResult>

  /**
   * "Jogar meu mapa" (só mapas): o host cria um PROJETO-JOGO completo e jogável
   * no Estúdio a partir do mapa (jogador + colisão + câmera montados). Ausente =
   * o botão não aparece.
   */
  sendGameToStudio?: (asset: PintaExportedAsset) => Promise<PintaSendResult> | PintaSendResult
  /** Missão de arte do Pensa: abre a criação pré-configurada 1x no mount. */
  initialIntent?: PintaInitialIntent
  /**
   * Abre DIRETO um desenho da galeria, 1x no mount — o destino do botão
   * "Editar" do Estúdio, que chega numa aba nova por `/pinta?desenho=<id>`.
   * Aplicado só DEPOIS que a galeria carrega (o editor recusa um id que ele
   * ainda não conhece); desenho apagado cai na galeria com um recado gentil.
   */
  initialAssetId?: string
  /** A cópia aberta pelo Caprichar pode voltar ao plano em que nasceu. */
  pensaPlanReturn?: { assetId: string; apply(signal: AbortSignal): Promise<void> }
  poseDrawingId?: string
  /** Tela com molde (Arquipélago): cria ou reabre o desenho e abre o editor, 1x no mount. */
  initialCanvas?: PintaInitialCanvas
  /** Sessão desacoplada do Pensa, restaurada pelo host a partir de `?missao=`. */
  taskSession?: PintaTaskSession
  /**
   * Avisa a cada revisão CONFIRMADA do desenho aberto (o autosave já gravou).
   *
   * ⭐ É por aqui que o host persiste no backend, e por isso ele dispara TAMBÉM quando a
   * persistência local é a de memória (`persistence: 'none'`) — sem isso o bloco de aula não
   * teria o que enviar ao professor. Mesmo contrato do `onChange` do Estúdio.
   *
   * ⚠️ Abrir um desenho NÃO dispara: só edição dispara.
   */
  onChange?: (asset: PintaAsset) => void
  /**
   * Curadoria da CAIXA DE FERRAMENTAS: lista NÃO-VAZIA mostra só esses ids, ausente ou vazia
   * mostra tudo (o Pinta solto nunca cura). É o `allowBlocks` do Estúdio aplicado à caixa —
   * ver `core/toolCuration.ts`, que também traz os presets e a regra da ferramenta ativa.
   */
  allowTools?: readonly string[]
  /**
   * A criança baixou uma IMAGEM do desenho (PNG, GIF, folha de sprites ou SVG) pelo "Baixar". O
   * host registra na conta que a imagem existe (o selo "Imagem" do Meu acervo do Construtor); o
   * arquivo fica no aparelho. Os downloads que não são imagem (o editável `.pinta.json`, a grade,
   * os metadados, o pacote da cena) não avisam. Best-effort: falha do host não atrapalha o download.
   */
  onImageExported?: (asset: { id: string; name: string }, format: PintaImageExportFormat) => void
  /**
   * O "Ouvir" da Faísca (16/12/2026, o mesmo contrato do Pensa): o host desenha o botão que lê na
   * voz do Zappy os `textos` (frases FIXAS da plataforma, nunca texto da criança, para o cache de
   * voz servir a todos). Ausente (playground, aula, adulto), o balão usa a voz do aparelho.
   * ⚠️ O tipo vem por `import('react')` inline: este arquivo é alcançável do barril `/assets`, que
   * não pode importar React (`assets/purity.test.ts`).
   */
  renderPlatformListen?: (props: {
    textos: readonly string[]
    rotulo?: string
  }) => import('react').ReactNode
  /**
   * Referência de área escolhida pelo responsável para cenários novos da Faísca.
   * A folha segue a proporção da Cena Viva. Sem tamanho válido, abre com 590 × 300.
   */
  newDrawingSize?: { width: number; height: number }
  /**
   * Os desenhos que o responsável mandou para a criança pela área dele. Ao abrir a galeria (em
   * qualquer faixa), cada arquivo entra pelo MESMO caminho do "Trazer de volta" e, só depois de
   * guardado, o Pinta confirma com `ack(id)`. Falha não confirma (o arquivo volta na próxima).
   */
  guardianInbox?: PintaGuardianInbox
  /**
   * As marcas dos desenhos guardadas pelo host (galeria do Pinta da Faísca, 19/12/2026). Com elas,
   * o "Tirar daqui" ESCONDE o desenho por 30 dias (o responsável pode trazer de volta no Família) e
   * só depois este aparelho o apaga de vez; o nome novo do responsável vale na próxima vez que a
   * galeria abre (o aparelho renomeia como dono). Ausente = o "Tirar daqui" apaga, como antes.
   */
  drawingMarks?: PintaDrawingMarks
  /**
   * O Plano do Construtor (proposta de 17/12/2026): as partes que a missão do Pensa pediu (os
   * `assetSlots` de arte da missão aberta). Com elas, o Plano mostra uma linha por parte (Fazer,
   * Fazendo, Feito, guardado neste aparelho); sem elas, a criança escreve a própria lista.
   */
  planParts?: readonly { id: string; name: string }[]
  /**
   * O botão "Falar" do Registro do Inventor (17/12/2026): o host desenha o botão de voz (o Falar
   * do Kids) e entrega o texto transcrito em `onTexto`; o texto vai para o campo, a criança confere
   * e guarda. Ausente = sem o botão. O tipo vem por `import('react')` inline, como o
   * `renderPlatformListen`.
   */
  renderVoiceInput?: (props: PintaVoiceInputProps) => import('react').ReactNode
  /**
   * O apelido PÚBLICO da criança, para a autoria no Arquivo do Inventor (nunca o nome). Ausente ou
   * `null` = a ficha diz que ainda não há apelido.
   */
  authorNickname?: string | null
}

/** O que o Pinta passa ao botão "Falar" do host (`PintaHostAdapter.renderVoiceInput`). */
export interface PintaVoiceInputProps {
  /** O rótulo do botão ("Falar a hipótese"). */
  rotulo: string
  /** O texto transcrito: vai para o campo; a criança confere e guarda. */
  onTexto: (texto: string) => void
}

/** As marcas dos desenhos (`PintaHostAdapter.drawingMarks`), o mesmo contrato do Estúdio. */
export interface PintaDrawingMarks {
  /** Confere a versão na conta, sem iniciar outro envio da fila. */
  renameSaved?(id: string, name: string): Promise<boolean>
  /** Busca o que outro aparelho gravou na conta. */
  refreshGallery?(): void
  /** Só o aparelho que reservou o pedido envia a mudança. */
  claimRename?(markId: string): Promise<boolean>
  list(): Promise<{
    /** Instante da consulta no servidor. Sem ele só escondemos (nunca o relógio do aparelho). */
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
    renames: readonly { id: string; itemId: string; name: string }[]
  }>
  /** Guarda a marca do desenho tirado. Lança quando não gravou (o desenho volta à galeria). */
  remove(itemId: string, name: string): Promise<void>
  /** O aparelho apagou de vez (`deleted`) ou aplicou o nome novo (`applied`). */
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

/** Um arquivo que o responsável mandou (`.pinta.json` ou `.zip` do Pinta). */
export interface PintaGuardianInboxItem {
  id: string
  name: string
  file: Blob
}

export interface PintaGuardianInbox {
  list: () => Promise<PintaGuardianInboxItem[]>
  ack: (id: string) => Promise<void>
}

/** O formato da imagem baixada (o mesmo vocabulário da conta, `core/creations/exportacoes`). */
export type PintaImageExportFormat = 'png' | 'gif' | 'folha' | 'svg'

/**
 * Chrome do HOST dentro da barra do Pinta (07/09/2026): o botão de esconder o menu lateral
 * da comunidade e o selo "Guardado na sua conta". Espelho ESTRUTURAL do `HostChrome` do
 * community-kids (zero import entre pacotes) — só dados, nunca elemento React: o Pinta
 * desenha com os próprios botões e tons. Chega pelo `PintaHostChromeProvider` (exportado),
 * que o host renderiza em volta do `<PintaApp>`; sem Provider (aula, playground) é `null`.
 */
export interface PintaHostChromeMenu {
  /** Menu escondido = `aria-pressed` do botão. */
  hidden: boolean
  /** `aria-label` ('Esconder menu' | 'Mostrar menu'). Nunca vira `title`. */
  label: string
  onToggle: () => void
}

export interface PintaHostChromeStatus {
  tone: 'muted' | 'ok' | 'warn' | 'danger'
  icon: 'upload' | 'download' | 'cloud' | 'offline' | 'alert'
  /** Curto, para a barra do editor. */
  label: string
  /** A frase inteira (cabeçalho da galeria e `title`). */
  text: string
}

/**
 * A seta da GALERIA de volta à seção do host (11/09/2026: "← Criar"). Só a galeria desenha;
 * o editor já volta para a galeria pela seta dele. É um `<a href>`: o clique simples chama
 * `onNavigate` (navegação do host) e o com Ctrl/Cmd/do meio fica com o navegador.
 */
export interface PintaHostChromeBack {
  /** O nome acessível ("Voltar para Criar"): a seta é só o ícone. Nunca vira `title`. */
  label: string
  href: string
  onNavigate: () => void
}

/**
 * A nuvem da CONTA está ligada (11/09/2026). A galeria mostra a pílula `label` em repouso,
 * quando o `status` não tem nada a dizer, e conta os desenhos "na sua conta" em vez de
 * "neste aparelho". O editor não lê este campo (ali só o `status` fala).
 */
export interface PintaHostChromeAccount {
  label: string
}

/**
 * O pedido de ajuda da recuperação (23/11/2026): o que a equipe precisa para restaurar as edições
 * guardadas neste aparelho sem pedir arquivo à criança. Só identifica a recuperação; os bytes
 * ficam no aparelho.
 */
export interface PintaRecoveryHelpReport {
  kind: 'retained-recovery'
  /** O perfil do Pinta neste aparelho (o nome do armazenamento local). */
  profile: string
  /** Quando a criança pediu ajuda (ISO 8601). */
  requestedAt: string
  /** Cada edição guardada e os desenhos que ela leva (o nome, quando a galeria o conhece). */
  operations: readonly {
    opId: string
    drawings: readonly { id: string; name: string | null }[]
  }[]
}

/**
 * O canal de recados do host: o MESMO do "Preciso de ajuda" da aula. Sem ele (aula, playground,
 * host que ainda não liga o canal) o botão não aparece.
 */
export interface PintaHostChromeHelp {
  /** Manda o pedido à equipe; devolve onde a resposta aparece ("nos seus recados"). */
  send(report: PintaRecoveryHelpReport): Promise<{ label: string; href: string }>
}

export interface PintaHostChrome {
  menu: PintaHostChromeMenu | null
  status: PintaHostChromeStatus | null
  back: PintaHostChromeBack | null
  account: PintaHostChromeAccount | null
  help?: PintaHostChromeHelp | null
  /**
   * O "Me ajuda" amarelo da barra da Faísca (16/12/2026): um link para a página de ajuda do host
   * (`/como-fazer` no kids). Ausente ou `null`, o botão não aparece.
   */
  askHelp?: PintaHostChromeAskHelp | null
  /**
   * "Pedir orientação à equipe" do painel Apoios do Visionário (18/12/2026): um link para onde a
   * equipe responde (os Recados no Kids). O mesmo dado do `askHelp`. Ausente ou `null`, o botão
   * não aparece.
   */
  askGuidance?: PintaHostChromeAskHelp | null
  /**
   * A moldura do Família (17/12/2026): as quatro ferramentas com nome, coleção e ação principal
   * (a fonte única é `familia/src/lib/criar.ts`). Com ela, o editor comum veste o cabeçalho
   * marinho, a barra branca e o rodapé de `@sistemazero/ui/editor-frame`. Só a conta adulta do
   * Família manda; ausente ou `null` (Kids, aulas, playground), a barra de sempre.
   */
  frame?: EditorFrameInfo | null
}

export interface PintaHostChromeAskHelp {
  href: string
  label: string
  /**
   * A navegação do host (sem recarregar). Como na seta da galeria: o clique simples chama esta e o
   * com Ctrl/Cmd/Shift/Alt ou o botão do meio fica com o navegador. Ausente, o link navega sozinho.
   */
  onNavigate?: () => void
}
