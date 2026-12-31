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
  for (const faixa of faixas)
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
test('verificar a situação da sessão administrativa e a distribuição', async () => {
  try {
    const todos = await identidades()
    const a = todos[0]!
    confere(a.admin && todos.every((x) => x.ok && x.mesmo))
    for (const conta of todos) {
      const me = await api(conta.token, '/auth/me')
      registrar('cadastro', {
        equipe: conta.equipe,
        preparada: me.dados?.user?.passwordSet === true,
        pendente: me.dados?.user?.passwordSet === false,
      })
    }
    for (const recurso of ['profiles/' + todos[1]!.esperado[0]!.profileId, 'shadow?days=1']) {
      const r = await api(a.token, base + recurso)
      registrar('sessão', { ...diagnostico(r) })
    }
    const { cursos, libs } = await catalogo(a.token)
    for (const area of areas) {
      const curso = cursos.find((x) => x.slug === area + '-realizador')
      const ficha = await api(a.token, '/members/admin/courses/' + curso.id)
      const dados = ficha.dados?.course ?? ficha.dados
      registrar('ficha', {
        area,
        origem: seg(dados?.origin),
        plataforma: seg(dados?.destination),
        versao: Number.isInteger(dados?.version),
        modulos: ficha.dados?.modules?.length,
        publicadas: ficha.dados?.modules
          ?.flatMap((m: any) => m.lessons ?? [])
          .filter((l: any) => l.isPublished).length,
        faixa: seg(dados?.ageBand),
      })
      const lib = libs.find((l) => l.slug === area + '-realizador-basico')
      const r = await borda(
        c,
        'POST',
        base + 'coverage',
        {
          profileId: todos[1]!.esperado[0]!.profileId,
          resource: { kind: 'activity_library', libraryId: lib.id, catalogAudience: 'family' },
          action: 'start',
        },
        a.token,
      )
      registrar('cobertura', { ...diagnostico(r) })
    }
  } catch {
    throw Error('Não foi possível concluir a verificação')
  }
})
