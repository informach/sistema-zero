import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ref = 'refs/heads/staging'

// O checkout é uma fotografia. Consultar a branch remota novamente antes de cada
// disparo, inclusive após esperar outro serviço. Nunca promover um SHA sem seu CI.
export function requireStagingHead(sha, run = execFileSync) {
  if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha))
    throw new Error('SHA de staging inválido')
  let remote
  try {
    remote = run('git', ['ls-remote', '--exit-code', '--refs', 'origin', ref], {
      encoding: 'utf8',
      timeout: 15000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch {
    throw new Error('Consulta da branch staging falhou. Deploy interrompido.')
  }
  if (remote.trimEnd() !== `${sha}\t${ref}`)
    throw new Error('Revisão de staging superada ou não confirmada. Aguarde o CI da ponta atual.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  requireStagingHead(process.argv[2])
