import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/**
 * O build de produção do Família para os ensaios no navegador (MP-45: o adulto entra na sala de
 * jogo de outra pessoa pelo convite, `multiplayer/tests/e2e/online-stack.ts` com
 * `MP_ONLINE_STACK_FAMILIA=1`). A mesma montagem do Dockerfile, como o `serve-e2e.mjs` do Kids.
 */
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const standalonePackage = resolve(packageRoot, '.next', 'standalone', 'packages', 'familia')

if (!existsSync(resolve(standalonePackage, 'server.js'))) {
  throw new Error('Build standalone do Família não encontrado.')
}

// O build standalone pode copiar arquivos locais de ambiente. O ensaio usa apenas o ambiente
// isolado definido por quem o sobe, sem alterar os arquivos-fonte do projeto.
for (const envFile of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  rmSync(resolve(standalonePackage, envFile), { force: true })
}
delete process.env.JWT_HS256_SECRET

// O Next não copia estes diretórios para o standalone; o Dockerfile faz a mesma montagem.
mkdirSync(resolve(standalonePackage, '.next'), { recursive: true })
cpSync(resolve(packageRoot, '.next', 'static'), resolve(standalonePackage, '.next', 'static'), {
  recursive: true,
  force: true,
})
cpSync(resolve(packageRoot, 'public'), resolve(standalonePackage, 'public'), {
  recursive: true,
  force: true,
})

await import(pathToFileURL(resolve(standalonePackage, 'server.js')).href)
