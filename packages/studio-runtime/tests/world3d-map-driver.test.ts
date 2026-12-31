/**
 * O driver da foto do mundo (`runtime/world3d-map.mjs`) num Chromium de verdade, com documentos
 * sintéticos que seguem o protocolo do script confiável da foto. Roda onde há Chromium
 * (`SZ_CHECK_CHROMIUM`), como as outras provas de navegador do executor.
 */
import { afterEach, expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const NONCE = '0123456789abcdef0123456789abcdef'
const TYPE = 'sz-multiplayer-lab-world-photo'
const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

/** O lado confiável do quadro: abre o canal com a página de cima e responde pela porta. */
const trusted = (answer: string, token = NONCE) => `
  (function () {
    var channel = new MessageChannel();
    window.parent.postMessage({ type: ${JSON.stringify(TYPE)}, token: ${JSON.stringify(token)} }, '*', [channel.port2]);
    var send = channel.port1.postMessage.bind(channel.port1);
    ${answer}
  })();`

/**
 * `compiled`: o que o Vite gerou (`dist/`), no modo do Pro (MP-44); senão, o documento da foto.
 */
async function capture(
  document: string,
  worldReadyMs = 8_000,
  compiled?: Readonly<Record<string, string>>,
) {
  const root = await mkdtemp(join(tmpdir(), 'sz-world3d-map-'))
  roots.push(root)
  const runtime = fileURLToPath(new URL('../runtime/', import.meta.url))
  const studio = fileURLToPath(new URL('../../studio/', import.meta.url))
  const driver = Bun.resolveSync(
    'playwright-core',
    dirname(Bun.resolveSync('@playwright/test', studio)),
  )
  for (const file of ['world3d-map.mjs', 'check-javascript-modules.mjs']) {
    let source = await readFile(join(runtime, file), 'utf8')
    if (file === 'world3d-map.mjs')
      source = source.replace(
        "from 'playwright-core'",
        `from ${JSON.stringify(pathToFileURL(driver).href)}`,
      )
    await writeFile(join(root, file), source)
  }
  if (compiled)
    for (const [path, content] of Object.entries(compiled)) {
      await mkdir(dirname(join(root, 'dist', path)), { recursive: true })
      await writeFile(join(root, 'dist', path), content)
    }
  else await writeFile(join(root, 'world.html'), document)
  await writeFile(
    join(root, 'world3d-options.json'),
    JSON.stringify({
      ...(compiled ? { mode: 'pro' } : {}),
      nonce: NONCE,
      worldReadyMs,
      deadlineMs: worldReadyMs + 30_000,
    }),
  )
  const child = Bun.spawn(['node', join(root, 'world3d-map.mjs')], {
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  })
  const code = await child.exited
  if (code !== 0) throw new Error(await new Response(child.stderr).text())
  return JSON.parse(await readFile(join(root, 'world3d-result.json'), 'utf8'))
}

const browserTest = process.env.SZ_CHECK_CHROMIUM ? test : test.skip

browserTest(
  'a porta do script confiável entrega o mapa à página de cima',
  async () => {
    const result = await capture(
      `<!doctype html><script>${trusted('send({ ok: true, map: { version: 1, colliders: [{ x: 1 }] } });')}</script>`,
    )
    expect(result).toEqual({ ok: true, map: { version: 1, colliders: [{ x: 1 }] } })
  },
  60_000,
)

browserTest(
  'mensagem com outro nonce não vale; o código da criança não alcança a página de cima',
  async () => {
    const result = await capture(
      `<!doctype html><script>
    ${trusted("send({ ok: true, map: { version: 1, vindo: 'do outro' } });", 'f'.repeat(32))}
  </script><script>
    var escrita = 'bloqueada';
    try { window.parent.__szWorldPhoto = { ok: true, map: { version: 1, forjado: true } }; escrita = 'passou'; } catch (error) {}
  </script>`,
      3_000,
    )
    // Sem a mensagem com o nonce certo, o mundo nunca fica pronto; a escrita da criança não conta.
    expect(result).toEqual({ ok: false, code: 'pending' })
  },
  60_000,
)

browserTest(
  'a criança não tem rede: o pedido para fora é bloqueado',
  async () => {
    const result = await capture(`<!doctype html><script>
    ${trusted(`fetch('https://exemplo.com.br/').then(
      function () { send({ ok: true, map: { version: 1, rede: 'aberta' } }); },
      function () { send({ ok: true, map: { version: 1, rede: 'bloqueada' } }); });`)}
  </script>`)
    expect(result).toEqual({ ok: true, map: { version: 1, rede: 'bloqueada' } })
  },
  60_000,
)

browserTest(
  'sem WebGL e motor sem foto viram recusas, nunca mapa',
  async () => {
    expect(
      await capture(
        `<!doctype html><script>${trusted("send({ ok: false, code: 'webgl' });")}</script>`,
      ),
    ).toEqual({ ok: false, code: 'webgl' })
    expect(
      await capture(
        `<!doctype html><script>${trusted("send({ ok: true, map: 'texto' });")}</script>`,
      ),
    ).toEqual({ ok: false, code: 'engine' })
  },
  60_000,
)

browserTest(
  'MP-44: o jogo compilado pelo Vite abre pelo endereço, com os módulos dele, e a porta entrega o mapa',
  async () => {
    const result = await capture('', 8_000, {
      'index.html':
        '<!doctype html><html><head><script type="module" crossorigin src="/assets/index-abc.js"></script></head><body></body></html>',
      'assets/index-abc.js': `import { pronto } from './mundo-abc.js';\n${trusted('send({ ok: true, map: { version: 1, pronto: pronto } });')}`,
      'assets/mundo-abc.js': "export const pronto = 'sim';\n",
    })
    expect(result).toEqual({ ok: true, map: { version: 1, pronto: 'sim' } })
  },
  60_000,
)

browserTest(
  'MP-44: o jogo compilado não alcança a página de cima nem a rede',
  async () => {
    const result = await capture('', 3_000, {
      'index.html': `<!doctype html><script>
        var escrita = 'bloqueada';
        try { window.parent.__szWorldPhoto = { ok: true, map: { version: 1, forjado: true } }; escrita = 'passou'; } catch (error) {}
        fetch('https://exemplo.com.br/').catch(function () {});
      </script>`,
    })
    expect(result).toEqual({ ok: false, code: 'pending' })
  },
  60_000,
)
