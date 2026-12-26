import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { CODIGO_DA_MOLDURA } from '../../src/kids/moldura/gerada/codigo'
import { REGRAS_DA_MOLDURA } from '../../src/kids/moldura/gerada/regras'

describe('moldura gerada', () => {
  test('está em dia com as peças (`bun run moldura:gen`)', async () => {
    // Em outro processo: dentro da suíte, o empacotador dá outros nomes às mesmas coisas.
    const { stdout, exitCode } = Bun.spawnSync([
      process.execPath,
      join(import.meta.dir, '../../scripts/gen-moldura.ts'),
      '--conferir',
    ])
    expect({ aviso: stdout.toString(), exitCode }).toEqual({ aviso: '', exitCode: 0 })
  })

  test('cabe num iframe: sem fechar a etiqueta do script e leve', () => {
    expect(CODIGO_DA_MOLDURA).not.toContain('</script')
    expect(REGRAS_DA_MOLDURA).not.toContain('</style')
    expect(CODIGO_DA_MOLDURA.length).toBeLessThan(80_000)
    expect(REGRAS_DA_MOLDURA.length).toBeLessThan(60_000)
  })

  test('leva a régua das sete faixas e o que os botões precisam', () => {
    for (const trecho of [
      '[data-band="realizador"]',
      '[data-sz-large-controls="true"]',
      '.kz-botao--terminar',
      '.kz-pe-do-jogo',
      '@container kz-jogo',
    ])
      expect(REGRAS_DA_MOLDURA).toContain(trecho)
    // O que a tela do jogo não usa fica de fora.
    expect(REGRAS_DA_MOLDURA).not.toContain('.kz-diploma')
  })
})
