import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, type BrowserContext, expect, type Page } from '@playwright/test'

/**
 * Peças do aceite na staging: as contas do segredo (arquivo em `ACEITE_CONTAS`), a borda, a entrada
 * da criança pelo código de acesso (o fluxo real da tela) e o registro em JSON por linha. Nada de
 * cookie, token, código de acesso, convite, e-mail ou id vai ao registro nem à saída.
 */

export interface Conta {
  readonly email: string
  readonly password: string
  readonly userId: string
}
export interface Perfil {
  readonly name: string
  readonly profileId: string
}
export interface Contas {
  readonly kids: string
  readonly gateway: string
  readonly familia: Conta
  readonly staff?: Conta & { readonly perfil: Perfil }
  readonly admin: Conta
  readonly criancas: readonly Perfil[]
  readonly adminPerfil: Perfil
}

export function lerContas(): Contas {
  const arquivo = process.env.ACEITE_CONTAS
  if (!arquivo) throw new Error('ACEITE_CONTAS não aponta para o arquivo das contas de teste.')
  const contas = JSON.parse(readFileSync(arquivo, 'utf8')) as Contas
  return {
    ...contas,
    kids: new URL(contas.kids).origin,
    gateway: new URL(contas.gateway).origin,
  }
}

export const RAIZ = fileURLToPath(new URL('../.cache/aceite-staging/registro', import.meta.url))
mkdirSync(RAIZ, { recursive: true })
const ARQUIVO = join(RAIZ, 'registro.jsonl')

/** Uma linha do registro (UTC), também na saída do job. */
export function registrar(evento: string, dados: Record<string, unknown> = {}) {
  const linha = JSON.stringify({ t: new Date().toISOString(), evento, ...dados })
  appendFileSync(ARQUIVO, `${linha}\n`)
  console.log(`[aceite] ${linha}`)
}

/** Mascara no log do GitHub um valor que nasceu na execução (código de acesso, convite). */
export function mascarar(valor: string) {
  if (valor) console.log(`::add-mask::${valor}`)
}

export async function foto(page: Page, nome: string) {
  await page
    .screenshot({ path: join(RAIZ, `${nome}.png`), fullPage: false })
    .catch((erro: unknown) => registrar('foto-falhou', { nome, erro: String(erro).slice(0, 200) }))
}

/** A borda da staging, como os scripts de conta de teste já usam (`/auth/login`). */
export async function borda(
  contas: Contas,
  metodo: 'GET' | 'POST' | 'PUT',
  caminho: string,
  corpo?: unknown,
  token?: string,
) {
  const resposta = await fetch(`${contas.gateway}${caminho}`, {
    method: metodo,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })
  const texto = await resposta.text()
  let dados: unknown = texto
  try {
    dados = JSON.parse(texto)
  } catch {}
  return { status: resposta.status, dados: dados as Record<string, any> | null }
}

export const codigoDoErro = (dados: Record<string, any> | null, status: number) =>
  typeof dados?.error?.code === 'string' ? dados.error.code : `HTTP_${status}`

/** A sessão regular da conta (responsável ou equipe): só o token, que nunca sai daqui. */
export async function entrarNaBorda(contas: Contas, conta: Conta, quem: string) {
  const r = await borda(contas, 'POST', '/auth/login', {
    email: conta.email,
    password: conta.password,
  })
  const token = r.dados?.tokens?.accessToken
  if (r.status !== 200 || typeof token !== 'string')
    throw new Error(`login ${quem}: ${codigoDoErro(r.dados, r.status)}`)
  mascarar(token)
  // O diretório inclui a administração. O Estúdio só concede staff-preview ao papel staff.
  const user = r.dados?.user
  if (
    quem === 'staff' &&
    (user?.role !== 'staff' ||
      user.status !== 'active' ||
      user.id !== conta.userId ||
      typeof user.email !== 'string' ||
      user.email.toLowerCase() !== conta.email.toLowerCase())
  )
    throw new Error('O Auth não confirmou a conta de staff ativa configurada para o aceite.')
  registrar('login-na-borda', { quem, status: r.status })
  return token
}

/**
 * O código de acesso do aparelho, criado pelo responsável (a conta dona do perfil), como no
 * Família: "Somente hoje", por código. Vale 10 minutos para ser usado.
 */
export async function codigoDeAcesso(contas: Contas, token: string, perfil: Perfil, quem: string) {
  const r = await borda(
    contas,
    'POST',
    '/auth/kids/grants',
    { profileId: perfil.profileId, label: 'Aceite MP-22 no CI', durationDays: 0, mode: 'code' },
    token,
  )
  const codigo = r.dados?.code
  if (r.status !== 200 && r.status !== 201)
    throw new Error(`código de acesso de ${quem}: ${codigoDoErro(r.dados, r.status)}`)
  if (typeof codigo !== 'string') throw new Error(`código de acesso de ${quem}: sem código`)
  mascarar(codigo)
  mascarar(codigo.replace('-', ''))
  registrar('codigo-de-acesso', { quem, status: r.status })
  return codigo
}

export interface Pessoa {
  readonly quem: string
  readonly contexto: BrowserContext
  readonly page: Page
  readonly rede: string[]
  readonly erros: string[]
}

/** Uma pessoa = um contexto de navegador próprio (cookies e armazenamento separados). */
export async function novaPessoa(browser: Browser, quem: string): Promise<Pessoa> {
  const contexto = await browser.newContext()
  const page = await contexto.newPage()
  const rede: string[] = []
  const erros: string[] = []
  page.on('request', (pedido) => {
    const url = new URL(pedido.url())
    if (url.protocol === 'data:' || url.protocol === 'blob:') return
    rede.push(`${pedido.method()} ${url.origin}${url.pathname}`)
  })
  page.on('pageerror', (erro) => erros.push(String(erro).slice(0, 300)))
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(`console: ${m.text().slice(0, 300)}`)
  })
  return { quem, contexto, page, rede, erros }
}

/** A criança entra pelo código de acesso na tela real do Kids e chega ao destino. */
export async function entrarNoKids(
  contas: Contas,
  pessoa: Pessoa,
  codigo: string,
  destino = '/estudio',
) {
  const { page } = pessoa
  await page.goto(`${contas.kids}/login?next=${encodeURIComponent(destino)}`)
  const campo = page.getByRole('textbox', { name: 'Código de acesso' })
  await expect(campo).toBeVisible({ timeout: 60_000 })
  await campo.fill(codigo)
  const entrar = page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(entrar).toBeEnabled({ timeout: 60_000 })
  await entrar.click()
  await page.waitForURL((url) => url.pathname === destino, { timeout: 90_000 })
  registrar('entrou-no-kids', { quem: pessoa.quem, destino })
}

/** Um GET do BFF do Kids pela própria página (cookies e prova da sessão do documento). */
export async function bff(page: Page, caminho: string) {
  return page.evaluate(async (path) => {
    const sessao = document.querySelector('meta[name="sz-session"]')?.getAttribute('content') ?? ''
    const r = await fetch(path, {
      headers: { accept: 'application/json', ...(sessao ? { 'x-sz-session': sessao } : {}) },
      cache: 'no-store',
    })
    const texto = await r.text()
    let dados: unknown = null
    try {
      dados = JSON.parse(texto)
    } catch {}
    return { status: r.status, dados: dados as Record<string, any> | null }
  }, caminho)
}

/** Os nomes acessíveis dos controles visíveis (para saber o que a tela oferece). */
export async function controles(page: Page, dentro = page.locator('body')) {
  return dentro.evaluate((raiz) => {
    const nomes: string[] = []
    for (const el of raiz.querySelectorAll<HTMLElement>(
      'button, a[href], [role="tab"], [role="button"], [role="radio"], [role="menuitem"], input, select',
    )) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const nome = (
        el.getAttribute('aria-label') ??
        el.textContent ??
        el.getAttribute('name') ??
        ''
      )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80)
      nomes.push(`${el.getAttribute('role') ?? el.tagName.toLowerCase()}: ${nome}`)
    }
    return [...new Set(nomes)].slice(0, 200)
  })
}

/** Os hosts (sem caminho) que a página pediu, com a contagem. */
export function hosts(rede: readonly string[]) {
  const contagem: Record<string, number> = {}
  for (const linha of rede) {
    const origem = new URL(linha.split(' ')[1] ?? '').origin
    contagem[origem] = (contagem[origem] ?? 0) + 1
  }
  return contagem
}
