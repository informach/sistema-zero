export class RespostaDeSalvamentoError extends Error {
  constructor(readonly status: number) {
    super(`Salvamento recusado (${status})`)
  }
}

/** A banca recusou a venda sem consumir nada (`VENDA_REPETIDA`: já vendeu hoje). */
export class VendaRecusadaNoServicoError extends RespostaDeSalvamentoError {
  constructor(
    status: number,
    readonly codigo: string | null,
  ) {
    super(status)
  }
}
