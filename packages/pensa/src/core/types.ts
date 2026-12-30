import type {
  PensaBoardNarrationRef,
  PensaDestination,
  PensaFaiscaStory,
  PensaNarratableRef,
} from '@sistemazero/core/pensa'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import type { ReservaDeNome } from '@sistemazero/ui/kids/galeria/caixa'
import type { ReactNode } from 'react'

export interface PensaTransport {
  request<T>(
    path: string,
    init?: {
      method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
      body?: unknown
    },
  ): Promise<T>
}

export class PensaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly scope?: 'day' | 'month',
  ) {
    super(message)
    this.name = 'PensaApiError'
  }
}

export class PensaStudioOpenError extends Error {
  constructor(
    readonly reason: 'board-save' | 'cloud-check',
    options?: ErrorOptions,
  ) {
    super(reason, options)
    this.name = 'PensaStudioOpenError'
  }
}

export type PensaMascotPose = 'happy' | 'thinking' | 'celebrating' | 'sleeping' | 'speaking'

export interface PensaPintaSketchOrigin {
  nodeId: string
  /** Os traços serializados ou a imagem que estava em Quem? na saída. */
  art: string
}

/** Browser integration only. Project availability is supplied by the server. */
export interface PensaHostAdapter {
  /** Editorial previews use an ephemeral board transport rather than the learner's account. */
  boardStorage?: 'account' | 'temporary'
  viewerId?: string
  transport: PensaTransport
  mode: 'kids' | 'adult'
  theme?: 'light' | 'dark'
  /** Kids only: the Zappy poses. Adult hosts omit them and the planner shows no mascot. */
  mascotImages?: Partial<Record<PensaMascotPose, string>>
  /** Ilustrações dos cartões de início. As ideias salvas usam os quadros da conta. */
  galleryArt?: {
    blank: string
    faisca: readonly [string, string, string]
    explorador: readonly [string, string, string]
  }
  /**
   * The host already knows this is a read-only support session. Without it the planner still
   * switches to read-only when the BFF answers `IMPERSONATION_READONLY`.
   */
  readOnly?: boolean
  /** Optional AI only; existing projects and manual boards remain usable. */
  aiAllowed?: boolean
  /** Quem combinou de desligar a conversa com o Zappy (só com `aiAllowed` falso). */
  aiOff?: 'familia' | 'escola'
  renderListen?: (reference: PensaNarratableRef) => ReactNode
  /** Texto de um quadro salvo, autorizado pelo host e reproduzido sob demanda. */
  renderBoardListen?: (input: {
    key: string
    textos: readonly string[]
    rotulo: string
    prepare(): Promise<PensaBoardNarrationRef[] | null>
  }) => ReactNode
  /**
   * O "Ouvir" da Faísca (15/12/2026): o texto que a PLATAFORMA escreveu (a pergunta do lugar, o
   * nome da figura, a frase da ação) sai na voz do Zappy (ElevenLabs, no Kids). Com `textoLivre`,
   * o texto é da criança: o host lê com a voz do aparelho e nunca o manda a um serviço de voz.
   * Sem o campo, o botão não aparece.
   */
  renderPlatformListen?: (input: {
    textos: string[]
    rotulo: string
    textoLivre?: boolean
  }) => ReactNode
  renderVoiceInput?: (input: {
    value: string
    onChange(value: string): void
    onBusyChange(busy: boolean): void
    disabled: boolean
    textareaId: string
  }) => ReactNode
  onOpenMission(input: {
    missionId: string
    destination: PensaDestination
    studioProjectId: string
    studioAuthoring: 'blocks' | 'code'
  }): void
  onOpenGame(input: {
    projectId: string
    studioProjectId: string
    studioAuthoring: 'blocks' | 'code'
  }): void
  /**
   * "Fazer no Estúdio" do quadro da Faísca (15/12/2026): o host cria (ou acha) o projeto da Cena
   * Viva da ideia e navega para ele. A história leva figuras, imagens e ações, sem os balões
   * escritos pela criança. Recusa (lança) quando não consegue: o quadro mostra o recado. Sem o
   * campo, o botão não aparece.
   */
  onOpenStudio?: (input: { story: PensaFaiscaStory; boardId: string }) => Promise<void>
  /** Abre a cópia editável de Quem? no Pinta. */
  onOpenPintaSketch?: (boardId: string, original: PensaPintaSketchOrigin) => void
  /** Retorno explícito do Pinta, consumido uma vez no quadro de origem. */
  takePintaSketchReturn?: (
    boardId: string,
  ) => (PensaPintaSketchOrigin & { image: string; source: string }) | null
  /**
   * O selo "No Estúdio" da galeria da Faísca (15/12/2026): dos quadros pedidos, os que já têm o
   * projeto da ideia no Estúdio deste aparelho. Sem o campo (ou falhando), nenhum cartão mostra
   * o selo.
   */
  ideasInStudio?: (boardIds: readonly string[], signal: AbortSignal) => Promise<readonly string[]>
  /**
   * "Meus desenhos" do quadro da Faísca (15/12/2026): os desenhos do Pinta da criança, para pôr
   * num lugar. `list` traz o nome (escrito pela criança: nunca vai à voz do Zappy) e a miniatura;
   * `image` devolve a imagem que entra no quadro (data URL PNG, JPEG ou WebP de até 350.000
   * caracteres, o teto do nó `image`). Os dois lançam quando não conseguem. Sem o campo (sem o
   * Pinta), a seção não aparece.
   */
  pintaDrawings?: PensaPintaDrawings
  /**
   * As marcas das ideias (galeria "Minhas ideias" da Faísca, 19/12/2026), o mesmo contrato das
   * marcas do Pinta e do Molda. Com elas, o "Tirar daqui" ESCONDE a ideia por 30 dias (o
   * responsável pode trazer de volta no Família; depois o servidor a apaga de vez) e o nome novo
   * do responsável vale na próxima vez que a galeria abre. Ausente = o "Tirar daqui" apaga.
   */
  ideaMarks?: PensaIdeaMarks
}

/** As marcas das ideias (`PensaHostAdapter.ideaMarks`). */
export interface PensaIdeaMarks extends ReservaDeNome {
  list(): Promise<{
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
    renames: readonly { id: string; itemId: string; name: string }[]
  }>
  /** Guarda a marca da ideia tirada. Lança quando não gravou (a ideia volta à galeria). */
  remove(itemId: string, name: string): Promise<void>
  /** O aparelho aplicou o nome novo (`applied`); `deleted` fica para o servidor. */
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

export interface PensaPintaDrawing {
  id: string
  name: string
  /** A miniatura (data URL) para a grade da escolha. */
  thumb: string
}

export interface PensaPintaDrawings {
  list(signal: AbortSignal): Promise<readonly PensaPintaDrawing[]>
  image(id: string, signal: AbortSignal, use?: 'character' | 'scene'): Promise<string>
}

export interface PensaHostChromeMenu {
  hidden: boolean
  label: string
  onToggle(): void
}
export interface PensaHostChromeBack {
  label: string
  href: string
  onNavigate(): void
}
export interface PensaHostChrome {
  menu: PensaHostChromeMenu | null
  back: PensaHostChromeBack | null
  /** "Me ajuda", na barra do quadro aberto: abre ao lado, sem sair dele. */
  askHelp?: { label: string; href: string; onNavigate?: () => void; open?: boolean } | null
  /**
   * A moldura do Família (lote D do Pensa do Família): as quatro ferramentas com nome, coleção e
   * ação, da fonte única `familia/src/lib/criar.ts`. O quadro adulto lê o seletor daqui; sem ela
   * (playground, testes) cai no `FAMILIA_TOOLS`.
   */
  frame?: EditorFrameInfo | null
}
