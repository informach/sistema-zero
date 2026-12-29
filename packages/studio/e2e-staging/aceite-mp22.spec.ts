import { test } from '@playwright/test'
import {
  bff,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  foto,
  hosts,
  lerContas,
  novaPessoa,
  registrar,
} from './staging'

/**
 * Aceite da release Python Multiplayer na staging (MP-22). Primeira etapa: o que cada conta de teste
 * vê no Estúdio do Kids da staging (sem mudar nada).
 */
const WORKER = 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
const NOVA = '036f7caa6e34e135d8709436efe6472bd3d6a65c74c0307f3b4fc767a05045db'
const ANTIGA = '5b2c99712c42dc4d89c3e8d1d082250dd80437d6c21075f63bfa5f4e6d79ce38'

test('descoberta: o que cada conta de teste vê no Estúdio da staging', async ({ browser }) => {
  const contas = lerContas()
  for (const [nome, caminho] of [
    ['healthz', '/healthz'],
    ['release-nova', `/v1/runtime-deployments/${NOVA}`],
    ['release-antiga', `/v1/runtime-deployments/${ANTIGA}`],
  ] as const) {
    const r = await fetch(`${WORKER}${caminho}`)
    const corpo = await r.text()
    registrar('worker', { nome, status: r.status, corpo: corpo.slice(0, 600) })
  }

  const familia = await entrarNaBorda(contas, contas.familia, 'familia')
  const admin = await entrarNaBorda(contas, contas.admin, 'admin')
  const pessoas = [
    { quem: 'equipe', token: admin, perfil: contas.adminPerfil },
    { quem: 'anfitria', token: familia, perfil: contas.criancas[0] },
    { quem: 'convidada', token: familia, perfil: contas.criancas[1] },
  ] as const
  for (const p of pessoas) {
    if (!p.perfil) throw new Error(`sem perfil: ${p.quem}`)
    const codigo = await codigoDeAcesso(contas, p.token, p.perfil, p.quem)
    const pessoa = await novaPessoa(browser, p.quem)
    const inicio = performance.now()
    await entrarNoKids(contas, pessoa, codigo)
    await pessoa.page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => undefined)
    registrar('estudio-aberto', { quem: p.quem, ms: Math.round(performance.now() - inicio) })
    const gam = await bff(pessoa.page, '/api/members/gamification/me')
    const tools = gam.dados?.tools
    registrar('gamificacao', {
      quem: p.quem,
      status: gam.status,
      chaves: gam.dados ? Object.keys(gam.dados) : null,
      faixa: tools?.band ?? null,
      catalogo: tools?.catalog ?? null,
      capacidades: tools?.capabilities ?? null,
      controles: gam.dados?.parentControls ?? null,
    })
    await foto(pessoa.page, `${p.quem}-estudio`)
    registrar('controles-estudio', { quem: p.quem, controles: await controles(pessoa.page) })
    const novo = pessoa.page.getByRole('button', { name: /Novo projeto|Criar|Começar/ }).first()
    if (await novo.isVisible().catch(() => false)) {
      await novo.click()
      await pessoa.page.waitForTimeout(2_000)
      await foto(pessoa.page, `${p.quem}-novo-projeto`)
      const dialogo =
        (await pessoa.page.getByRole('dialog').count()) > 0 ? '[role="dialog"]' : 'body'
      registrar('controles-novo-projeto', {
        quem: p.quem,
        controles: await controles(pessoa.page, dialogo),
      })
      await pessoa.page.keyboard.press('Escape')
    } else registrar('sem-novo-projeto', { quem: p.quem })
    registrar('rede', { quem: p.quem, hosts: hosts(pessoa.rede), erros: pessoa.erros.slice(0, 20) })
    await pessoa.contexto.close()
  }
})
