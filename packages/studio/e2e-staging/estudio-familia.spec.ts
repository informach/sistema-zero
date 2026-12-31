import { randomUUID } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import {
  bff,
  borda,
  codigoDeAcesso,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  mascarar,
  novaPessoa,
  registrar,
} from './staging'

const site = 'https://community-staging-66f2.up.railway.app'
const contas = lerContas()
if (
  !contas.admin.email.endsWith('@teste.invalid') ||
  contas.kids !== 'https://community-kids-staging.up.railway.app' ||
  contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
)
  throw Error('Ambiente inesperado')
async function ver(p: Page, quem: string) {
  const [cfg, opt] = await Promise.all([
    bff(p, '/api/arquipelago/ferramentas/estudio'),
    bff(p, '/api/studio/free-options'),
  ])
  const s = cfg.dados?.studioConfig
  const t = s?.tier
  const o = opt.dados
  const dados = {
    quem,
    pagina: new URL(p.url()).pathname === '/estudio',
    config: cfg.status,
    situacao: cfg.dados?.situacao,
    faixa: cfg.dados?.creatorBand,
    catalogo: t?.presentationPolicy?.catalog,
    blocos: t?.allowBlocks?.length,
    extensoes: t?.allowedExtensions?.length,
    lab: t?.allowedExtensions?.includes('multiplayer'),
    ponte: t?.allowedModes?.includes('bridge'),
    pro: t?.pro,
    exemplos: s?.showExamples,
    opcoes: opt.status,
    previa: o?.teamPreview === true,
    js: o?.canCreateJavaScript,
    python: o?.canCreatePython,
    proServidor: o?.canCreatePro,
    extensoesPython: o?.pythonGrantedExtensionIds?.length,
    ambientes: o?.catalog?.releases?.length,
  }
  registrar('estudio', dados)
  expect([200, 403]).toContain(opt.status)
  expect(cfg.status).toBe(200)
  expect(dados.previa).toBe(false)
  return dados
}
for (const quem of ['admin', 'familia'] as const)
  test('Família ' + quem, async ({ browser }) => {
    const pessoa = await novaPessoa(browser, quem)
    const p = pessoa.page
    let etapa = 'login'
    try {
      await p.goto(site + '/login')
      if (new URL(p.url()).origin !== site) throw Error('ambiente')
      const conta = contas[quem]
      const status = await p.evaluate(
        async (corpo) =>
          (
            await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify(corpo),
              cache: 'no-store',
              redirect: 'error',
            })
          ).status,
        { email: conta.email, password: conta.password },
      )
      registrar('login', { quem, status })
      expect(status).toBe(200)
      etapa = 'galeria'
      await p.goto(site + '/estudio')
      const d = await ver(p, quem)
      if (quem === 'familia') {
        expect(d.catalogo).not.toBe('all')
        expect(d.exemplos).not.toBe(true)
        if (d.situacao === 'disponivel') expect(d.blocos).toBeGreaterThanOrEqual(0)
        return
      }
      expect(d).toMatchObject({
        pagina: true,
        situacao: 'disponivel',
        catalogo: 'all',
        ponte: true,
        pro: true,
        lab: false,
        exemplos: true,
        opcoes: 200,
        js: true,
        python: true,
        proServidor: true,
      })
      expect(d.blocos).toBeUndefined()
      expect(d.extensoes).toBeGreaterThan(2)
      etapa = 'novo projeto'
      const novo = p.getByRole('button', { name: 'Novo projeto' }).first()
      await novo.click({ timeout: 40000 })
      const janela = p.getByRole('dialog').last()
      etapa = 'linguagens'
      const py = janela.getByRole('radio', { name: /^Python/ })
      await expect(py).toBeEnabled({ timeout: 60000 })
      await py.click()
      const codigo = janela.getByRole('radio', { name: 'Com código', exact: true })
      const blocos = janela.getByRole('radio', { name: 'Com blocos', exact: true })
      registrar('dialogo', {
        python: true,
        blocos: await blocos.isEnabled({ timeout: 7000 }),
        codigo: await codigo.isEnabled({ timeout: 7000 }),
      })
      await expect(codigo).toBeEnabled()
      await expect(blocos).toBeEnabled()
      await codigo.click()
      etapa = 'recarregar'
      await p.reload()
      await novo.waitFor({ timeout: 40000 })
      expect((await ver(p, 'admin-recarregado')).catalogo).toBe('all')
    } catch {
      registrar('falhou', { quem, etapa })
      throw Error('Ver registro seguro')
    } finally {
      await pessoa.contexto.close()
    }
  })
for (const [faixa, idade] of [
  ['faisca', 5],
  ['explorador', 7],
  ['construtor', 9],
  ['inventor', 11],
  ['arquiteto', 13],
  ['visionario', 15],
  ['realizador', 19],
] as const)
  test('Kids ' + faixa, async ({ browser }) => {
    const pessoa = await novaPessoa(browser, faixa)
    const p = pessoa.page
    const token = await entrarNaBorda(contas, contas.admin, 'administrador')
    const papel = JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()).role
    registrar('papel', {
      papel: ['superadmin', 'admin', 'staff'].includes(papel) ? papel : 'outro',
    })
    let perfil = '',
      etapa = 'perfil'
    try {
      const nome = 'Estudio QA ' + faixa + ' ' + String(process.env.GITHUB_RUN_ID).slice(-4)
      const r = await borda(
        contas,
        'POST',
        '/auth/profiles',
        {
          requestId: randomUUID(),
          name: nome,
          publicNickname: 'Arte ' + faixa,
          birthDate: new Date().getUTCFullYear() - idade + '-01-01',
        },
        token,
      )
      registrar('perfil', {
        faixa,
        status: r.status,
        estado: r.dados?.profile?.admissionState,
        codigo: r.dados?.error?.code,
      })
      if (r.status !== 201 || !r.dados?.profile?.id) throw Error('perfil')
      perfil = r.dados.profile.id
      mascarar(perfil)
      etapa = 'codigo'
      const codigo = await codigoDeAcesso(contas, token, { name: nome, profileId: perfil }, faixa)
      etapa = 'login'
      await entrarNoKids(contas, pessoa, codigo, '/estudio')
      etapa = 'configuração'
      const d = await ver(p, faixa)
      expect(d.faixa).toBe(faixa)
      expect(d.catalogo).not.toBe('all')
      expect(d.exemplos).not.toBe(true)
      expect(d.python).not.toBe(true)
      if (d.situacao === 'disponivel') {
        expect(d.catalogo).toBe('earned')
        expect(d.blocos).toBeGreaterThan(0)
      } else expect(d.situacao).toBe('bloqueada')
      if (faixa === 'faisca') expect(d.pro).not.toBe(true)
      etapa = 'recarregar'
      await p.reload()
      const depois = await ver(p, faixa + '-recarregado')
      expect(depois.catalogo).toBe(d.catalogo)
      expect(depois.blocos).toBe(d.blocos)
    } catch {
      registrar('falhou', { faixa, etapa })
      throw Error('Ver registro seguro')
    } finally {
      await pessoa.contexto.close().catch(() => {})
      if (perfil) {
        const res = await fetch(contas.gateway + '/auth/profiles/' + perfil, {
          method: 'DELETE',
          headers: { authorization: 'Bearer ' + token },
        })
        registrar('arquivado', { faixa, status: res.status })
        expect(res.ok).toBeTruthy()
      }
    }
  })
