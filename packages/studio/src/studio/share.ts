import type { OrigemDoPost } from '@sistemazero/core/mural/origem'
import type { StudioPublication } from '@sistemazero/core/studio/python-publication'
import { createContext, useContext } from 'react'
import type { EditableStudioProject as Project } from '../core/editableProject'

/**
 * COMPARTILHAR — publicar o projeto no "Mural dos Criadores".
 *
 * O botão "Compartilhar" da Topbar aparece SÓ quando o host fornece um adapter.
 * Toda a parte de rede/servidor (gerar descrição com IA, subir print + projeto,
 * criar o post no Mural, gerar o link público de jogar) vive no HOST
 * (community-kids via member-shell). O Studio só ORQUESTRA a UX (confirmação,
 * edição da descrição, captura do print) e delega as duas operações de I/O ao
 * adapter — assim o pacote continua sem nenhum conhecimento de R2/hub/IA.
 *
 * Genérico de propósito: o mesmo adapter serve ao estúdio de AULA (`<StudioLesson>`,
 * hoje) e ao estúdio COMPLETO independente (`<StudioEditor>`, produto futuro) — os
 * dois recebem a prop `share`.
 *
 * Segue o padrão dos adapters de host: contexto INTERNO, latchado uma vez
 * por instância (valor estável), default `null` (sem adapter → sem botão), e NÃO
 * exportado pelo index — só os TIPOS do adapter são públicos.
 */

/** Links devolvidos pela publicação (o que a tela de sucesso mostra). */
export interface StudioShareResult {
  publicationId?: string
  /** `true` quando a publicação ATUALIZOU o post que o projeto já tinha no Mural. */
  /** Recebido pelo Mural, ainda sem link para jogar. */
  awaitingModeration?: boolean
  familyReview?: 'required' | 'requested'
  updated?: boolean
  /** `true` quando a publicação levou o post de outro mural para o escolhido (lote 17). */
  moved?: boolean
  /**
   * Um aviso do host para a tela de sucesso (lote 17): o jogo mudou de mural, mas a atualização do
   * post não entrou. Frase pronta para a criança ler.
   */
  notice?: string
  /** Página do Mural onde o projeto aparece (fechado, só comunidade). Opcional. */
  muralUrl?: string
  /** Página PÚBLICA de jogar (sem login), só o jogo + título. Opcional. */
  playUrl?: string
}

/** Entrada de {@link StudioShareAdapter.generateDescription}. */
export interface StudioShareGenerateInput {
  project: Project
  /** Título atual (default = `project.name`) — contextualiza o servidor. */
  title: string
}

/** Entrada de {@link StudioShareAdapter.publish}. */
export interface StudioSharePublishInput {
  /** Apenas pedir à família, sem publicar. */
  familyRequest?: boolean
  /** Stable for an exact publish request, including a retry after a lost response. */
  requestId?: string
  project: Project
  /**
   * Imagem da capa (data URL) — print automático do jogo OU upload da criança.
   * `null` quando a criança optou pela capa padrão do curso (ver `useAdminCover`).
   */
  coverDataUrl: string | null
  /**
   * `true` = usar a capa padrão configurada pelo admin (o HOST resolve a URL de
   * forma autoritativa no servidor). Mutuamente exclusivo com `coverDataUrl`.
   */
  useAdminCover?: boolean
  title: string
  /** Descrição final, já revisada/editada pela criança. */
  description: string
  /**
   * "De onde veio" dos recursos do projeto (faixa Construtor): `[{tipo, quantidade}]`, com o tipo
   * igual ao sufixo das chaves `share.origin.*`. Vai como dado do post (o host manda em `origem`);
   * a descrição não leva mais a frase. Ausente fora do Construtor; `[]` = tudo feito no Estúdio.
   */
  origem?: OrigemDoPost
  /**
   * Tag do DESAFIO do mês (`m:YYYY-MM`) — presente quando a criança marcou o
   * checkbox "Participar do Desafio" (só aparece com `adapter.challenge`). O
   * gate REAL (posse + mês) é do servidor, com drop silencioso da tag.
   */
  challengeKey?: string
  /** `true` = manter a capa que o post já tem (só ao atualizar). Exclusivo com as outras capas. */
  keepCover?: boolean
  /** "Publicar como jogo novo": cria outro post em vez de atualizar o que o projeto tem. */
  asNewPost?: boolean
  /**
   * A autoria do projeto (proposta visual do Arquiteto, prancha G4): o que decidiu e por quê, o
   * que ainda quer testar, os créditos e a ajuda do Zappy. Só vai quando a criança escreveu algo.
   */
  authorship?: StudioShareAuthorship | null
  /**
   * O mural escolhido (o `id` de um {@link StudioShareWall}), só quando o host passa
   * `walls` e há escolha a fazer. Ausente = o mural de sempre do host (o Mural dos Criadores).
   */
  wall?: string
}

/**
 * Um mural onde a criança pode publicar (Famílias e Escolas, lote 17). O host monta a lista;
 * o Studio só mostra a escolha e devolve o `id` no {@link StudioSharePublishInput.wall}.
 */
export interface StudioShareWall {
  /** O slug do mural no hub. */
  id: string
  /** 'Mural dos Criadores' | 'Mural da escola' | … */
  name: string
  /** Quem vê, numa frase curta. */
  audience: string
}

export interface StudioShareWalls {
  walls: StudioShareWall[]
  defaultWall: string | null
}

/**
 * O id do Mural dos Criadores Kids (espelho de `CREATOR_SHOWCASE_SLUGS.kids` do core; o teste
 * do ShareDialog confere). Com só ele na lista, o diálogo é byte a byte o de antes.
 */
export const STUDIO_CREATORS_WALL_ID = 'mural-dos-criadores'

/**
 * O que o host sabe do post do projeto no Mural. `unchanged` só vem quando o host
 * comparou o jogo (pedido com `compare`): `true` = nada mudou desde a última publicação.
 */
/** A autoria do projeto no Mural (Arquiteto): decisão, próximo teste, créditos e ajuda do Zappy. */
export interface StudioShareAuthorship {
  decision?: string
  nextTest?: string
  credits?: string
  zappy?: 'nenhuma' | 'ideias' | 'codigo'
}

export interface StudioShareStatus {
  published: boolean
  /** A autoria do post de agora (o diálogo abre com ela). */
  authorship?: StudioShareAuthorship | null
  playId?: string
  muralUrl?: string
  playUrl?: string
  title?: string
  description?: string
  coverUrl?: string | null
  /** O post foi ocultado pela equipe: a atualização segue valendo, mas ele não aparece. */
  hidden?: boolean
  gameUpdatedAt?: string | null
  /** O link guarda versões (o histórico aparece no diálogo). */
  history?: boolean
  unchanged?: boolean
  /** O mural do post de agora (o `id` de um {@link StudioShareWall}), quando o host sabe. */
  wall?: string
}

/**
 * Implementado pelo HOST. Duas operações assíncronas; o Studio não sabe (nem
 * precisa saber) como elas funcionam por dentro.
 */
export interface StudioShareAdapter {
  /** The host captures the verified compiled game as cover when no image is supplied. */
  proVerifiedCover?: boolean
  publication?: {
    get(playId: string, signal?: AbortSignal): Promise<StudioPublication | null>
    activate(
      input: {
        playId: string
        requestId: string
        expectedVersion: number
        revision: string
        disabled: boolean
      },
      signal?: AbortSignal,
    ): Promise<StudioPublication>
  }
  /**
   * O post que o projeto já tem no Mural. Presente → o botão vira "Atualizar no Mural"
   * quando já publicado, e o diálogo abre com a descrição e a capa de agora. `compare`
   * pede ao host para dizer se o jogo mudou (envia o projeto; mais caro).
   */
  status?(
    input: { project: Project; compare: boolean },
    signal?: AbortSignal,
  ): Promise<StudioShareStatus>
  /** Mostra a opção escondida "Publicar como jogo novo" (Estúdio Completo). */
  allowNewPost?: boolean
  /**
   * Os murais em que a criança pode publicar (lote 17). Ausente = o diálogo de sempre (o adulto,
   * a oficina ao vivo). Com dois ou mais, o diálogo mostra "Onde publicar"; com um só, usa o
   * nome dele no título; leitura que falha = como sem `walls`.
   */
  walls?(signal?: AbortSignal): Promise<StudioShareWalls>
  /**
   * Frase quando o jogo não mudou. Na aula o que vai ao Mural é o ENVIO, então a frase
   * pede para enviar a nova versão à equipe primeiro.
   */
  unchangedMessage?: string
  /**
   * DESAFIO do mês (game jam): presente → o ShareDialog mostra o checkbox
   * "🏆 Participar do Desafio: <title>"; marcado, o publish leva `challengeKey`.
   * O host SÓ passa quando a criança possui Clube+Estúdio (o gate real é o do hub).
   */
  challenge?: { key: string; title: string }
  /**
   * Título inicial do post. Ausente (ex.: Estúdio Completo) → cai no nome do projeto.
   */
  presetTitle?: string
  /**
   * `false` quando o título é autoritativo do host/servidor e não deve aparecer como
   * campo editável na UX. Default `true` para o Estúdio Completo/standalone.
   */
  titleEditable?: boolean
  /**
   * Descrição inicial do post. Na AULA, é o resumo do admin (a criança só ajusta);
   * abre já preenchido. No Estúdio Completo costuma vir vazio (a IA gera o rascunho).
   */
  presetDescription?: string
  /**
   * URL da capa PADRÃO configurada pelo admin (vitrine da aula). Quando presente,
   * o ShareDialog oferece "usar a capa da aventura" como fallback do print e a usa no
   * preview. O HOST re-resolve a URL no servidor ao publicar (não confia no cliente).
   */
  presetCoverUrl?: string
  apresentacaoDoModelo?: (nome: string) => string | null
  /**
   * Gera um rascunho CURTO (≤1 parágrafo, PT) via SERVIDOR (chave no servidor).
   * A política da família e a conexão opcional do responsável são resolvidas no servidor. Pode rejeitar/voltar vazio — o
   * dialog cai no modo "escreva você mesmo" sem travar a publicação.
   *
   * **OPCIONAL**: ausente → o dialog NÃO mostra o botão "Gerar/Regerar" nem gera
   * automaticamente (caso do Estúdio da AULA, onde o projeto já é conhecido e o
   * admin define o resumo — a criança só ajusta). Presente → IA disponível (Estúdio
   * Completo, onde o projeto é livre e ninguém sabe do que se trata).
   */
  generateDescription?(input: StudioShareGenerateInput): Promise<string>
  /** Publica no Mural. Resolve com os links; rejeita em falha (mensagem ao aluno). */
  publish(input: StudioSharePublishInput): Promise<StudioShareResult>
  /**
   * Opcional: chamado UMA vez quando a publicação dá certo (com os links). Presente → o
   * `ShareDialog` NÃO mostra a própria tela de sucesso: fecha e deixa o HOST comemorar (ex.: o
   * overlay do Zappy no kids, com o "Jogar"). Ausente (ex.: Estúdio Completo) → tela padrão.
   */
  onPublished?(result: StudioShareResult): void
  /**
   * Com `onPublished`, mostra a tela de sucesso do próprio dialog em vez de fechar (o host é
   * avisado, mas não tem comemoração própria). É o caso da aula da comunidade adulta: sem isso,
   * Publicar fechava a janela em silêncio e a pessoa nunca via o link do jogo.
   */
  showPublishedScreen?: boolean
}

// Contexto INTERNO: `null` = sem adapter → o botão
// "Compartilhar" não aparece. Provido SÓ pelo StudioCore quando o host passa `share`.
const StudioShareContext = createContext<StudioShareAdapter | null>(null)

export const StudioShareProvider = StudioShareContext.Provider

/** Adapter de compartilhar da instância atual (`null` quando o host não passou um). */
export function useStudioShare(): StudioShareAdapter | null {
  return useContext(StudioShareContext)
}

/**
 * Motivo de DESABILITAR o botão Compartilhar (tooltip), ou `null` = habilitado.
 * Diferente do adapter, este valor é VOLÁTIL (lido ao vivo, NÃO latchado): o host
 * troca conforme o estado (ex.: habilita após a entrega ao professor). `null`
 * default → botão habilitado quando há adapter.
 */
const StudioShareDisabledContext = createContext<string | null>(null)

export const StudioShareDisabledProvider = StudioShareDisabledContext.Provider

export function useStudioShareDisabledReason(): string | null {
  return useContext(StudioShareDisabledContext)
}
