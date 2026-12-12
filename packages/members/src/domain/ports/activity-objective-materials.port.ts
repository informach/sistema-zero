/** Server-only, bounded bytes of a published reference. Never accepts a URL or caller key. */
export interface ActivityObjectiveMaterials {
  read(input: Readonly<{ sha256: string; bytes: number }>, signal: AbortSignal): Promise<Uint8Array>
}
