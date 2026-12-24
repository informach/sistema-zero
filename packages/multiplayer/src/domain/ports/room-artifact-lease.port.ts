/**
 * MP-27: o pin da revisão da publicação que a sala segura no studio-runtime, pela capacidade que o
 * Worker assinou (`/v1/room-leases/<token>`). Quem guarda a capacidade não tem nenhum token do
 * Worker: cada uma só alcança o próprio pin.
 */
export interface RoomArtifactLeases {
  /** Solta o pin (`DELETE`). `true` quando o Worker diz solto ou não o conhece mais. */
  release(url: string): Promise<boolean>
  /** Renova o pin (`POST`); o novo prazo, ou `null` quando não renovou. */
  renew(url: string): Promise<Date | null>
}
