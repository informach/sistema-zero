import { useContext } from 'react'
import { useStore } from 'zustand'
import { createStore, type StoreApi } from 'zustand/vanilla'
import type { IDEMode } from '#core'
import { StudioStoresContext } from './storesContext'

export type BottomTab = 'console' | 'terminal' | 'ai'
/**
 * A gaveta do clássico (blocos e Ponte, redesenho de 11/2026): sempre à vista embaixo, fechada
 * só com as abas e os contadores, ou aberta numa das abas. `performance` é a aba Desempenho
 * (proposta aprovada em 20/11/2026, `docs/estudio-evolucao/paineis-proposta.md`).
 */
export type ClassicDockTab =
  | 'closed'
  | 'console'
  | 'problems'
  | 'investigate'
  | 'performance'
  | 'tests'
  /** Laboratório do Multiplayer (só a equipe, `multiplayerLab`): as quatro telas do projeto. */
  | 'multiplayer'
/** As três abas da janela "Materiais do jogo" — e as três portas dela no menu ⋯. */
/** `fonts` só aparece nos projetos Raylib (TTF/OTF), e não tem porta no menu ⋯. */
export type AssetsTab = 'images' | 'sounds' | 'models3d' | 'fonts'
export type ConsoleVisibilityOverride = boolean | null

/**
 * Sem escolha manual, o Console segue o padrão pedagógico do modo. Depois da
 * primeira ação no menu, a preferência da instância prevalece até o Studio ser
 * desmontado (a store não é persistida nem pertence ao projeto).
 */
export function resolveConsoleVisibility(
  mode: IDEMode | undefined,
  override: ConsoleVisibilityOverride,
): boolean {
  return override ?? mode === 'code'
}

interface UIStore {
  bottomTab: BottomTab
  setBottomTab: (t: BottomTab) => void
  showExtensions: boolean
  setShowExtensions: (b: boolean) => void
  /** Abre a janela "Materiais do jogo" — overlay, espelho do showExtensions. */
  showAssets: boolean
  setShowAssets: (b: boolean) => void
  /** Qual aba a janela mostra. Sobrevive a fechar e reabrir (a criança volta onde estava). */
  assetsTab: AssetsTab
  /**
   * O que as três PORTAS do menu ⋯ fazem. A regra precisa ser previsível para uma
   * criança: fechada, abre naquela aba; aberta em OUTRA aba, TROCA a aba (clicar
   * em "Sons" com a janela nas imagens não pode fechar tudo); aberta naquela
   * mesma aba, fecha — a porta é a entrada e a saída. É por isso que isto é uma
   * ação da store e não um `setShowAssets` na Topbar: só aqui dá para ver o
   * estado anterior das duas coisas de uma vez.
   */
  openAssetsTab: (tab: AssetsTab) => void
  /**
   * Trocar de aba DENTRO da janela. ⚠️ NÃO é o `openAssetsTab`: com ele, clicar
   * na aba que já está ativa caía no ramo "mesma aba, fecha" e a janela inteira
   * sumia. Uma aba não é um interruptor — ela só escolhe o que mostrar. (Achado
   * no navegador; nenhum teste de componente pegava, porque o painel isolado não
   * estava ligado à store.)
   */
  setAssetsTab: (tab: AssetsTab) => void
  showPreview: boolean
  setShowPreview: (b: boolean) => void
  /**
   * "Jogo maior" do palco clássico (redesenho de 11/2026): com `true`, blocos e jogo dividem a
   * tela meio a meio; com `false`, o jogo volta ao tamanho de sempre ao lado dos blocos.
   */
  stageLarge: boolean
  setStageLarge: (b: boolean) => void
  /** A gaveta do clássico: começa fechada (D4 da proposta); a criança abre pela aba. */
  classicDock: ClassicDockTab
  setClassicDock: (tab: ClassicDockTab) => void
  /**
   * A aba Desempenho ligou a medida: a prévia monta o jogo com a ponte de medida
   * (`preview/devtoolsBridge.ts`). As fatias medidas moram com a ponte, fora do pacote de abertura.
   */
  measuring: boolean
  /**
   * A aba Investigar ligou: a prévia monta o jogo com o leitor das variáveis e a ponte. As duas
   * chaves são escritas com `setState` pelos painéis (baixados sob demanda), sem setter próprio:
   * cada byte aqui entra no pacote de abertura do modo Blocos, que tem teto.
   */
  investigating: boolean
  /**
   * "Testar só esta parte" (o Inventor): a prévia roda só as pilhas de uma parte. Variante de
   * sessão (nada vai ao projeto), escrita com `setState` pelas partes do Inventor.
   */
  trialRun: import('../preview/trialRun').TrialRun | null
  /** As peças do teste, registradas pelo painel de blocos (que já carrega o gerador). */
  testeDaParte: import('../preview/trialRun').TesteDaParte | null
  /**
   * Pedidos do palco da Cena Viva ao editor de blocos (a casa de um personagem, o escolhido, a cena
   * do começo; `official-extensions/cena-viva/stageRequests.ts`), já conferidos pela prévia, em
   * fila e com o projeto de cada um. O editor CONSOME a fila: aplica só os do projeto aberto, com
   * os blocos carregados, e a esvazia. Escrito com `setState` pela prévia, como as chaves acima.
   */
  cenaStageRequests: readonly { projectId: string; request: unknown }[]
  /**
   * A arrumação pedida pelo painel do Estúdio embaixo da prévia (pôr e tirar personagem,
   * `readCenaArrumacaoRequest`): nunca vem do documento do jogo. O editor de blocos consome a fila
   * como a de cima.
   */
  cenaArrumacao: readonly { projectId: string; request: unknown }[]
  /**
   * "Ver os blocos" de um personagem (o cartão do escolhido no painel da Cena Viva): o editor de
   * blocos rola até os programas que o citam e os destaca por um instante. `at` distingue dois
   * pedidos seguidos do mesmo personagem.
   */
  cenaVerBlocos: { projectId: string; quem: string; at: number } | null
  /** O botão de som da barra (Faísca): o jogo toca sem som. O `projectMuted` do host vence. */
  soundOff: boolean
  /** O editor de blocos está aberto para receber os pedidos do palco (sem ele, nada é guardado). */
  cenaStageEditorOpen: boolean
  /**
   * Quantas vezes a criança apertou Rodar (a barra, o palco da Cena Viva, Rodar de novo) nesta
   * instância: o "Uma mudança, um teste" do Explorador zera a contagem de mudanças a cada uma.
   * Escrito com `setState` pela prévia.
   */
  cenaRodadas: number
  /**
   * O Rodar apertado com o jogo escondido (`useClassicStage`): a prévia da Cena Viva do Explorador,
   * que abre parada, desta vez abre rodando e apaga a marca.
   */
  cenaRodarAoAbrir: boolean
  /** As Versões do Explorador abertas (a barra de cima abre; o lembrete do palco também). */
  versoesAbertas: boolean
  /** O painel "Mais opções" da barra do design system está aberto, no lugar do jogo. */
  maisOpcoes: boolean
  /** A janela de Compartilhar aberta: pela barra ou, na aula, depois de enviar o projeto. */
  compartilhando: boolean
  /**
   * Alguém de fora pediu para trazer arte de uma biblioteca (o + do palco da Cena Viva: o Pinta
   * no palco 2D, o Molda no 3D): a janela dos materiais abre o diálogo dela e limpa o pedido.
   * `pinta-cenario` (o + dos Cenários, 16/12/2026) abre o Pinta só com os fundos, e fechar a
   * janela do Pinta fecha a dos materiais junto. Escrito com `setState`.
   */
  libraryImportPending: 'pinta' | 'pinta-cenario' | 'molda' | null
  /**
   * O gravador das falas da Cena Viva aberto pelo bloco "falar" (só com a autorização dos
   * responsáveis): `onSaved` recebe o nome do som guardado. Escrito com `setState`.
   */
  speechRecorder: { onSaved: (name: string) => void } | null
  // O Console deriva do modo enquanto `null` (Blocos/Ponte oculto, Código
  // visível). A primeira ação manual grava um boolean que prevalece em qualquer
  // modo/projeto nesta instância. Terminal/IA continuam booleanos porque só
  // existem no contexto de Código.
  consoleVisibilityOverride: ConsoleVisibilityOverride
  setConsoleVisibilityOverride: (value: ConsoleVisibilityOverride) => void
  showTerminal: boolean
  setShowTerminal: (b: boolean) => void
  /** @deprecated No separate AI panel. Legacy open commands are redirected to the configured tutor. */
  showAI: boolean
  setShowAI: (b: boolean) => void
  /** Quando `true`, o preview executa e atualiza automaticamente (Play). Quando `false`, para de renderizar e esvazia o iframe (Parar). */
  previewRunning: boolean
  setPreviewRunning: (b: boolean) => void
  togglePreviewRunning: () => void
}

export function createUIStore(): StoreApi<UIStore> {
  return createStore<UIStore>((set) => ({
    bottomTab: 'console',
    setBottomTab: (bottomTab) => set({ bottomTab }),
    showExtensions: false,
    setShowExtensions: (showExtensions) => set({ showExtensions }),
    showAssets: false,
    setShowAssets: (showAssets) => set({ showAssets }),
    assetsTab: 'images',
    openAssetsTab: (tab) =>
      set((s) =>
        s.showAssets && s.assetsTab === tab
          ? { showAssets: false }
          : { showAssets: true, assetsTab: tab },
      ),
    setAssetsTab: (assetsTab) => set({ assetsTab }),
    showPreview: true,
    setShowPreview: (showPreview) => set({ showPreview }),
    stageLarge: false,
    setStageLarge: (stageLarge) => set({ stageLarge }),
    classicDock: 'closed',
    setClassicDock: (classicDock) => set({ classicDock }),
    measuring: false,
    investigating: false,
    trialRun: null,
    testeDaParte: null,
    cenaStageRequests: [],
    cenaArrumacao: [],
    cenaVerBlocos: null,
    soundOff: false,
    cenaStageEditorOpen: false,
    cenaRodadas: 0,
    cenaRodarAoAbrir: false,
    versoesAbertas: false,
    maisOpcoes: false,
    compartilhando: false,
    libraryImportPending: null,
    speechRecorder: null,
    consoleVisibilityOverride: null,
    setConsoleVisibilityOverride: (consoleVisibilityOverride) => set({ consoleVisibilityOverride }),
    showTerminal: true,
    setShowTerminal: (showTerminal) => set({ showTerminal }),
    showAI: true,
    setShowAI: (showAI) => set({ showAI }),
    previewRunning: true,
    setPreviewRunning: (previewRunning) => set({ previewRunning }),
    togglePreviewRunning: () => set((s) => ({ previewRunning: !s.previewRunning })),
  }))
}

const defaultUIStore = createUIStore()

type BoundUseUIStore = (<T>(selector: (s: UIStore) => T) => T) & StoreApi<UIStore>

/**
 * Hook por instância: lê a store do <Studio> mais próximo; fora de um Studio
 * cai na default de módulo. As estáticas (getState/setState/subscribe) operam
 * SEMPRE na default — contrato dos testes.
 */
export const useUIStore: BoundUseUIStore = Object.assign(function useUIStoreHook<T>(
  selector: (s: UIStore) => T,
): T {
  const stores = useContext(StudioStoresContext)
  return useStore(stores?.ui ?? defaultUIStore, selector)
}, defaultUIStore)

export function useUIStoreApi(): StoreApi<UIStore> {
  const stores = useContext(StudioStoresContext)
  return stores?.ui ?? defaultUIStore
}
