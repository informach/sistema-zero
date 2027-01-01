import { test } from '@playwright/test'
import { lerContas, entrarNaBorda, borda, registrar, codigoDoErro } from './staging'
const c = lerContas()
const gateway = 'https://api-gateway-staging-9fa3.up.railway.app'
const kids = 'https://community-kids-staging.up.railway.app'
const areas = ['digitacao', 'empreendedorismo']
const faixas = ['inventor', 'arquiteto', 'realizador']
const niveis = ['basico', 'intermediario', 'avancado', 'desafio-final']
const uuid = (s: string) => /^[a-f0-9-]{36}$/i.test(s)
function confere(cond: unknown) {
  if (!cond) throw Error('verificar dados')
}
const seg = (v: any) => (typeof v === 'string' && /^[a-z_]{2,30}$/i.test(v) ? v : null)
const api = (token: string, path: string) => borda(c, 'GET', path, undefined, token)
async function identidades() {
  confere(
    c.kids === kids &&
      c.gateway === gateway &&
      c.familia.email !== c.admin.email &&
      c.admin.userId !== c.familia.userId,
  )
  const todos = []
  for (const equipe of [true, false]) {
    const conta = equipe ? c.admin : c.familia
    confere(conta.email.endsWith('@teste.invalid') && uuid(conta.userId))
    const token = await entrarNaBorda(c, conta, equipe ? 'Equipe' : 'Família')
    const me = await api(token, '/auth/me')
    const u = me.dados?.user
    const perfis = await api(token, '/auth/profiles')
    const lista = perfis.dados?.profiles ?? (Array.isArray(perfis.dados) ? perfis.dados : [])
    const esperado = equipe ? [c.adminPerfil] : c.criancas.slice(0, 2)
    const ok = esperado.every(
      (x) => uuid(x.profileId) && lista.some((p: any) => (p.profileId ?? p.id) === x.profileId),
    )
    registrar('identidade', {
      equipe,
      me: me.status,
      mesmoId: u?.id === conta.userId,
      email: u?.email === conta.email,
      admin: ['admin', 'superadmin'].includes(u?.role),
      perfis: perfis.status,
      ok,
      n: lista.length,
    })
    todos.push({
      token,
      equipe,
      conta,
      esperado,
      ok,
      mesmo: u?.id === conta.userId && u?.email === conta.email,
      admin: ['admin', 'superadmin'].includes(u?.role),
    })
  }
  return todos
}
async function list(token: string, child: string, kind: string, lib = '') {
  const out: any[] = []
  let after = null
  for (let n = 0; n < 30; n++) {
    const query = new URLSearchParams()
    if (lib) query.set('libraryId', lib)
    if (after) query.set('after', JSON.stringify(after))
    const result = await api(token, '/members/parents/children/' + child + '/' + kind + '?' + query)
    const page = result.dados?.page ?? result.dados
    if (result.status !== 200 || !Array.isArray(page?.items)) {
      registrar('erro lista', { kind, status: result.status })
      throw Error('lista')
    }
    out.push(...page.items)
    if (!page.hasMore) return out
    after = page.nextCursor
    confere(after)
  }
  throw Error('truncada')
}
const tema =
  /^(digitacao|empreendedorismo)-(faisca|explorador|construtor|inventor|arquiteto|visionario|realizador)-(basico|intermediario|avancado|desafio-final)$/
test('Inventário sem escrita', async () => {
  const todos = await identidades()
  for (const a of todos) {
    confere(a.mesmo && a.ok)
    const perfis = (await api(a.token, '/auth/profiles')).dados.profiles.filter(
      (p: any) =>
        a.esperado.some((x) => x.profileId === p.id) ||
        (a.equipe &&
          /^Visual (Brisa|Rubi|Kiwi|Tuca|Gota|Solar|Maré)$/.test(p.publicNickname) &&
          p.publicProfileEnabled === false),
    )
    const seen = await list(a.token, a.esperado[0].profileId, 'activity-demos')
    registrar('trabalhos', { equipe: a.equipe, quantos: seen.length })
    const feitos = new Set(seen.map((x) => x.revisionId + ':' + x.variantId))
    const usados = new Set()
    for (const [i, p] of perfis.entries()) {
      const libs = await list(a.token, p.id, 'activity-libraries')
      const candidatas = libs.filter((x) => tema.test(x.slug))
      registrar('acervo', {
        equipe: a.equipe,
        i,
        total: libs.length,
        alvo: candidatas.length,
        faixas: [...new Set(candidatas.map((x) => x.slug.split('-')[1]))],
      })
      const grupos: Record<string, number[]> = {}
      for (const l of candidatas) {
        if (usados.has(l.libraryId)) continue
        usados.add(l.libraryId)
        const items = await list(a.token, p.id, 'activity-libraries', l.libraryId)
        const g = (grupos[l.slug.split('-')[1]] ??= [0, 0, 0])
        g[0] += items.length
        for (const x of items)
          for (const v of x.variants) {
            g[1]++
            if (!feitos.has(x.revisionId + ':' + v.id)) g[2]++
          }
      }
      registrar('atividades variantes novas', { i, grupos })
    }
  }
})
