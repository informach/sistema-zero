import { expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'

const root = resolve(import.meta.dir, '../..')
const cache = resolve(root, '.cache')
const script = resolve(import.meta.dir, 'qualify-purchase-sandbox.ts')

async function run(args: string[]) {
  const child = Bun.spawn([process.execPath, '--no-env-file', script, ...args], {
    cwd: root,
    env: { NODE_ENV: 'test' },
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, exit] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  return { stdout, stderr, exit }
}

async function fixture() {
  const directory = await mkdtemp(resolve(cache, 'mp12-sandbox-guard-'))
  if (dirname(directory) !== cache || !basename(directory).startsWith('mp12-sandbox-guard-'))
    throw new Error('Diretório temporário fora do escopo do teste.')
  const credentials = resolve(directory, 'credentials.env')
  const publicConfig = resolve(directory, 'public.env')
  const output = resolve(directory, 'receipt.json')
  await writeFile(
    credentials,
    'EFI_SANDBOX=false\nEFI_CLIENT_ID=qa-client\nEFI_CLIENT_SECRET=never-print-qa-secret\n',
  )
  await writeFile(publicConfig, 'PUBLIC_EFI_ACCOUNT_IDENTIFIER=00000000000000000000000000000000\n')
  return {
    credentials,
    output,
    args: [`--credentials=${credentials}`, `--public-config=${publicConfig}`, `--out=${output}`],
    dispose: () => rm(directory, { recursive: true, force: true }),
  }
}

test('o roteiro recusa configuração de produção antes de criar recursos ou expor credenciais', async () => {
  const f = await fixture()
  try {
    const result = await run(f.args)
    expect(result.exit).not.toBe(0)
    expect(result.stderr).toContain('Sandbox explícito obrigatório')
    expect(result.stdout).not.toContain('sandbox-stage:')
    expect(result.stdout + result.stderr).not.toContain('never-print-qa-secret')
    expect(await Bun.file(f.output).exists()).toBe(false)
  } finally {
    await f.dispose()
  }
}, 15_000)

test('um recibo existente é preservado e recusa uma nova emissão', async () => {
  const f = await fixture()
  try {
    const original = '{"existing":"keep"}\n'
    await writeFile(f.output, original)
    const result = await run(f.args)
    expect(result.exit).not.toBe(0)
    expect(result.stderr).toContain('O recibo precisa ser um arquivo novo')
    expect(result.stdout).not.toContain('sandbox-stage:')
    expect(await readFile(f.output, 'utf8')).toBe(original)
  } finally {
    await f.dispose()
  }
}, 15_000)
