import type { StudioCodeAnchor } from '@sistemazero/core/studio/code-anchor'
import type { CSSProperties, Ref } from 'react'
import type { AnyBlockLevel, IDEMode, Locale } from '#core'
import type { StudioPlayerOriginAdapter } from '../components/preview/playerOriginAdapter'
import type { EditableStudioProject as Project } from '../core/editableProject'
import type { StudioPersistence } from '../persistence/types'
import type { StudioLimits } from '../state/projectStore'
import type { StudioFeatures } from './config'
import type { StudioExtensionPresentation } from './extension-presentation'
import type { StudioMoldaLibraryAdapter } from './molda-library'
import type { StudioMultiplayerOnline } from './multiplayer-online'
import type { StudioPintaLibraryAdapter } from './pinta-library'
import type { PrepareProDependencies, StudioProRuntimeAdapter } from './pro-runtime'
import type { StudioShareAdapter } from './share'
import type { StudioSonoraLibraryAdapter } from './sonora-library'
import type { StudioTeamLibraryAdapter } from './team-library'
import type { StudioTheme } from './theme'
import type { StudioTutorConfig } from './tutor'

export type StudioLocale = Locale

export type StudioTaskSession = import('@sistemazero/ui/pensa-mission-session').PensaMissionSession

/**
 * A ideia do Pensa Faísca aberta no Estúdio (15/12/2026): a faixa "Minha ideia" ao lado dos
 * blocos, no lugar da missão. Só aparece com o projeto `projectId` aberto.
 */
export interface StudioPensaIdea {
  /**
   * `null`: a leitura do quadro falhou (rede, servidor). A faixa não some calada: mostra "Sua ideia
   * não veio agora" com "Tentar de novo" (`retry`). Canvas "Estados da Faísca, parte 2".
   */
  story: import('@sistemazero/core/pensa/faisca').PensaFaiscaStory | null
  /** Relê o quadro depois da falha. */
  retry?: () => void
  /** O projeto da ideia (`ideia-<32 hex>`). */
  projectId: string
  /** Aguarda a fila do projeto antes de deixar o editor. */
  sync?: () => Promise<void>
  /** "Voltar ao meu plano". */
  onBack?: () => void
}

/** Acesso imperativo à instância (prop `ref` do Studio — React 19). */
export interface StudioHandle {
  /** Snapshot atual do projeto (síncrono). */
  getProject(): Project | null
  /** Invalidates host feedback when the project or its editing authority changes. */
  onProjectChange?(listener: () => void): () => void
  /** Code pointers are local to this editor instance; coordinates use the viewport. */
  getCodeCursorAnchor(clientX: number, clientY: number): Promise<StudioCodeAnchor | null>
  getCodeCursorPosition(anchor: StudioCodeAnchor): Promise<{ left: number; top: number } | null>
  onCodeCursorChange(listener: () => void): () => void
  /** Força flush: persiste via adapter (se houver) e emite onChange/onSave. */
  save(): Promise<void>
  /** Substitui o projeto inteiro (ex.: host recarregou do servidor). Remonta os editores. */
  replaceProject(project: Project): void
  /** Freeze mutations and execution, flush editor buffers and return a complete snapshot.
   * The host must commit it durably before granting a different writer. */
  prepareHandoff(): Promise<Project>
  /** Apply a confirmed remote revision without autosave or automatic execution. */
  applyObservedRevision(project: Project, revision: number): Promise<void>
  /** Resume only after the host has confirmed this exact revision and writer epoch. */
  resumeAuthorship(revision: number): void
  setMode(mode: IDEMode): void
  isDirty(): boolean
  /** Abre a janela de Compartilhar (a aula a oferece depois de enviar o projeto). */
  openShare(): void
}

/**
 * Props de EDITOR — comuns ao núcleo e aos dois componentes públicos
 * (<StudioEditor> e <StudioLesson>). NÃO inclui curadoria de aprendizado (essa
 * vive só no <StudioLesson> via {@link StudioLearningProps}).
 */
export interface StudioCommonProps {
  /** Presentation only; independent of repertoire and execution rights. */
  pedagogicalPresentation?: import('@sistemazero/core/creator-tools').CreatorPedagogicalPresentation
  presentationControls?: import('@sistemazero/ui/creator-presentation').CreatorPresentationController
  /**
   * Projeto inicial (uncontrolled: o Studio é dono do estado a partir daqui).
   * É sanitizado com as mesmas regras de projetos persistidos; um payload
   * inválido renderiza um aviso no lugar do editor. Para recarregar de fora,
   * use `handle.replaceProject()` ou troque a referência da prop.
   */
  initialProject: Project
  editingAccess?: 'author' | 'observer'
  /** Host-confirmed live-room writer generation; a change stops the preceding Python run. */
  writerEpoch?: number | null
  onRevisionApplied?: (revision: number) => void
  /** Defaults to true for existing editors. Observers never auto-run. */
  autoRun?: boolean
  /** Required in a live room: a failed origin adapter never falls back to srcdoc. */
  previewOriginAdapter?: StudioPlayerOriginAdapter
  requireIsolatedPreview?: boolean
  /**
   * Casca canônica do Clássico: URL em outro site (Worker) ou o caminho fixo
   * /v1/classic-shell/1.html do host para WebKit. O jogo fica em srcdoc opaco dentro dela.
   * A entrega em outro site conserva o isolamento qualificado do Firefox; a entrega WebKit
   * preserva o foco do teclado, sem isolamento de CPU. A mesma página/confirmação em ambos.
   * Ignorada quando há previewOriginAdapter ou requireIsolatedPreview.
   */
  previewShellUrl?: string
  /** Project audio only; independent of the classroom microphone. */
  projectMuted?: boolean
  /**
   * Onde persistir: 'local' (IndexedDB embutido, default), 'none' (o host
   * salva via onChange/onSave) ou um adapter custom. ESTÁTICO por instância:
   * trocar exige remount.
   */
  persistence?: StudioPersistence
  /** Preferences are separate from project content; static per instance. Local persistence supplies a scoped default. */
  workspacePreferences?: import('./workspace').StudioWorkspacePreferencesAdapter
  /**
   * Liga/desliga partes do editor. Defaults: preview/console/extensões ON;
   * terminal OFF (exige COOP/COEP no host — ver docs/embedding.md); IA OFF
   * (`true` = BYOK; objeto injeta chave/modelo do host).
   */
  features?: StudioFeatures
  /**
   * Modos exibidos na Topbar (default: os 3). Se o modo do projeto não estiver
   * na lista, o editor abre no primeiro permitido.
   */
  allowedModes?: readonly IDEMode[]
  /** Abre neste modo (sobrepõe o modo salvo no projeto, sem marcar sujo). */
  initialMode?: IDEMode
  /**
   * Limites de política (tamanho de arquivo/projeto, nº de extras). Defaults
   * generosos; anti-DoS profundos continuam internos. Estático por instância.
   */
  limits?: StudioLimits
  /**
   * Snapshot completo do projeto no MESMO debounce do autosave (1s) e em todo
   * flush (salvar explícito, pagehide, unmount). Emitido também com
   * persistence 'none' — é assim que o host persiste no backend.
   *
   * `ctx.reason` distingue o autosave do debounce (`'autosave'`) do flush de
   * fechamento (`'flush'`): no flush o transporte normal (fetch) é abortado pela
   * navegação, então o host deve usar `navigator.sendBeacon` / `fetch` com
   * `keepalive` — a biblioteca não pode fazer isso por você. Ver docs/embedding.md.
   */
  onChange?: (project: Project, ctx?: { reason: 'autosave' | 'flush' }) => void
  /** Após salvar explícito (botão Salvar / handle.save()). Promise rejeitada marca erro no badge. */
  onSave?: (project: Project) => void | Promise<void>
  /**
   * Erros não-fatais que o editor CONTEVE sozinho — o host decide se reporta.
   *
   * `persistence`: autosave/save que falhou.
   * `render`: uma boundary de SEÇÃO segurou um erro de render (`area` diz qual,
   * ex.: `zappy`). Sem este fio, um crash contido morre num `console.error` e a
   * próxima ocorrência volta a ser adivinhação — foi o que aconteceu com o
   * tutor derrubando a IDE em 08/2026.
   */
  onError?: (
    error:
      | { kind: 'persistence'; message: string }
      | { kind: 'render'; area: string; message: string; stack?: string },
  ) => void
  onModeChange?: (mode: IDEMode) => void
  /** Editor montado e projeto hidratado. */
  onReady?: () => void
  /** Terminal result for each prepared snapshot, including same-id replacements. */
  onProjectOpeningSettled?: (result: {
    projectId: string
    status: 'ready' | 'blocked' | 'error'
  }) => void
  /**
   * Tema visual. Sem a prop, segue o tema das configurações internas do
   * próprio Studio (Settings/toggle da Topbar). Aplicado como data-sz-theme no
   * ROOT do componente — nunca no <html> do host.
   */
  theme?: StudioTheme
  /** Idioma da UI (default pt-BR). Estático por instância: trocar exige remount. */
  locale?: StudioLocale
  /**
   * Sai do editor (ex.: volta à lista de projetos do host). Sem ela, a Topbar
   * esconde o botão "Projetos" e o logo vira estático.
   */
  onExit?: () => void
  /**
   * Chamado depois de converter e persistir um projeto básico como Pro. O host
   * pode navegar para a rota isolada do WebContainer sem perder a conversão.
   */
  onPromoteToPro?: (project: Project) => void | Promise<void>
  /**
   * Compilador remoto opcional do modo Pro. Usado nas aulas para manter o
   * runtime pesado e não confiável fora do navegador da criança. Sem ele, o
   * modo Pro usa o WebContainer local do Estúdio Completo.
   */
  proRuntime?: StudioProRuntimeAdapter
  /**
   * "Meus testes" no Pro: o executor dos testes no servidor (o do "Verificar projeto"). Sem ele,
   * a aba não aparece no Pro. Estático por instância.
   */
  studentTestsServer?: import('./student-tests-server').StudioStudentTestsServer
  /** Ao fim de cada rodada dos casos de teste, o resumo (o host guarda). Estático por instância. */
  onStudentTestsRun?: (
    summary: import('./student-tests-server').StudioStudentTestsRunSummary,
  ) => void
  /** Canonical lock preparation for authenticated local WebContainer hosts. */
  prepareProDependencies?: PrepareProDependencies
  /** Approved language catalog and providers, shared by editor and public player. */
  runtimeEnvironment?: import('../runtime/environment').StudioRuntimeEnvironment
  /**
   * Registra beforeunload enquanto houver mudanças não salvas (default true).
   * Hosts SPA com navegação própria podem desligar e usar handle.isDirty().
   */
  blockUnloadWhenDirty?: boolean
  /**
   * Adapter de "Compartilhar" (publicar no Mural dos Criadores). Quando
   * presente, a Topbar mostra o botão Compartilhar ao lado do Salvar; o host
   * implementa `generateDescription` (servidor) + `publish`. Ausente (default)
   * → sem botão. Estável por instância (latchado, igual ao `share`). Serve
   * ao estúdio de aula (hoje) e ao estúdio completo (produto futuro).
   */
  share?: StudioShareAdapter
  /**
   * Motivo para DESABILITAR o botão Compartilhar (vira a dica/tooltip). Texto
   * presente → o botão aparece, porém desabilitado; `undefined` → habilitado.
   * Ao contrário do `share` (latchado), é VOLÁTIL: o host pode trocá-lo conforme
   * o estado — ex.: "Envie o projeto ao professor primeiro", que some após a
   * entrega liberar o compartilhamento.
   */
  shareDisabledReason?: string
  /**
   * Callback OPCIONAL "Trazer o que eu enviei" (Estúdio da AULA): quando
   * presente, a Topbar mostra o item ⋯ → "Trazer o que eu enviei" que o
   * dispara. O HOST puxa do servidor o projeto enviado ao professor e substitui o
   * editor via `StudioHandle.replaceProject`. Ausente (default) → sem item.
   * Estável por instância (latchado, igual à `share`).
   */
  onCloudSync?: () => void
  /**
   * Callback OPCIONAL de abrir outro projeto (proposta aprovada em 21/11/2026): no Pro que veio
   * de "Virar profissional", o menu ⋯ ganha "Abrir a versão em blocos", que chama este callback
   * com o id da cópia em blocos guardada na conversão. O HOST navega. Ausente → sem item. O
   * Studio sempre chama a versão mais recente do callback.
   */
  onOpenProject?: (projectId: string) => void
  /**
   * Callback OPCIONAL "editar este desenho no Pinta": quando presente, os
   * desenhos vindos do Pinta ganham um botão de editar na aba "Imagens" (na
   * biblioteca "Meus desenhos" e nas imagens já usadas no projeto). O HOST abre o
   * Pinta — em aba nova — já naquele desenho; o Studio só entrega o id.
   * Ausente (default) → sem botão (embed do admin, bloco de aula).
   * Estável por instância (latchado, igual à `share`).
   * `tab`: a aba que o Studio já abriu DENTRO do clique, quando precisou preparar o desenho
   * antes de saber o id (o desenho de um jogo de exemplo): o host só a leva ao Pinta, em vez
   * de abrir outra (o Safari do iPad bloqueia `window.open` depois de um `await`).
   */
  onEditDrawing?: (drawingId: string, tab?: Window | null, pose?: boolean) => void
  /**
   * Callback OPCIONAL "editar esta criação no Molda": quando presente, os modelos,
   * céus e texturas trazidos do Molda ganham o botão "Editar" na janela dos materiais.
   * O HOST abre o Molda, em aba nova, já naquela criação; o Studio só entrega o id.
   * Ausente (default) → sem botão. Estável por instância (latchado, igual à `share`).
   */
  onEditCreation?: (creationId: string) => void
  /**
   * Adapter OPCIONAL "Trazer do Pinta": quando presente, a aba "Imagens"
   * ganha o botão que abre a modal com TODOS os desenhos da galeria do Pinta
   * (busca + importar direto ao projeto), e a seção "Meus desenhos" some
   * (substituída pela modal). O host só o passa com posse do Pinta E do
   * Estúdio (produtos vendidos à parte). Ausente (default) → sem botão.
   * Mudanças de perfil/posse substituem o adapter e cancelam importações antigas.
   */
  pintaLibrary?: StudioPintaLibraryAdapter
  /**
   * Adapter OPCIONAL "Trazer do Molda": quando presente, a aba "Modelos 3D"
   * ganha o botão que abre a modal com TODAS as criações da galeria do Molda
   * (modelos `.glb`, texturas `.png`, céus `.hdr`; busca + importar direto ao
   * projeto). O host só o passa com posse do Molda E do Estúdio (produtos
   * vendidos à parte). Ausente (default) → sem botão. Estável por instância
   * (latchado, igual à `share`).
   */
  moldaLibrary?: StudioMoldaLibraryAdapter
  sonoraLibrary?: StudioSonoraLibraryAdapter
  /**
   * Adapter OPCIONAL "Trazer da equipe" (Pensa em equipe, 14/10/2026): quando presente, a
   * janela dos materiais ganha o botão "👥 Trazer da equipe", que lista as artes entregues
   * pelas colegas nas missões do plano e as traz para o jogo pelo MESMO caminho do Pinta e
   * do Molda. ⚠️ NÃO é latchado (diferente dos outros adapters): o host só descobre a
   * equipe depois de abrir o jogo, então o botão aparece quando ele passa o adapter. O host
   * mantém a referência ESTÁVEL. Ausente (default) → sem botão.
   */
  teamLibrary?: StudioTeamLibraryAdapter
  /**
   * Mostra os EXEMPLOS prontos (CORE_EXAMPLES + os `examples` das extensões) no
   * painel de Extensões. Default `false` — os exemplos são material de TESTE do
   * admin e podem estar desatualizados/com erro, então ficam escondidos para
   * clientes; hoje só o playground local liga. Latchado por instância (igual à
   * `share`). Ver {@link useStudioExamplesVisible}. (A vitrine de kits da
   * `ProjectList` recebe a mesma flag por prop direta — ela vive fora do núcleo.)
   */
  showExamples?: boolean
  /**
   * Laboratório do Multiplayer para a equipe interna: a loja oferece o complemento oculto e o
   * editor abre o simulador local de quatro jogadores. O host deriva do PAPEL da conta. Default
   * `false`; latchado por instância. Ver {@link useStudioMultiplayerLab}.
   */
  multiplayerLab?: boolean
  /**
   * Salas da criança (MP-45): `'child'` liga a aba "Jogar junto" para quem criou o jogo, com o
   * Multiplayer instalado no projeto e o adaptador `multiplayerOnline`. O host só liga com o
   * Multiplayer aberto para as famílias e a chave "Abrir salas com os jogos que criou" do
   * responsável; quem decide se a sala abre é o servidor. Sem o laboratório da equipe. Latchado.
   * `'school'` (Multiplayer na escola): a mesma aba como "Jogar com a turma" no Estúdio da aula do
   * tablet, sem convite (a sala aparece para os colegas da turma); o host liga com o combinado.
   */
  multiplayerRooms?: 'child' | 'school'
  /**
   * Sala ONLINE do laboratório (Etapa 6.4): as rotas do BFF do host para abrir a sala do projeto
   * salvo e entrar com o código. Só vale com `multiplayerLab` (ou `multiplayerRooms`); latchado. Sem ele, a
   * aba "Quatro jogadores" fica só com a sala local. Ver {@link useStudioMultiplayerOnline}.
   */
  multiplayerOnline?: StudioMultiplayerOnline
  /**
   * Falas gravadas da Cena Viva: a criança grava a própria voz para o bloco "falar" (o som fica no
   * projeto e só toca no palco). É a escolha dos pais, que a plataforma guarda; default `false`
   * (o gravador não aparece). Não latchado. Ver {@link useStudioRecordedSpeech}.
   */
  recordedSpeechAllowed?: boolean
  /**
   * Menu de AUTORIA da atividade guiada (botão direito num bloco): "Travar/Destravar este bloco",
   * "Virar lacuna" e "Mostrar no montador/Tirar do montador". Um objeto também liga "Oferecer este
   * bloco na paleta" (`onOfferInPalette`) e "Criar objetivo a partir deste bloco"
   * (`onCreateObjective`); sem o callback, o item some. Ausente (default) → sem menu de autoria.
   * A presença é latchada por instância; as chamadas vão sempre ao callback mais recente do host.
   */
  authoring?: boolean | import('./authoring').StudioAuthoringConfig
  /**
   * MONTADOR POR CARTÕES: um painel ao lado da paleta (no celular, uma faixa acima dos blocos)
   * com cartões grandes para os campos que a professora marcou ("Mostrar no montador"): tocar no
   * cartão muda o campo do bloco, mesmo travado. Default false. Latchado por instância.
   */
  assembler?: boolean
  /** Classes extras no root. O Studio preenche 100% do container do host. */
  className?: string
  style?: CSSProperties
  ref?: Ref<StudioHandle>
}

/**
 * Curadoria de aprendizado FIXADA pelo host (divulgação progressiva). Nasceu
 * exclusiva do <StudioLesson>; desde 07/2026 o <StudioEditor> também aceita —
 * o host kids abre o editor LIVRE num nível mais calmo (com "revelar
 * avançado" ligado), em vez dos ~500 blocos de uma vez.
 */
export interface StudioLearningProps {
  /** Python has its own three levels; JavaScript keeps its existing level scale. */
  pythonLevel?: import('../python/learning').PythonLearningLevel
  /**
   * Degrau de aprendizado: cura a paleta de blocos por dificuldade × eixo 2D/3D
   * (escada de 6). Default: 'avancado-3d' (mostra tudo). Aceita também a escala
   * LEGADA de 3 níveis (aulas salvas antes da reforma) — `resolveLearning`
   * normaliza na fronteira. Estático por instância.
   */
  level?: AnyBlockLevel
  /** Tipos de bloco sempre visíveis, independente do nível (allowlist da aula). */
  allowBlocks?: readonly string[]
  /** Course-grant ceiling for offered JavaScript blocks; [] is explicitly empty. */
  grantedBlockIds?: readonly string[]
  /** IDs de extensões que a jornada/aula permite oferecer para instalação. */
  allowExtensions?: readonly string[]
  /** Oferta de novas escolhas JavaScript; não restringe abrir/importar o projeto atual. */
  extensionPresentation?: StudioExtensionPresentation
  /** Nomes de categoria sempre visíveis, independente do nível. */
  allowCategories?: readonly string[]
  /**
   * Permite o aluno revelar blocos avançados (toggle nas configurações). Default
   * true. O professor pode desligar para travar a paleta no nível definido.
   */
  allowLevelReveal?: boolean
}

/**
 * Props do motor {@link StudioCore} — superconjunto: editor + aprendizado. Os
 * dois componentes públicos repassam um subconjunto destas.
 */
export type StudioCoreProps = StudioCommonProps &
  StudioLearningProps & {
    /** Interno: somente StudioEditor encaminha este contrato. */
    tutor?: StudioTutorConfig
    /** Interno: somente StudioEditor encaminha este contrato. */
    taskSession?: StudioTaskSession
    /** Interno: somente StudioEditor encaminha este contrato. */
    pensaIdea?: StudioPensaIdea
  }

/**
 * Props do <StudioEditor> — editor completo independente (sem conceito de
 * AULA/atividade; a curadoria de aprendizado é opcional — default 'avancado-3d'
 * [topo da escada], paleta cheia, zero regressão p/ hosts existentes).
 */
export type StudioEditorProps = StudioCommonProps &
  StudioLearningProps & {
    /** Tutor somente leitura do Estúdio Completo. Não existe no StudioLesson. */
    tutor?: StudioTutorConfig
    /** Cartão de Criação restaurado pelo host via `?missao=`. */
    taskSession?: StudioTaskSession
    /** A ideia do Pensa Faísca (`?ideia=`): a faixa "Minha ideia". A missão tem prioridade. */
    pensaIdea?: StudioPensaIdea
  }

/**
 * Props do <StudioLesson> — editor configurável de aula: editor + curadoria de
 * aprendizado. Os objetivos da parte são conferidos pelo servidor, fora do editor.
 */
export type StudioLessonProps = StudioCommonProps & StudioLearningProps

/** @deprecated Use {@link StudioEditorProps} ou {@link StudioLessonProps}. Alias do {@link StudioCoreProps}. */
export type StudioProps = StudioCoreProps
