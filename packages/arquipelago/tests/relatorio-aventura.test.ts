import { expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function gerar(lista: unknown[]) {
  const pasta = mkdtempSync(join(tmpdir(), 'arquipelago-aceite-'))
  try {
    const arquivo = join(pasta, 'amostra.json')
    writeFileSync(arquivo, JSON.stringify(lista))
    return Bun.spawnSync([process.execPath, 'playground/relatorio-aventura.mjs'], {
      env: {
        ...process.env,
        GITHUB_SHA: 'teste',
        GITHUB_STEP_SUMMARY: '',
        ENSAIOS: 'success',
        ACEITE: arquivo,
      },
    })
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
}
const item = {
  id: 'F01',
  resultado: 'aprovado',
  teste: 'parede',
  dispositivo: 'laboratório',
  versao: 'teste',
  evidencia: 'contato | 1\n<teste>',
}
test('66 decisões independentes, sem inferir aceite visual pelo grupo', () => {
  const r = gerar([
    item,
    { ...item, id: 'C32', resultado: 'inaplicável', justificativa: 'fora do perfil' },
  ])
  expect(r.exitCode).toBe(0)
  const texto = r.stdout.toString()
  expect(texto.match(/\| pendente \|/g)?.length).toBe(64)
  expect(texto).toContain('contato &#124; 1 &lt;teste&gt;')
  expect(texto).toContain('| R14 |')
})
test('recusa duplicatas, IDs inexistentes, versão trocada e decisões sem respaldo', () => {
  for (const lista of [
    [item, item],
    [{ ...item, id: 'C33' }],
    [{ ...item, versao: 'outra' }],
    [{ ...item, resultado: 'inaplicável' }],
    [{ ...item, evidencia: ' ' }],
    [{ ...item, resultado: 'ok' }],
  ])
    expect(gerar(lista).exitCode).not.toBe(0)
})
