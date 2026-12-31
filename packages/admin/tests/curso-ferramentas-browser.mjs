import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runConsoleBrowser } from './fixtures/run-console-browser.mjs'

let saved,
  missing = true
await runConsoleBrowser({
  entry: 'tests/fixtures/curso-ferramentas.tsx',
  artifactName: 'ferramentas-do-curso',
  async handle({ url, method, body, send }) {
    if (method === 'PATCH') {
      saved = body
      return send({})
    }
    if (url.pathname.endsWith('/curso'))
      return send({
        id: 'curso',
        courseTools: { enabled: ['jogo'] },
        modules: [{ lessons: [{ id: 'mapa' }, { id: 'habilidade' }] }],
      })
    const first = url.pathname.includes('/mapa/')
    send({
      document: {
        blocks: [
          {
            content: {
              kind: 'interactive',
              activity: { type: 'html' },
              title: first ? 'Mapa de interesses do meu filho' : 'O que exercitar',
              collects: first ? ['assunto', 'nome', 'idade'] : missing ? [] : ['exercitar'],
            },
          },
        ],
      },
    })
  },
  async verify({ page, origin, artifacts }) {
    const shot = async (name) => {
      await page.screenshot({ fullPage: true, path: join(artifacts, name + '.png') })
    }
    await page.getByText('Falta uma informação', { exact: true }).waitFor()
    await shot('AdmFalta')
    const title = page.getByRole('textbox', { name: /Título na página do curso/ })
    await title.fill('Título ainda não salvo')
    const [structure] = await Promise.all([
      page.context().waitForEvent('page'),
      page.getByRole('link', { name: 'Ver as atividades do curso' }).click(),
    ])
    await structure.waitForURL('**/?aba=estrutura')
    await structure.close()
    assert.equal(await title.inputValue(), 'Título ainda não salvo')
    await Promise.all([
      page.waitForResponse((response) => response.request().method() === 'PATCH'),
      page.getByRole('button', { name: 'Salvar ferramentas' }).click(),
    ])
    assert.deepEqual(saved.courseTools.enabled, ['jogo'])
    missing = false
    await page.goto(origin + '/?leitura')
    await page.getByText('Tem tudo o que precisa a partir da aula 2').waitFor()
    assert(await page.getByRole('switch').isDisabled())
    await shot('AdmFerramentas')
    await page.goto(origin + '/?atividade')
    const group = page.getByRole('group', { name: 'O que esta atividade recolhe' })
    await group.waitFor()
    assert.equal(await group.getByRole('checkbox').count(), 5)
    assert.equal(await group.getByRole('checkbox', { checked: true }).count(), 1)
    await page.getByText(/nenhuma atividade recolhe .Idade do filho/).waitFor()
    await group.getByRole('checkbox', { name: /Idade do filho/ }).check()
    await page.getByText(/nenhuma atividade recolhe .Idade do filho/).waitFor({ state: 'hidden' })
    assert.equal(await page.getByText('Atividade pronta da plataforma', { exact: true }).count(), 0)
    await shot('AdmRecolhe')
  },
})
