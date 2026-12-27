import { expect, test } from '@playwright/test'

/**
 * As telas livres do Corre Dino e as três experiências novas (02/11/2026) abrem num navegador de
 * verdade: a tela livre ou a experiência do Kids aparece sem erro na página.
 * O comportamento de cada tela é dos testes do member-shell; aqui é a montagem real.
 */
const CASOS: [curso: string, bloco: string][] = [
  ...[
    'experiencia-uma-vez-e-sempre',
    'experiencia-tela',
    'experiencia-coordenadas',
    'descoberta',
    'experiencia-laco',
    'experiencia-camadas',
    'experiencia-descricao',
    'experiencia-gravidade',
    'experiencia-impulso',
    'experiencia-tres-areas',
    'experiencia-dedo-e-pulo',
    'experiencia-ritmo',
    'experiencia-velocidade',
    'experiencia-visivel-guardado',
    'experiencia-condicao',
    'experiencia-convite',
    'experiencia-contato',
    'experiencia-restart',
    'experiencia-hitbox',
    'experiencia-variavel',
    'experiencia-score',
    'experiencia-random',
    'experiencia-number-line',
    'experiencia-aceleracao',
  ].map((bloco): [string, string] => ['dino', bloco]),
  ['nave', 'experiencia-tamanho-do-passinho'],
  ['nave', 'experiencia-meta-do-jogo'],
  // A porta com o não da Ilha (aula 3) saiu daqui em 08/11/2026: ela veste a moldura nova, na
  // ilha 3D, e o `faisca-livres.spec.ts` a confere (também no celular).
]

for (const largura of [1366, 320]) {
  for (const [curso, bloco] of CASOS) {
    test(`tela livre em ${largura}px: ${curso} · ${bloco}`, async ({ page }) => {
      const erros: string[] = []
      page.on('pageerror', (erro) => erros.push(erro.message))
      await page.setViewportSize({ width: largura, height: 844 })
      await page.goto(`/?course=${curso}&block=${bloco}&width=900`)
      if (curso === 'dino' && bloco === 'experiencia-gravidade') {
        const mesa = page.locator('.kz-experimento')
        const dino = mesa.getByRole('img', { name: /^O Dino a / })
        await expect(dino).toBeVisible()
        const acao = (name: string) => mesa.getByRole('button', { name, exact: true })
        await acao('Desligada').click()
        await expect(acao('Desligada')).toHaveAttribute('aria-pressed', 'true')
        await expect(dino).toHaveAccessibleName(/Gravidade desligada/)
        await acao('Pular').click()
        await expect(dino).toHaveAccessibleName(/^O Dino a [1-9]/)
        await acao('Recomeçar').click()
        await expect(dino).toHaveAccessibleName(/^O Dino a 0 de altura/)
        await acao('Ligada').click()
        await expect(acao('Ligada')).toHaveAttribute('aria-pressed', 'true')
        await expect(acao('Pular')).toBeEnabled()
        await expect(acao('Conferir')).toBeVisible()
      } else {
        await expect(page.locator('.sz-scene-prancha')).toBeVisible()
        await expect(page.getByRole('button', { name: 'Recomeçar experiência' })).toBeVisible()
      }
      const medida = await page.evaluate(() => ({
        conteudo: document.documentElement.scrollWidth,
        janela: innerWidth,
      }))
      expect(medida.conteudo, JSON.stringify(medida)).toBeLessThanOrEqual(medida.janela)
      expect(erros).toEqual([])
    })
  }
}
