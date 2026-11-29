import { Client, type ClientOptions } from '@colyseus/sdk'

/** Transporte interno do host confiável. Não é uma API de rede para o código do aluno. */
export function createTransportClient(endpoint: string, options?: ClientOptions): Client {
  return new Client(endpoint, options)
}
