import { createContext, useContext } from 'react'
import {
  type AnyBlockLevel,
  type BlockLevel,
  DEFAULT_LEARNING_LEVEL,
  IDE_MODES,
  type IDEMode,
  normalizeBlockLevel,
} from '#core'
import type { AIProvider } from '../ai/contracts'
import { sanitizeFetchOrigins } from '../preview/csp'
import { DEFAULT_HEARTBEAT_TIMEOUT_MS, DEFAULT_LOOP_BUDGET_MS } from '../preview/limits'
import { type PythonLearningLevel, resolvePythonLearningLevel } from '../python/learning'
import type { StudioLimits } from '../state/projectStore'
import type { StudioExtensionPresentation } from './extension-presentation'

/** @deprecated Compatibility only; configure StudioTutorConfig for the Studio assistant UI. */
export interface StudioAIConfig {
  /**
   * Provider gerenciado pelo host. Use um adapter que converse com o BFF do
   * produto; segredos de OpenRouter nunca devem atravessar props client-side.
   */
  provider?: AIProvider
  /** Legacy model value, retained for existing adapters. */
  model?: string
  /**
   * Legacy capability value. Studio no longer presents a local credential form.
   */
  allowUserKey?: boolean
}

export interface StudioFeatures {
  /** Painel de preview (iframe sandbox). Default: true. */
  preview?: boolean
  /** Capacidade do Console. Default: true; a visibilidade inicial depende do modo. */
  console?: boolean
  /** Painel de extensões + botão na Topbar. Default: true. */
  extensions?: boolean
  /** Botão "Exportar" na Topbar (gera o ZIP de deploy). Default: true. */
  export?: boolean
  /** Item ⋯ → "Baixar o código" (ZIP da FONTE, para continuar no VSCode). Default: true. */
  download?: boolean
  /** Aba Terminal (WebContainer). Default: false — exige COOP/COEP no host. */
  terminal?: boolean
  /** @deprecated Retained for host compatibility; no longer exposes an assistant or local key UI. Use tutor. */
  ai?: boolean | StudioAIConfig
  /**
   * Habilita criar e converter projetos Pro. O tipo do projeto define os modos:
   * clássico usa Blocos/Ponte e Pro usa Código. O terminal local fica ligado por
   * padrão, mas pode ser desligado quando o host fornece um `proRuntime` remoto.
   */
  professional?: boolean
  /**
   * O passeio de primeiros passos no primeiro jogo de blocos (redesenho do clássico, 11/2026,
   * D6). Default: false — só o host do Estúdio livre liga (`studio-full-editor` do member-shell);
   * a aula, a oficina ao vivo e a demonstração da professora nunca (o robô de gravação e a fala
   * da aula guiam ali; o balão roubaria a tela compartilhada).
   */
  firstStepsTour?: boolean
  /**
   * O Histórico do projeto do Pro (proposta aprovada em 21/11/2026): versões guardadas neste
   * computador. Default: ligado; a aula desliga (`LESSON_DEFAULT_FEATURES`), porque o rascunho da
   * aula nunca é apagado e as versões ocupariam espaço para sempre (revisão do lote 7).
   */
  projectHistory?: boolean
  /**
   * O editor no jeito da faixa Faísca (proposta Cena Viva, 06/12/2026), para quem ainda não lê:
   * só as gavetas da extensão de blocos com figura, com ícone; sem Pesquisar, Áreas do projeto,
   * Mais blocos, barra de baixo, Ponte e Zappy; encaixe mais fácil (raio 48), segurar para ouvir,
   * tocar para encaixar e o aviso para deitar o tablet. Ficam Rodar, Parar, Desfazer e
   * Compartilhar. Sem o passeio de primeiros passos (é todo em texto e aponta para as Áreas e a
   * barra de baixo, que não existem aqui). Default: false. ⚠️ Fixado na montagem do editor de
   * blocos (opções do Blockly). A plataforma liga junto `allowedModes: ['blocks']` e só num
   * projeto da Cena Viva (`member-shell/lib/cena-viva-band.ts`).
   */
  faisca?: boolean
  /**
   * Palavras ao lado das figuras dos blocos com figura (faixa Explorador): a palavra acompanha a
   * escolha ("feliz", "sumir"). Default: false.
   */
  blockWords?: boolean
  /**
   * O editor no jeito da faixa Explorador (proposta visual de 11/12/2026, prancha F1): as gavetas
   * da Cena Viva viram quadrados coloridos com o ícone e o NOME embaixo, e o palco ganha o Começo e
   * o número das estrelas. Só num projeto da Cena Viva. Default: false.
   */
  explorador?: boolean
  /**
   * O editor da faixa Construtor (proposta visual de 11/12/2026, pranchas F1 a F4 e P10): os
   * valores do jogo à vista junto do palco, o Começo, a lista de conferência, o Guardar como versão,
   * o Zappy que pede para testar e o "De onde veio" ao mostrar no Mural. Vale em projetos de
   * blocos; a Faísca e o Explorador vencem. Default: false.
   */
  construtor?: boolean
  /**
   * O editor da faixa Inventor (proposta visual de 11/12/2026, pranchas F1 a F5): soma-se ao
   * `construtor` (o host liga os dois) e acrescenta as partes do projeto, as fichas e coleções, a
   * Ponte explicada e o Zappy que pede casos conhecidos. Default: false.
   */
  inventor?: boolean
  /**
   * Arquiteto, Visionário e Realizador (13 anos ou mais; canvas "Trazer do Pinta e do Molda:
   * janelas por faixa", 16/12/2026): a janela única "Trazer materiais" (Pinta, Molda e Equipe,
   * filtros, marcar vários) no lugar das três janelas de trazer. Desligada quando a Faísca, o
   * Explorador ou o Construtor estão ligados. Adulto, aula sem faixa e Admin: desligada.
   * Default: false.
   */
  arquiteto?: boolean
}

/** Timeout default de processos não-interativos do terminal/dev-server (ms). */
export const DEFAULT_TERMINAL_PROCESS_TIMEOUT_MS = 180_000

/** Política de segurança do preview (srcdoc), resolvida da prop `limits`. */
export interface PreviewSecurityPolicy {
  /** Orçamento de tempo síncrono de um loop antes de cortar (ms). */
  loopBudgetMs: number
  /** Timeout do watchdog de heartbeat (ms). */
  heartbeatTimeoutMs: number
  /** Origens liberadas para fetch/XHR do código do aluno (já saneadas). */
  fetchAllowedOrigins: readonly string[]
  /** Timeout de processos não-interativos do terminal (ms); `jsh` é isento. */
  terminalProcessTimeoutMs: number
}

export function resolvePreviewSecurity(limits?: StudioLimits): PreviewSecurityPolicy {
  const loop = limits?.previewLoopBudgetMs
  const heartbeat = limits?.previewHeartbeatTimeoutMs
  const terminalTimeout = limits?.terminalProcessTimeoutMs
  return {
    loopBudgetMs: typeof loop === 'number' && loop > 0 ? loop : DEFAULT_LOOP_BUDGET_MS,
    heartbeatTimeoutMs:
      typeof heartbeat === 'number' && heartbeat > 0 ? heartbeat : DEFAULT_HEARTBEAT_TIMEOUT_MS,
    fetchAllowedOrigins: sanitizeFetchOrigins(limits?.fetchAllowedOrigins),
    terminalProcessTimeoutMs:
      typeof terminalTimeout === 'number' && terminalTimeout > 0
        ? terminalTimeout
        : DEFAULT_TERMINAL_PROCESS_TIMEOUT_MS,
  }
}

const DEFAULT_PREVIEW_SECURITY: PreviewSecurityPolicy = resolvePreviewSecurity()

/** Perfil de aprendizado fixado pelo host (divulgação progressiva). */
export interface LearningConfig {
  /** Python progression; omitted by older hosts means first steps. */
  pythonLevel?: PythonLearningLevel
  /** Nível fixado pelo professor. */
  level: BlockLevel
  /** Tipos de bloco sempre visíveis (allowlist da aula). */
  allowBlocks?: readonly string[]
  grantedBlockIds?: readonly string[]
  /** IDs de extensões que podem ser oferecidas para instalação. */
  allowExtensions?: readonly string[]
  /** Oferta/apresentação JavaScript, sem alterar acesso ou conteúdo de projetos existentes. */
  extensionPresentation?: StudioExtensionPresentation
  /** Nomes de categoria sempre visíveis. */
  allowCategories?: readonly string[]
  /** Se o aluno pode revelar o avançado (toggle nas configurações). */
  allowLevelReveal: boolean
}

export interface LearningConfigInput {
  pythonLevel?: PythonLearningLevel
  /** Aceita a escala LEGADA de 3 níveis (jsonb de aulas antigas, embutidores antigos). */
  level?: AnyBlockLevel
  allowBlocks?: readonly string[]
  grantedBlockIds?: readonly string[]
  allowExtensions?: readonly string[]
  extensionPresentation?: StudioExtensionPresentation
  allowCategories?: readonly string[]
  allowLevelReveal?: boolean
}

/**
 * Fronteira ÚNICA de normalização do nível: TODA prop `level` pública passa por
 * aqui (StudioEditor/StudioLesson/StudioCore chamam 1× por instância), então os
 * consumidores internos (toolbox, ExtensionsPanel, SettingsDrawer) leem
 * `config.learning.level` JÁ normalizado — não re-normalize lá.
 */
export function resolveLearning(input?: LearningConfigInput): LearningConfig {
  return {
    pythonLevel: resolvePythonLearningLevel(input?.pythonLevel),
    level: normalizeBlockLevel(input?.level) ?? DEFAULT_LEARNING_LEVEL,
    allowBlocks: input?.allowBlocks,
    grantedBlockIds: input?.grantedBlockIds,
    allowExtensions: input?.allowExtensions,
    extensionPresentation: input?.extensionPresentation,
    allowCategories: input?.allowCategories,
    allowLevelReveal: input?.allowLevelReveal ?? true,
  }
}

const DEFAULT_LEARNING_CONFIG: LearningConfig = resolveLearning()

export interface ResolvedStudioConfig {
  preview: boolean
  console: boolean
  extensions: boolean
  export: boolean
  download: boolean
  terminal: boolean
  ai: boolean
  /** Modo profissional ligado (dev-server WebContainer). */
  professional: boolean
  /** O passeio de primeiros passos (ver `StudioFeatures.firstStepsTour`). */
  firstStepsTour: boolean
  /** O Histórico do projeto do Pro (ver `StudioFeatures.projectHistory`). */
  projectHistory: boolean
  /** O editor no jeito da faixa Faísca (ver `StudioFeatures.faisca`). */
  faisca: boolean
  /** Palavras ao lado das figuras (ver `StudioFeatures.blockWords`). */
  blockWords: boolean
  /** O editor no jeito da faixa Explorador (ver `StudioFeatures.explorador`). */
  explorador: boolean
  /** O editor da faixa Construtor (ver `StudioFeatures.construtor`). */
  construtor: boolean
  /** O editor da faixa Inventor (ver `StudioFeatures.inventor`). */
  inventor: boolean
  /** A janela "Trazer materiais" do Arquiteto em diante (ver `StudioFeatures.arquiteto`). */
  arquiteto: boolean
  aiConfig: { provider?: AIProvider; model?: string; allowUserKey: boolean }
  allowedModes: readonly IDEMode[]
  previewSecurity: PreviewSecurityPolicy
  learning: LearningConfig
}

/**
 * Parte da config derivada SÓ de `features`/`allowedModes`. `previewSecurity` e
 * `learning` ficam de fora de propósito: dependem da prop `limits` e do perfil de
 * aprendizado, que o Studio resolve por instância via `resolvePreviewSecurity` /
 * `resolveLearning`. Mantê-los fora daqui impede que um chamador receba
 * silenciosamente os defaults de módulo (ignorando os limites do host) — só o
 * call site do Studio (e o STANDALONE_CONFIG) os anexa.
 */
export type BaseStudioConfig = Omit<ResolvedStudioConfig, 'previewSecurity' | 'learning'>

export function resolveStudioConfig(
  features: StudioFeatures | undefined,
  allowedModes: readonly IDEMode[] | undefined,
): BaseStudioConfig {
  const ai = features?.ai ?? false
  const aiObject = typeof ai === 'object' ? ai : {}
  const professional = features?.professional ?? false
  // `allowedModes` é a allowlist do HOST. NÃO forçamos mais 'code' quando
  // `professional` está ligado: agora os modos dependem do TIPO do projeto
  // (modesForKind) — básico = Blocos/Ponte, pro = Código. `professional` só
  // habilita CRIAR/CONVERTER projetos profissionais (a Topbar intersecta a
  // allowlist com os modos do `kind`).
  const modes = allowedModes?.filter((mode) => IDE_MODES.includes(mode)) ?? IDE_MODES
  const resolvedModes = modes.length > 0 ? modes : IDE_MODES
  return {
    preview: features?.preview ?? true,
    console: features?.console ?? true,
    extensions: features?.extensions ?? true,
    export: features?.export ?? true,
    download: features?.download ?? true,
    // O modo profissional usa terminal por padrão no runtime local. Aulas e
    // autores com runtime remoto podem desligá-lo explicitamente.
    terminal: professional ? (features?.terminal ?? true) : (features?.terminal ?? false),
    ai: ai !== false,
    professional,
    firstStepsTour: (features?.firstStepsTour ?? false) && !(features?.faisca ?? false),
    projectHistory: features?.projectHistory ?? true,
    faisca: features?.faisca ?? false,
    blockWords: features?.blockWords ?? false,
    explorador: (features?.explorador ?? false) && !(features?.faisca ?? false),
    construtor:
      (features?.construtor ?? false) &&
      !(features?.faisca ?? false) &&
      !(features?.explorador ?? false),
    inventor:
      (features?.inventor ?? false) &&
      !(features?.faisca ?? false) &&
      !(features?.explorador ?? false),
    arquiteto:
      (features?.arquiteto ?? false) &&
      !(features?.faisca ?? false) &&
      !(features?.explorador ?? false) &&
      !(features?.construtor ?? false) &&
      !(features?.inventor ?? false),
    aiConfig: {
      provider: aiObject.provider,
      model: aiObject.model,
      allowUserKey: aiObject.allowUserKey ?? !aiObject.provider,
    },
    allowedModes: resolvedModes,
  }
}

// Legacy configuration defaults remain compatible — these values apply to
// componentes renderizados FORA de um <Studio> (lista do playground, testes).
export const STANDALONE_CONFIG: ResolvedStudioConfig = {
  preview: true,
  console: true,
  extensions: true,
  export: true,
  download: true,
  terminal: true,
  ai: true,
  professional: false,
  firstStepsTour: false,
  projectHistory: false,
  faisca: false,
  blockWords: false,
  explorador: false,
  construtor: false,
  inventor: false,
  arquiteto: false,
  aiConfig: { allowUserKey: true },
  allowedModes: IDE_MODES,
  previewSecurity: DEFAULT_PREVIEW_SECURITY,
  learning: DEFAULT_LEARNING_CONFIG,
}

const StudioConfigContext = createContext<ResolvedStudioConfig>(STANDALONE_CONFIG)

export const StudioConfigProvider = StudioConfigContext.Provider

export function useStudioConfig(): ResolvedStudioConfig {
  return useContext(StudioConfigContext)
}
