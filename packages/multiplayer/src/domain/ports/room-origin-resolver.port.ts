import type { MultiplayerErrorCode, MultiplayerManifest } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { RoomOriginRequest } from '@sistemazero/multiplayer-client/room-protocol'
import type { MultiplayerActor } from '../actor'
import type { SchoolStandingProof } from './school-play.port'

/**
 * O espaço que a fonte reservou para o que a sala vai usar (no projeto salvo, as regras e o projeto
 * conferidos). Quem cria a sala confirma (`commit`) só depois que a sala nasceu, e solta
 * (`release`) em qualquer outro desfecho; cada um vale uma vez, e o segundo não faz nada.
 */
export interface RoomOriginHold {
  commit(now: Date): void
  release(): void
}

export interface ResolvedRoomOrigin {
  /**
   * A origem comprovada pela fonte. Na publicação, a revisão é a que a fonte leu; no projeto salvo,
   * o que a fonte prova é a cópia (`sourceHash`, conferido contra os bytes lidos), e a revisão é a
   * que o Members indicou ao BFF (nem o recibo nem o manifesto selados a carregam).
   */
  readonly origin: RoomOrigin
  /** O recibo de autoria da publicação; o projeto salvo prova pela cópia (`sourceHash`). */
  readonly ownershipReceiptHash: string | null
  readonly manifest: MultiplayerManifest
  /** O espaço reservado para a sala; sem ele, a origem não guarda nada no processo. */
  readonly hold?: RoomOriginHold
  /**
   * O nome do jogo como o projeto conferido o traz (MP-48: o Admin e o Família mostram o nome da
   * sala). Só exibição: nada decide por ele. Na publicação, o nome do projeto publicado lido.
   */
  readonly title?: string | null
  /**
   * As extensões instaladas no projeto conferido (`installedExtensions[].id`), lidas pela fonte na
   * cópia que o servidor compilou. A regra de abrir as recebe (prova da staging de 25/12/2026: quem
   * ainda vai ganhar a extensão no editor não abre sala com ela). Ausente: a fonte não tem projeto
   * (as publicações de teste).
   */
  readonly extensions?: readonly string[]
  /**
   * Multiplayer na escola: a turma de agora do aluno que a fonte do rascunho da aula perguntou
   * antes de ler a cópia. A regra de abrir usa a MESMA resposta (uma consulta só por abertura).
   */
  readonly schoolStanding?: SchoolStandingProof
  /**
   * MP-27: o pin da revisão da publicação no studio-runtime, que a sala grava com ela (na mesma
   * transação), renova enquanto está aberta e solta quando fecha. Só a publicação tem.
   */
  readonly artifactLease?: {
    /** A capacidade do Worker: `POST` renova, `DELETE` solta. */
    readonly url: string
    /** A referência da sala no runtime (o uuid derivado da chave de criação pelo BFF). */
    readonly roomKey: string
    readonly leaseUntil: Date
  }
}

export type RoomOriginResolution =
  | { readonly ok: true; readonly room: ResolvedRoomOrigin }
  | {
      readonly ok: false
      readonly reason: MultiplayerErrorCode
      /** A origem ainda está sendo preparada (o mapa do Mundo 3D): quem pediu repete depois. */
      readonly retryAfterMs?: number
      /** O motivo do mundo recusado, para a tela escolher a frase. */
      readonly hint?: RoomRefusalHint
    }

/**
 * O motivo do Mundo 3D recusado para a sala online: a foto do mundo no studio-runtime
 * (`world-pending`, `world`, `page`), o mundo grande demais para a partida (`world-budget`, MP-38)
 * ou o Mundo 3D do Pro que a foto do servidor ainda não monta (`pro-host`, MP-44).
 */
export type RoomRefusalHint = 'world-pending' | 'world' | 'page' | 'world-budget' | 'pro-host'

/**
 * Fonte confiável da origem do jogo de uma sala. O pedido diz só QUAL origem (o tipo e o id, e no
 * projeto salvo a cópia que o BFF assinou); autoria, regras e kernel vêm daqui. O `signal` é o de
 * quem pediu: cancelado (a borda desistiu), a fonte para de ler.
 */
export interface RoomOriginResolver {
  resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: RoomOriginRequest
    readonly now: Date
    readonly signal?: AbortSignal
  }): Promise<RoomOriginResolution>
}
