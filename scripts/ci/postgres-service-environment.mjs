import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** Os contratos conservam banco, credenciais, flags e protocolo; só a porta do serviço muda. */
export function bindPostgresServiceEnvironment(input, allocatedPort, declaredPort) {
  const validPort = (value) =>
    /^\d{1,5}$/.test(String(value)) && Number(value) >= 1 && Number(value) <= 65535
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    !validPort(allocatedPort) ||
    !validPort(declaredPort)
  )
    throw new Error('Porta ou ambiente SQL inválido.')
  const result = {}
  let databases = 0
  for (const [key, value] of Object.entries(input)) {
    if (
      !/^[A-Z][A-Z0-9_]*$/.test(key) ||
      !(key === 'DATABASE_URL' || key.endsWith('_DATABASE_URL') || key.endsWith('_REQUIRED')) ||
      typeof value !== 'string' ||
      /[\r\n\0]/.test(value)
    )
      throw new Error('Variável fora do contrato SQL.')
    if (key.endsWith('DATABASE_URL')) {
      let url
      try {
        url = new URL(value)
      } catch {
        throw new Error('Endereço de banco inválido.')
      }
      if (
        !['postgres:', 'postgresql:'].includes(url.protocol) ||
        !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
        url.port !== String(declaredPort)
      )
        throw new Error('O contrato exige o PostgreSQL local descartável declarado.')
      url.port = String(allocatedPort)
      result[key] = url.toString()
      databases++
    } else {
      result[key] = value
    }
  }
  if (databases === 0) throw new Error('Nenhum banco SQL declarado.')
  if (result.AI_TEST_DATABASE_URL) result.AI_TEST_BOOTSTRAP_PORT = String(allocatedPort)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const envFile = process.env.GITHUB_ENV
  if (!envFile) throw new Error('Arquivo de ambiente do runner ausente.')
  let contracts
  try {
    contracts = JSON.parse(process.env.SQL_DATABASE_ENV ?? 'null')
  } catch {
    throw new Error('Contratos de ambiente SQL inválidos.')
  }
  const bound = bindPostgresServiceEnvironment(
    contracts,
    process.env.SQL_PORT,
    process.env.SQL_DECLARED_PORT,
  )
  appendFileSync(
    envFile,
    `${Object.entries(bound)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n')}\n`,
  )
}
