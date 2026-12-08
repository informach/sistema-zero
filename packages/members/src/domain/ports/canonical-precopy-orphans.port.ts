/**
 * Virada, lote V8: a limpeza dos objetos órfãos da pré-cópia da V4 (cópias no armazenamento
 * canônico que nenhuma linha canônica vai usar). Só com a fonte em `canonical`, depois da folga da
 * ativação e sem corte capaz de admitir: fora disso, recusa como os transportes canônicos (409 de
 * reabrir em `legacy`, 503 da pausa em `frozen`) ou não faz nada, e quem chama para quieto.
 */
export interface CanonicalPrecopyOrphansRepository {
  /**
   * Manda no máximo `limit` destinos órfãos das ferramentas livres para a fila de retirada canônica
   * (que confere as referências antes de apagar e grava o recibo). Devolve quantos entraram.
   */
  retire(input: { limit: number; activatedBefore: Date; at: Date }): Promise<number>
}
