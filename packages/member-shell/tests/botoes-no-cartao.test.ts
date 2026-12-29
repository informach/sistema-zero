import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { Glob } from 'bun'

const pacote = resolve(import.meta.dirname, '..')

/**
 * Regra dela (29/12/2026): o pé da aula é só da aula. Dica, Recomeçar, Desfazer, Conferir e Fazer de novo
 * são da atividade e moram no cartão dela, porque uma parte pode ter mais de uma atividade.
 */
test('nenhum componente leva os próprios botões para o pé da aula', async () => {
  const culpados: string[] = []
  for (const arquivo of new Glob('src/components/**/*.tsx').scanSync(pacote)) {
    const texto = await Bun.file(resolve(pacote, arquivo)).text()
    // Medir a altura do pé pode (o palco das cenas mede); levar alguma coisa para dentro dele, não.
    if (/createPortal\(/.test(texto) && /querySelector\([^)]*\.sz-lesson-nav/.test(texto))
      culpados.push(arquivo)
  }
  expect(culpados).toEqual([])
})

// O DOM vive só no processo filho, para o resto da suíte ficar com o fetch do Bun.
test('nas sete faixas, os botões ficam no cartão de cada atividade', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      resolve(import.meta.dirname, 'fixtures/botoes-no-cartao-dom.fixture.tsx'),
    ],
    { cwd: pacote, stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 60_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    if (code) throw new Error(`${out}\n${err}`)
    expect(err).toContain('9 pass')
  } finally {
    clearTimeout(timer)
  }
}, 70_000)
