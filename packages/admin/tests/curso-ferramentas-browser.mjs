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
        courseTools: { enabled: ['jogo'], release: { jogo: 'habilidade' } },
        sequentialLock: true,
        modules: [
          {
            lessons: [
              { id: 'mapa', title: 'A tela é mesmo a vilã?', isPublished: true },
              {
                id: 'habilidade',
                title: 'O que meu filho precisa desenvolver?',
                isPublished: true,
              },
            ],
          },
        ],
      })
    const first = url.pathname.includes('/mapa/')
    send({
      document: {
        blocks: [
          {
            content: {
              kind: 'interactive',
              required: true,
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
    const preview = page.getByRole('combobox', { name: 'Aulas concluídas' })
    await preview.selectOption('2')
    await page.getByText('Pra abrir quando quiser.', { exact: false }).waitFor()
    await shot('AdmAberta')
    await preview.selectOption('1')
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
    assert.equal(saved.courseTools.release.jogo, 'habilidade')
    const select = page.getByRole('combobox', { name: /Libera ao concluir/ })
    await select.selectOption('start')
    await page.getByText('Confira 4 informações', { exact: true }).waitFor()
    missing = false
    await page.goto(origin)
    await select.selectOption('mapa')
    await page.getByText('Uma informação chega depois', { exact: true }).waitFor()
    await shot('AdmDepois')
    await page.getByRole('switch', { name: 'Criar um jogo' }).uncheck()
    await page.getByRole('switch', { name: 'Criar um jogo' }).check()
    assert.equal(await select.inputValue(), 'mapa')
    await page.goto(origin + '/?leitura')
    await page.getByText('Quando abrir, já tem tudo o que precisa').waitFor()
    assert(await page.getByRole('switch', { name: 'Criar um jogo' }).isDisabled())
    await shot('AdmFerramentas')
    await page.goto(origin + '/?atividade')
    const group = page.getByRole('group', { name: 'O que esta atividade recolhe' })
    await group.waitFor()
    assert.equal(await group.getByRole('checkbox').count(), 5)
    assert.equal(await group.getByRole('checkbox', { checked: true }).count(), 1)
    await page.getByText(/nenhuma atividade recolhe .Idade do filho/).waitFor()
    await group.getByRole('checkbox', { name: /Idade do filho/ }).check()
    await page.getByText(/nenhuma atividade recolhe .Idade do filho/).waitFor({ state: 'hidden' })
    await shot('AdmRecolhe')
    await page.getByRole('radio', { name: /Atividade pronta da plataforma/ }).check()
    const list = page.getByRole('group', { name: 'Qual atividade?' })
    await list.waitFor()
    assert.equal(await list.getByRole('radio').count(), 12)
    await shot('AdmProntas')
    await list.getByRole('radio').nth(1).check()
    await group.getByText('A atividade já define o que recolhe.').waitFor()
    await shot('AdmMapa')
  },
})
