import { ValidationError } from '../shared/errors'

/** This is a candidate for an authenticated charge GET, never evidence of payment. */
export function validateProviderPixTxid(txid: string): void {
  if (typeof txid !== 'string' || !/^[a-zA-Z0-9]{26,35}$/.test(txid))
    throw new ValidationError('Identificador de aviso Pix inválido')
}

export function validateProviderPixBatch(txids: readonly string[]): void {
  if (!Array.isArray(txids) || txids.length < 1 || txids.length > 100)
    throw new ValidationError('Lote de avisos Pix inválido')
  for (const txid of txids) validateProviderPixTxid(txid)
}
