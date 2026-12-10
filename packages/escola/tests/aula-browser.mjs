import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// A4: a aula no Escola. A moldura real troca o menu pela barra da aula e liga o tema das aulas do
// Kids e do Família (a folha gerada); o player é o das peças do member-shell. O BFF falso responde
// a leitura da aula (a retomada) e a conclusão, e a celebração leva à próxima aula da Formação.
const AULA_2 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'
const AULA_3 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003'
const lesson = {
  id: AULA_2,
  slug: 'perguntar',
  courseSlug: 'mediador-de-criacao',
  moduleId: 'modulo-1',
  title: 'Perguntar em vez de resolver',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: 12,
  attachments: [],
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: {
        kind: 'rich_text',
        markdown:
          'Quando o aluno trava, pergunte o que ele esperava que o jogo fizesse antes de mostrar o caminho.',
      },
    },
  ],
  sections: [
    {
      id: 'parte-1',
      title: 'Ler e pensar',
      externalTool: null,
      blockIds: ['texto'],
      workspaceBlockId: null,
    },
  ],
}
const sent = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/aula-browser.tsx',
    artifacts: 'a4-aula',
    splitting: true,
    async api(request, url, send) {
      if (url.pathname === `/api/members/courses/mediador-de-criacao/lessons/${AULA_2}`)
        return send(lesson)
      if (request.method !== 'GET') sent.push(`${request.method} ${url.pathname}`)
      if (url.pathname === `/api/members/lessons/${AULA_2}/complete`)
        return send({ completedLessons: 2, totalLessons: 3, percent: 67, lastCompletedAt: null })
      if (url.pathname.startsWith(`/api/members/lessons/${AULA_2}/`)) return send({})
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByText('Quando o aluno trava, pergunte', { exact: false }).waitFor()
    // A moldura da aula: a barra com a volta para a área, sem o menu do Escola.
    assert.equal(
      await page.getByRole('link', { name: 'Voltar para a Formação' }).getAttribute('href'),
      '/formacao',
    )
    assert.equal(await page.getByRole('navigation', { name: 'Menu do Escola' }).count(), 0)
    assert.equal(await page.locator('.sz-lesson-ui[data-lesson="true"]').count(), 1)
    // As regras do Escola valem na barra (ilha `sz-community-chrome`); a aula tem o fundo dela.
    const styles = await page.evaluate(() => {
      const bar = document.querySelector('.escola-lessonbar')
      const main = document.querySelector('main.kids-aula')
      const outline = document.getElementById('kids-lesson-outline')
      return {
        outline: outline ? outline.getBoundingClientRect().width : 0,
        bar: bar ? getComputedStyle(bar).display : null,
        barBackground: bar ? getComputedStyle(bar).backgroundColor : null,
        aula: main ? getComputedStyle(main).backgroundColor : null,
      }
    })
    assert.equal(styles.bar, 'flex')
    assert.notEqual(styles.barBackground, 'rgba(0, 0, 0, 0)')
    assert.notEqual(styles.aula, 'rgba(0, 0, 0, 0)')
    // A gaveta da lista de aulas tem a largura do tema (`--lesson-outline-width` na moldura).
    assert.ok(styles.outline > 200, `largura da lista de aulas: ${styles.outline}`)
    // Sem Recados no Escola: o player não oferece o "Preciso de ajuda".
    assert.equal(await page.getByRole('button', { name: 'Preciso de ajuda' }).count(), 0)
    await capture('aula')
    await page.getByRole('button', { name: 'Concluir aula' }).click()
    await page
      .locator(`a[href="/formacao/cursos/mediador-de-criacao/aulas/${AULA_3}"]`)
      .first()
      .waitFor()
    assert.ok(sent.includes(`POST /api/members/lessons/${AULA_2}/complete`))
    for (const call of sent) assert.ok(call.includes(`/api/members/lessons/${AULA_2}/`), call)
    await capture('aula-concluida')
  },
)
