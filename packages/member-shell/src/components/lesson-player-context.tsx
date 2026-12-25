'use client'

import type {
  LearningBlockProgress,
  LessonLearningProgress,
  PlatformActionResult,
  ProjectObjectiveResult,
  ProjectObjectiveView,
  SectionProgressView,
  VideoWatchCoverage,
} from '@sistemazero/core/learning'
import type {
  EditableStudioProject,
  StudioMultiplayerOnline,
  StudioProjectPlayerProps,
} from '@sistemazero/studio'
import { createContext, type ReactNode, useContext } from 'react'
import type { CreationSource } from '../lib/canonical-creations-cloud'
import type { LessonDraftCloud } from '../lib/lesson-draft-cloud'
import type { LiveLessonWorkspace } from '../lib/live/lesson-slot'
import type { DialoguePose } from '../lib/types'
import type { DialogueSpeech } from './dialogue-block'

/** O que um player de vídeo da aula sabe fazer a pedido de fora (o flutuante e o aviso). */
export type LessonVideoControls = {
  play: () => void
  pause: () => void
  /** Leva o vídeo a um instante (os capítulos da gravação ao vivo). Opcional por player. */
  seek?: (seconds: number) => void
}

/**
 * Contexto provido pelo `LessonPlayer` aos blocos da aula (evita prop-drilling
 * por `LessonBlocks` → `BlockRenderer`). Fora do player (não acontece hoje) os
 * blocos exibem a prévia sem watermark ou persistência de posição.
 */
/** O que a página recebe de cada verificação do projeto. */
export interface ProjectCheckOutcome {
  /** Cumpriu o que a parte pede (sem obrigatórios, vale como cumprido). */
  passed: boolean
  objectives: readonly {
    label: string
    hint: string | null
    optional: boolean
    passed: boolean
    /**
     * O que o jogo mostrou no fim (o valor da variável, a posição, o texto), quando a verificação
     * leu um valor. Ausente nos objetivos de estrutura, na regra em JavaScript, no Python e com
     * o executor antigo.
     */
    observado?: string
  }[]
}

/** O estado do pedido de ajuda da parte, para o app desenhar (`renderHelpForm`). */
export interface LessonHelpFormView {
  text: string
  setText: (text: string) => void
  /** O texto tem fala transcrita. */
  markSpoken: () => void
  send: (body: string) => void
  close: () => void
  sending: boolean
  failed: boolean
  /** O pedido que acabou de sair: `pending` = guardado, ainda sem destinatário. */
  result: { pending: boolean; href: string | null } | null
  /** A parte de agora (de 1 em diante) e quantas a aula tem. */
  part: number
  parts: number
  voice: boolean
  viewerId: string | null
  context: string
}

export interface LessonPlayerContextValue {
  creatorPreferencesEndpoint?: import('../lib/creator-tool-preferences-client').CreatorToolPreferencesEndpoint
  creatorPreferencesReadOnly?: boolean
  creatorBand?: import('@sistemazero/core/age-bands').AgeBand | null
  /**
   * O "Ouvir" das telas de faixa nos blocos do Pensa, do Pinta e do Molda (`FAIXA_NA_AULA`, 17/12/2026) fala
   * com a voz do Zappy da plataforma (`renderZappyPlatformListen`). Só o Kids liga; o Família e a
   * Escola não passam, e a tela fica com a voz do aparelho.
   */
  creatorZappyVoice?: boolean
  /**
   * O Inventor que respondeu "Já escrevi código" (proposta visual de 11/12/2026, prancha P2): o
   * Estúdio da aula abre na Ponte quando a parte permite. Ausente = abre no modo salvo.
   */
  ponteAberta?: boolean
  /**
   * Virada, lote V6: onde as criações do sujeito moram, pela leitura da aula
   * (`lessonDraftSource`). `canonical`: o seletor da galeria lista do armazenamento canônico.
   * Ausente = o de sempre (V1).
   */
  creationSource?: CreationSource
  /** Personagem dos diálogos e instruções, fornecido pela comunidade que apresenta a aula. */
  dialogueMascot?: (pose: DialoguePose) => ReactNode
  /**
   * O rótulo técnico da regra de conclusão. No Kids, toda etapa participa da aula e a criança
   * acompanha o percurso pela barra de progresso, então esse aviso não acrescenta orientação.
   */
  showActivityRequirement?: boolean
  /**
   * Os pais esconderam a sequência de dias (Famílias e Escolas, lote 3): o quiz não anuncia as
   * conquistas de dias seguidos. Ausente = como antes.
   */
  streakHidden?: boolean
  renderInstruction?: (
    text: string,
    pose?: 'speaking' | 'thinking' | 'celebrating',
    speech?: DialogueSpeech,
  ) => ReactNode
  renderActionEvidence?: (result: PlatformActionResult) => ReactNode
  refreshAfterLearning?: () => void
  /** Progresso confirmado na resposta da atividade; permite continuar antes do refresh. */
  onSectionProgress?: (progress: SectionProgressView) => void
  /**
   * O resultado de cada "Verificar projeto" (os objetivos da parte, cumpridos ou não). A faixa de
   * resposta da Faísca no Kids ("Isso!" ou "Quase!") é desenhada pela página a partir daqui; quem
   * confere continua sendo o servidor, e o cartão de objetivos segue igual.
   */
  onProjectCheckResult?: (result: ProjectCheckOutcome) => void
  /**
   * Cada previsão conferida (o bloco de previsão: "O que vai acontecer?"). O fim da aula do
   * Explorador conta as previsões certas a partir daqui; quem corrige continua sendo o servidor.
   */
  onPredictionResult?: (result: { questionId: string; correct: boolean }) => void
  /**
   * Os objetivos da parte cujo projeto é o deste bloco Estúdio: a VISTA (rótulo, dica, extra), o
   * resultado guardado da última verificação (`savedResults`, da mesma revisão) e o que é preciso
   * para conferir de novo. Quem confere é o servidor.
   */
  sectionProjectCheck?: {
    sectionId: string
    revision: string
    blockId: string
    objectives?: ProjectObjectiveView[]
    savedResults?: ProjectObjectiveResult[]
  }
  submissionAllowedBlockIds?: string[]
  learningProgress?: LessonLearningProgress
  onLearningProgress?: (progress: LearningBlockProgress) => void
  lessonId: string
  courseSlug: string
  /**
   * Rótulo do watermark anti-pirataria do player de vídeo. Adulto = e-mail do
   * aluno; kids = rótulo do perfil ("Perfil <id8>", sem PII do responsável).
   */
  viewerWatermark: string | null
  /** O nome e a capa do curso e de quem estuda, para o certificado e o quiz do Kids. */
  doCurso?: { titulo: string; capa: string | null; aluno: string | null }
  /**
   * Id da sessão (no kids = PERFIL ativo; no adulto = conta). Isola o rascunho LOCAL do Estúdio
   * por perfil — irmãos no mesmo navegador não misturam o trabalho. `null` fora do player.
   */
  viewerId: string | null
  /**
   * A criança pode FALAR em vez de escrever para a equipe (14/10/2026): mostra o botão "Falar" no
   * pedido de ajuda e no recado do envio. Só o Kids passa, com a fala ligada pelos pais e no
   * servidor; o adulto e o Admin nunca passam.
   */
  voiceInput?: boolean
  /**
   * O gravador das falas da Cena Viva no Estúdio da aula (07/12/2026): a chave "Falas gravadas" dos
   * pais ligada, decidida no servidor do Kids. Ausente = sem gravador (o adulto, o Admin, a escola).
   * A publicação continua recusando o projeto com fala gravada.
   */
  recordedSpeech?: boolean
  /**
   * A Cena Viva da faixa no Estúdio da aula (C7b-a): `faisca` abre uma aula da Cena Viva no jeito
   * de quem ainda não lê (só Blocos), `explorador` mostra as palavras ao lado das figuras. Só o Kids
   * passa, pela faixa efetiva da criança; ausente = o editor de sempre (o adulto, o Admin, a escola).
   */
  cenaViva?: import('../lib/cena-viva-band').StudioCenaVivaMode
  /**
   * Os murais em que a criança publica (Famílias e Escolas, lote 17): o Compartilhar do bloco
   * Estúdio da aula mostra "Onde publicar" com dois ou mais. Só o player do Kids passa; sem ela, o
   * diálogo e o pedido são os de antes (o adulto, o Admin, a oficina ao vivo).
   */
  shareWalls?: import('@sistemazero/studio').StudioShareAdapter['walls']
  /**
   * Onde a resposta do "Preciso de ajuda" aparece. Ausente = os Recados (`/recados/<id>`); nos
   * cursos para pais do Kids (14/11/2026) é a Ajuda da área dos pais.
   */
  helpThread?: { href: (threadId: string) => string; label: string }
  /**
   * `false` tira o "Preciso de ajuda" da aula: o app não tem onde mostrar a resposta (o app Escola,
   * A4, que não tem Recados). Ausente = o botão de sempre.
   */
  helpRequests?: boolean
  /**
   * P1-14: o "Preciso de ajuda" da CRIANÇA passa pelo roteamento (`/api/members/help-requests`):
   * o servidor decide quem responde; com vínculo e sem principal válida o pedido fica guardado
   * com a família. Só o player da criança no Kids liga; adulto e cursos para pais seguem iguais.
   */
  helpRouting?: boolean
  /**
   * A origem do pedido quando a aula está aberta numa oficina ao vivo: o pedido vai à equipe do
   * encontro (o servidor confere a vaga). Ausente = a parte da aula (`lesson_section`).
   */
  helpOrigin?: { kind: 'workshop_occurrence'; occurrenceId: string } | null
  /**
   * O pedido de ajuda desenhado pelo app (a janela do Kids, 24/12/2026), no lugar do formulário do
   * rodapé. Quem abre é o "Preciso de ajuda" do rodapé; com `helpOpener`, é o app.
   */
  renderHelpForm?: (form: LessonHelpFormView) => ReactNode
  /** O `LessonSections` põe aqui a função que abre o pedido (`null` quando a aula não oferece). */
  helpOpener?: { current: (() => void) | null }
  /**
   * `false` desenha os links do "Como fazer" (`/como-fazer/<slug>`) como TEXTO. A biblioteca de
   * ajuda é da área da criança: nos cursos para pais do Kids a sessão do responsável não a abre.
   * Ausente = link.
   */
  helpLinks?: boolean
  /**
   * C2 (tablet da escola): a criança está fazendo algo que a janela não vê (o vídeo é um iframe).
   * O `LessonSections` chama a cada andamento, pausa e play do vídeo; o tablet renova a sessão do
   * crachá com isso. Ausente = nada.
   */
  onLearnerActivity?: () => void
  /**
   * C2 (tablet da escola): a entrega que esta sessão não alcança. O bloco mostra o texto no lugar do
   * botão de enviar. C2b: o desenho do Pinta abriu ao crachá. D3: a galeria também (`lessonGallery`);
   * o texto da galeria fica só para quem não guarda os trabalhos da aula (o perfil da família no
   * tablet, o perfil da escola ainda em preparo em casa). Ausente = as entregas de sempre.
   */
  deliveryUnavailable?: { pinta?: string; gallery?: string; pensa?: string }
  /**
   * D3 (tablet da escola e casa do perfil que veio da escola): a galeria da aula escolhe entre os
   * trabalhos DESTA aula (o rascunho guardado de cada editor do Estúdio ou do Pinta da aula, na
   * nuvem `lessonDrafts`), nunca as criações livres. `url` é onde a entrega vai; ausente, o caminho
   * de sempre da aula (o documento do tablet desvia ao BFF do crachá). Ausente = a galeria de
   * sempre (as criações guardadas na conta).
   */
  lessonGallery?: { url?: (lessonId: string, blockId: string) => string }
  /**
   * Revisão do C3b: onde o bloco do Pinta envia o desenho da aula. Ausente = a rota de sempre
   * (`/api/members/lessons/:aula/blocks/:bloco/pinta-document-delivery`). Em casa, o perfil que a
   * família assumiu da escola envia pelo BFF do objeto canônico; quem decide é o servidor, na
   * leitura da aula (`lessonDraftSource: 'canonical'`).
   */
  pintaDeliveryUrl?: (lessonId: string, blockId: string) => string
  /**
   * C2b (tablet da escola): a publicação além da entrega da aula (mural, galeria pública, links de
   * jogar) não abre a esta sessão. O bloco do Estúdio não monta o "Compartilhar" e mostra o texto
   * onde ele estaria. Ausente = a publicação de sempre.
   */
  publicationUnavailable?: string
  /**
   * C4 (tablet da escola): mandar o jogo da aula para o mural da escola. O bloco do Estúdio com
   * vitrine mostra "Mandar para o mural da escola" no lugar do texto de `publicationUnavailable`; a
   * professora aprova antes de o jogo aparecer. Ausente = o texto de sempre.
   */
  schoolWall?: SchoolWallPlayerAdapter
  /**
   * Multiplayer na escola (tablet da escola, com o combinado da turma ligado): a aba "Jogar com a
   * turma" no Estúdio da aula. O adaptador abre a sala da turma com o rascunho confirmado do bloco
   * (`/api/escola/salas`). Ausente = o Estúdio da aula sem sala online.
   */
  schoolMultiplayer?: StudioMultiplayerOnline
  /**
   * C3 (tablet da escola): o aluno entrou com o perfil da família, que não guarda os rascunhos da
   * aula no tablet. O bloco do Estúdio, do Pinta e do Molda (fora da galeria) mostra o texto no
   * lugar do editor: nada começa para depois se perder. Ausente = os editores de sempre.
   */
  editorUnavailable?: string
  /** Posição salva do vídeo (segundos) para retomar de onde parou. */
  initialPositionSeconds: number | null
  /** A cada `timeupdate` do vídeo (o consumidor faz o throttle de persistência). */
  onVideoProgress?: (seconds: number, percent: number) => void
  /** Flush imediato da posição (pause/ended). */
  onVideoFlush?: (seconds: number) => void
  onVideoCoverage?: (coverage: VideoWatchCoverage) => void
  /**
   * O vídeo começou ou parou de tocar. Quem liga é o `LessonSections`, POR BLOCO (o `BlockScope`
   * amarra o id): é o que decide se, ao ampliar a atividade, o vídeo vira o flutuante.
   */
  onVideoPlayingChange?: (playing: boolean) => void
  /** Fim natural da gravação, distinto de pausa ou desmontagem. */
  onVideoEnded?: () => void
  /** O player entrega como dar play e pausa nele (`null` ao desmontar). Mesmo dono do anterior. */
  registerVideoControls?: (controls: LessonVideoControls | null) => void
  /**
   * O mascote do aviso "assista ao vídeo primeiro". O shell não conhece o Zappy: o kids passa o
   * dele, o adulto e o admin ficam sem.
   */
  videoGateMascot?: ReactNode
  /** MP3 do aviso "assista ao vídeo primeiro", distribuído pelo app Kids. */
  videoGateAudioUrl?: string
  videoWatchRequiredBlockIds?: string[]
  materialRequiredBlockIds?: string[]
  materialRequiredItems?: { blockId: string; itemIds: string[] }[]
  materialAccessed?: boolean
  onMaterialAccess?: (method: 'opened' | 'downloaded') => Promise<void>
  /** Atualiza o estado do quiz e o gate da aula após responder. */
  refreshAfterQuiz?: () => void
  /** Re-renderiza a página após o envio do projeto do Estúdio (destrava o gate). */
  refreshAfterStudio?: () => void
  /**
   * O rascunho do Estúdio e do Pinta da aula guardado na conta (10/10/2026). Só o app que sabe
   * falar com a nuvem o passa (hoje o Kids); sem ele os blocos ficam só com o rascunho local.
   */
  lessonDrafts?: LessonDraftCloud | null
  /**
   * Aula de curso AO VIVO na sala (14/10/2026): o bloco Estúdio abre o projeto ao vivo da criança
   * (lease, revisões, ajuda da professora) em vez do rascunho local + "Enviar para a equipe". Só a
   * sala passa; as aulas gravadas nunca.
   */
  liveWorkspace?: LiveLessonWorkspace | null
  /**
   * A PÁGINA inteira de novo (24/12/2026). Os `refreshAfter*` relêem só a aula; publicar no Mural
   * muda também o curso, o nível e as ferramentas, que são da página.
   */
  refreshPage?: () => void
  /**
   * O jogo do bloco Estúdio para a festa do fim da aula ("Ver meu jogo", 24/12/2026). O bloco se
   * registra ao abrir e devolve quem o tira. Só o Kids passa.
   */
  registerLessonGame?: (blockId: string, game: LessonGameSource) => () => void
  /**
   * O projeto de um bloco Estúdio a cada mudança (01/11/2026). Só o palco de gravação passa: ele
   * guarda o que a parte gravada montou para abrir a parte seguinte com isso. Sem ele, nada muda.
   */
  onStudioProjectChange?: (blockId: string, project: unknown) => void
}

/** Um jogo pronto para rodar em tela cheia, com quem o prepara quando não é do Clássico. */
export type LessonGame = {
  project: EditableStudioProject
} & Pick<StudioProjectPlayerProps, 'pythonRuntimeEnvironment' | 'proBuild'>

export interface LessonGameSource {
  /** O projeto como está agora no editor; `null` = ainda não abriu ou não roda fora dele. */
  read(): LessonGame | null
}

/** C4: quem manda o jogo da aula ao mural da escola (o tablet; o servidor decide e confere). */
export interface SchoolWallPlayerAdapter {
  submit(input: { lessonId: string; blockId: string }): Promise<{ ok: boolean; message: string }>
}

const LessonPlayerContext = createContext<LessonPlayerContextValue | null>(null)

export const LessonPlayerProvider = LessonPlayerContext.Provider

export function useLessonPlayer(): LessonPlayerContextValue | null {
  return useContext(LessonPlayerContext)
}
