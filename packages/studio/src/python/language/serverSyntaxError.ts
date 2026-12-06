/** Erro de sintaxe do parser Python do servidor. Fica à parte de `server.ts`, que abre um
 * processo CPython, para o compilador de regras poder reconhecê-lo também no navegador. */
export class ServerPythonSyntaxError extends Error {
  constructor(
    message: string,
    readonly location: { path: string; start: number; end: number },
  ) {
    super(message)
  }
}
