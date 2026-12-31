import { test, type Page } from '@playwright/test'
import {
  lerContas,
  entrarNaBorda,
  borda,
  registrar,
  codigoDoErro,
  codigoDeAcesso,
  novaPessoa,
} from './staging'
const c = lerContas()
const gateway = 'https://api-gateway-staging-9fa3.up.railway.app'
const kidsURL = 'https://community-kids-staging.up.railway.app'
const areas = ['digitacao', 'empreendedorismo']
const grupoFaixas = ['inventor', 'arquiteto', 'realizador']
const niveis = ['basico', 'intermediario', 'avancado', 'desafio-final']
const uuid = (s: string) => /^[a-f0-9-]{36}$/i.test(s)
function confere(cond: unknown) {
  if (!cond) throw Error('verificar dados')
}
const seg = (v: any) => (typeof v === 'string' && /^[a-z_]{2,30}$/i.test(v) ? v : null)
const api = (token: string, path: string) => borda(c, 'GET', path, undefined, token)
async function identidades() {
  confere(
    c.kids === kidsURL &&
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
async function catalogo(token: string) {
  const cursos: any[] = []
  for (const area of areas) {
    const r = await api(token, '/members/admin/courses?limit=50&q=' + area)
    const itens = r.dados?.items ?? []
    registrar('cursos', {
      area,
      status: r.status,
      n: itens.length,
      realizador: itens
        .filter((i: any) => i.slug?.startsWith(area + '-realizador'))
        .map((i: any) => ({
          exato: i.slug === area + '-realizador',
          aud: seg(i.audience),
          status: seg(i.status),
          aluno: seg(i.learner),
          origem: seg(i.origin ?? i.courseOrigin),
          destino: seg(i.destination),
        })),
    })
    cursos.push(...itens)
  }
  let after = null
  const libs: any[] = []
  for (let n = 0; n < 25; n++) {
    const q = new URLSearchParams({ limit: '20' })
    if (after) q.set('after', JSON.stringify(after))
    const r = await api(token, '/members/admin/activity-libraries?' + q)
    if (r.status !== 200 || !Array.isArray(r.dados?.items)) {
      registrar('falha lista', { status: r.status, codigo: seg(codigoDoErro(r.dados, r.status)) })
      break
    }
    libs.push(...r.dados.items)
    if (!r.dados.hasMore) break
    after = r.dados.nextCursor
    if (!after) break
  }
  registrar('acervo', {
    total: libs.length,
    ids: libs.filter((l) => uuid(l.id)).length,
    libraryIds: libs.filter((l) => uuid(l.libraryId)).length,
  })
  for (const faixa of grupoFaixas)
    for (const area of areas) {
      const a = libs.filter(
        (l) =>
          niveis.includes(l.slug?.replace(area + '-' + faixa + '-', '')) &&
          l.slug?.startsWith(area + '-' + faixa + '-'),
      )
      registrar('bibliotecas', {
        area,
        faixa,
        n: a.length,
        estados: a.map((i) => seg(i.status ?? i.state)),
      })
    }
  return { cursos, libs }
}
function diagnostico(r: any) {
  const s = String(r.dados?.error?.message ?? r.dados?.message ?? '')
  return {
    status: r.status,
    codigo: seg(codigoDoErro(r.dados, r.status)),
    tipos: [
      'sessão própria',
      'regular',
      'equipe autorizada',
      'administração',
      'token interno',
      'permissão insuficiente',
      'conta inativa',
      'sem permissão',
      'obrigatór',
      'não autorizado',
      'bloqueada',
      'direitos',
      'negado',
      'próprio',
      'perfil',
      'acesso',
      'suporte',
    ].filter((x) => s.toLowerCase().includes(x)),
  }
}
const base = '/members/admin/access-rights/'
test('Restaurar a distribuição original dos dois cursos Realizador do Kids em staging', async () => {
  try {
    confere(Date.now() < Date.parse('2027-01-01T00:00:00Z'))
    const contas = await identidades()
    const adm = contas[0]!
    confere(adm.equipe && adm.admin && contas.every((x) => x.ok && x.mesmo))
    const admin = adm.token
    const pronta = (await api(admin, '/auth/me')).dados?.user?.passwordSet === true
    registrar('administração', { pronta })
    const { cursos, libs } = await catalogo(admin)
    const campos =
      'slug title subtitle description coverImageUrl trailBadge presenterName presenterPhotoUrl salesPageUrl salesOfferRef deliverable situations status audience sequentialLock videoBeforeActivity workloadHours level track modality learner studioUnlockBlocks liveCohortEligible version'.split(
        ' ',
      )
    for (const area of areas) {
      const slug = area + '-realizador'
      const id = cursos.find((x) => x.slug === slug && x.status === 'published')?.id
      confere(uuid(id))
      const path = '/members/admin/courses/' + id
      const ficha = await api(admin, path)
      const d = ficha.dados?.course ?? ficha.dados
      const valido =
        d?.id === id &&
        d.slug === slug &&
        d.status === 'published' &&
        d.audience === 'kids' &&
        d.learner === 'child' &&
        Number.isInteger(d.version)
      registrar('dados', {
        area,
        valido,
        id: d?.id === id,
        learner: seg(d?.learner),
        aud: seg(d?.audience),
        status: seg(d?.status),
        origem: seg(d?.origin),
      })
      const aulas = (f: any) =>
        (f.dados?.modules ?? [])
          .flatMap((m: any) => m.lessons ?? [])
          .filter((l: any) => l.isPublished)
          .map((l: any) => l.id)
      const antes = aulas(ficha)
      confere(valido && antes.length === 9 && pronta)

      if (d.origin === 'shared_journey' && d.destination === null) {
        const body = Object.fromEntries(
          campos
            .filter((k) => d[k] !== undefined && !(k === 'liveCohortEligible' && d[k] === null))
            .map((k) => [k, d[k]]),
        )

        const salvar = async (status: string, version: number, distribution: string) => {
          const res = await fetch(gateway + path, {
            method: 'PATCH',
            redirect: 'error',
            headers: { authorization: 'Bearer ' + admin, 'content-type': 'application/json' },
            body: JSON.stringify({ ...body, status, version, distribution }),
          })
          const dados = await res.json().catch(() => null)
          registrar('distribuição', {
            area,
            statusAlvo: status,
            distribution,
            ...diagnostico({ status: res.status, dados }),
          })
          return res.ok
        }
        const atual = async () => {
          const r = await api(admin, path)
          return r.dados?.course ?? r.dados
        }
        try {
          if (await salvar('draft', d.version, 'shared_journey')) {
            const tmp = await atual()
            confere(
              tmp.id === id &&
                tmp.slug === slug &&
                tmp.status === 'draft' &&
                tmp.version === d.version + 1,
            )
            await salvar('published', tmp.version, 'kids')
          }
        } finally {
          for (let i = 0; i < 3; i++) {
            try {
              const tmp = await atual()
              if (tmp.status === 'published') break
              if (
                tmp.status === 'draft' &&
                tmp.id === id &&
                tmp.version === d.version + 1 &&
                tmp.slug === slug &&
                tmp.origin === 'shared_journey'
              )
                await salvar('published', tmp.version, 'shared_journey')
            } catch {
              await new Promise((r) => setTimeout(r, 500))
            }
          }
        }
      }
      const ficha2 = await api(admin, path)
      const depois = ficha2.dados?.course ?? ficha2.dados
      const preservadas = JSON.stringify(antes) === JSON.stringify(aulas(ficha2))
      registrar('confirmar', {
        preservadas,
        n: aulas(ficha2).length,
        ativo: depois?.status === 'published',

        area,
        origem: seg(depois?.origin),
        destino: seg(depois?.destination),
        alterados: campos.filter((k) => JSON.stringify(depois?.[k]) !== JSON.stringify(d[k])),
      })
      confere(
        preservadas &&
          depois?.status === 'published' &&
          depois?.origin === 'app_specific' &&
          depois.destination === 'kids',
      )
      for (const a of contas) {
        const v = await api(a.token, '/members/courses/' + slug + '?audience=adult')
        registrar('sala', { area, equipe: a.equipe, ...diagnostico(v) })
      }
    }
  } catch {
    throw Error('verificar distribuição')
  }
})
