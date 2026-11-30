import { spawn } from 'node:child_process'
import { isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PYTHON_VERSION } from '../../runtime/python/versions'
import { readPythonAnalysisResult } from './readResult'
import { PYTHON_ANALYSIS_LIMITS, type PythonNode } from './types'

export class ServerPythonSyntaxError extends Error {
  constructor(
    message: string,
    readonly location: { path: string; start: number; end: number },
  ) {
    super(message)
  }
}

export interface ServerPythonParser {
  parse(source: string, path: string, signal?: AbortSignal): Promise<PythonNode>
}
const trustedParser = `import sys,json,pathlib
assert '.'.join(map(str,sys.version_info[:3])) == sys.argv[3], 'Python toolchain mismatch'
namespace={}
exec(compile(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'),sys.argv[1],'exec'),namespace)
service=namespace['PythonLanguageService'](pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
print(service.request(sys.stdin.read()))`

/** Server configuration chooses the executable. No executable, arguments or AST come from a project. */
export function createServerPythonParser(config: { executable: string }): ServerPythonParser {
  if (!isAbsolute(config.executable))
    throw new Error('Informe o caminho absoluto do Python aprovado.')
  const executable = config.executable
  const analyzer = fileURLToPath(new URL('./analyzer.py', import.meta.url))
  const limits = fileURLToPath(new URL('./limits.json', import.meta.url))
  return Object.freeze({
    async parse(source: string, path: string, signal?: AbortSignal) {
      signal?.throwIfAborted()
      if (Buffer.byteLength(source) > PYTHON_ANALYSIS_LIMITS.sourceBytes)
        throw new Error('A fonte Python excede o limite de análise.')
      const payload = JSON.stringify({ operation: 'parse', source, path, compilable: true })
      const result = await new Promise<string>((resolve, reject) => {
        const child = spawn(
          executable,
          ['-I', '-B', '-X', 'utf8', '-c', trustedParser, analyzer, limits, PYTHON_VERSION],
          { windowsHide: true, stdio: 'pipe', signal },
        )
        const chunks: Buffer[] = []
        let bytes = 0,
          settled = false
        const finish = (error?: Error, value?: string) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          if (error) {
            child.kill()
            reject(error)
          } else resolve(value!)
        }
        const timer = setTimeout(
          () => finish(new Error('A análise Python excedeu o tempo permitido.')),
          5000,
        )
        child.once('error', () => finish(new Error('O analisador Python não está disponível.')))
        child.stdin.on('error', () =>
          finish(new Error('O analisador Python interrompeu a entrada.')),
        )
        child.stderr.on('data', (chunk: Buffer) => {
          bytes += chunk.length
          if (bytes > PYTHON_ANALYSIS_LIMITS.responseBytes)
            finish(new Error('Análise Python excessiva.'))
        })
        child.stdout.on('data', (chunk: Buffer) => {
          bytes += chunk.length
          if (bytes > PYTHON_ANALYSIS_LIMITS.responseBytes)
            finish(new Error('Análise Python excessiva.'))
          else chunks.push(chunk)
        })
        child.once('close', (code) =>
          code === 0
            ? finish(undefined, Buffer.concat(chunks).toString('utf8'))
            : finish(new Error('A análise Python não concluiu na versão aprovada.')),
        )
        child.stdin.end(payload)
      })
      const parsed = readPythonAnalysisResult(result, source.length)
      if (parsed.ok && 'tree' in parsed && parsed.diagnostics[0])
        throw new ServerPythonSyntaxError(
          'Confira a sintaxe Python no trecho indicado. O original foi preservado.',
          { path, ...parsed.diagnostics[0].range },
        )
      if (!parsed.ok || !('tree' in parsed) || !parsed.tree || parsed.compilable !== true)
        throw new Error('A fonte Python tem um erro de sintaxe. O original foi preservado.')
      return parsed.tree
    },
  })
}
