/**
 * Lê o corpo de ENTRADA inteiro antes de repassar ao upstream.
 *
 * Causa (Bun 1.3.11, `fetch` cliente): com corpo em stream (`duplex: 'half'`), se o upstream
 * responde antes de ler o corpo (recusa cedo: token interno, 401/403, 404, validação), o `fetch`
 * para de mandar o corpo e devolve a conexão ao pool keep-alive sem o resto (nem o terminador
 * `0\r\n\r\n` do chunked). O upstream ainda está dentro do corpo e lê o pedido SEGUINTE nessa
 * conexão (de qualquer pessoa) como pedaço do corpo anterior: 400, ou fica esperando o resto.
 * Com o corpo em bytes o `fetch` manda `Content-Length` e escreve o corpo inteiro mesmo com a
 * resposta adiantada, e o upstream (que descarta o corpo não lido) mantém o enquadramento.
 * Ver `docs/qa/borda-corpo-conexao-20261223.md`.
 *
 * Memória limitada pelo teto global: o `maxRequestBodySize` do Bun.serve recusa (413) o corpo
 * acima do `MAX_REQUEST_BODY_BYTES` antes de chegar aqui, chunked ou não; o teto da rota é
 * conferido por quem chama. A leitura é a nativa (`new Response(stream).arrayBuffer()`), sem
 * `pipeTo` (pipar o stream de entrada do Bun disparava erro de `node:stream`). NÃO use
 * `request.arrayBuffer()`: depois que alguém tocou em `request.body` (o `onParse` do Elysia
 * toca), no Bun 1.3.11 essa promessa nunca termina se o cliente cai no meio do corpo, e o pedido
 * fica pendente para sempre; pelo `Response` ela rejeita com `AbortError`.
 */
export type BufferedBody =
  | { readonly kind: 'ok'; readonly body: Uint8Array }
  | { readonly kind: 'failed' }

export async function bufferRequestBody(body: ReadableStream<Uint8Array>): Promise<BufferedBody> {
  try {
    return { kind: 'ok', body: new Uint8Array(await new Response(body).arrayBuffer()) }
  } catch {
    // Cliente que caiu no meio do envio (o Bun rejeita a leitura com AbortError) ou corpo
    // mal formado: nada vai ao upstream.
    return { kind: 'failed' }
  }
}
