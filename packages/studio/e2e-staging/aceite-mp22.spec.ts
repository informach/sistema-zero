import { expect, test } from '@playwright/test'
import {
  bff,
  borda,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  foto,
  lerContas,
  novaPessoa,
  registrar,
} from './staging'

/**
 * Aceite da release Python Multiplayer na staging (MP-22). Segunda leitura: o catálogo que o Members
 * oferece a cada conta, as aulas Python da staging e o que o editor mostra no projeto guardado.
 */

type Json = Record<string, unknown>
const objeto = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

function resumoDasOpcoes(dados: Json | null) {
  const catalogo = objeto(dados?.catalog) ? (dados.catalog as Json) : null
  const releases = objeto(catalogo?.catalog)
    ? ((catalogo.catalog as Json).releases as Json[] | undefined)
    : undefined
  const politicas = (catalogo?.releases as Json[] | undefined) ?? []
  return {
    canCreatePython: dados?.canCreatePython ?? null,
    canCreateJavaScript: dados?.canCreateJavaScript ?? null,
    canCreatePro: dados?.canCreatePro ?? null,
    pythonGrantedExtensionIds: dados?.pythonGrantedExtensionIds ?? null,
    releases: (releases ?? []).map(
      (r) => `${String(r.releaseId)} ${String(r.manifestSha256).slice(0, 8)}`,
    ),
    politicas: politicas.map((p) => {
      const runtime = objeto(p.runtime) ? p.runtime : {}
      return `${String(runtime.releaseId)} ${String(runtime.manifestSha256).slice(0, 8)} ${String(p.status)}`
    }),
  }
}

/** As aulas e os blocos com Python numa resposta do admin (sem texto da aula). */
function blocosPython(conteudo: unknown) {
  const achados: Json[] = []
  const visitar = (no: unknown, aula: Json | null) => {
    if (Array.isArray(no)) {
      for (const item of no) visitar(item, aula)
      return
    }
    if (!objeto(no)) return
    if (Array.isArray(no.blocks)) {
      for (const bloco of no.blocks) {
        const texto = JSON.stringify(bloco)
        if (!/python/i.test(texto)) continue
        const release = /"releaseId":"([^"]+)"/.exec(texto)?.[1] ?? null
        achados.push({
          bloco: objeto(bloco) ? bloco.id : null,
          tipo: objeto(bloco) ? (bloco.type ?? bloco.kind) : null,
          release,
          objetivos: /objective|objetivo/i.test(texto),
        })
      }
    }
    for (const [chave, valor] of Object.entries(no)) if (chave !== 'blocks') visitar(valor, aula)
  }
  visitar(conteudo, null)
  return achados
}

test('descoberta 2: catálogo do Members, aulas Python e o editor', async ({ browser }) => {
  const contas = lerContas()
  const familia = await entrarNaBorda(contas, contas.familia, 'familia')
  const admin = await entrarNaBorda(contas, contas.admin, 'admin')

  for (const [quem, token, publico] of [
    ['admin-prévia-kids', admin, 'kids'],
    ['admin-adulto', admin, 'adult'],
    ['familia-adulto', familia, 'adult'],
  ] as const) {
    const r = await borda(
      contas,
      'GET',
      `/members/studio/free-options?audience=${publico}`,
      undefined,
      token,
    )
    registrar('opcoes-livres-borda', {
      quem,
      status: r.status,
      ...resumoDasOpcoes(r.dados),
      erro: r.status === 200 ? null : r.dados,
    })
  }

  // As aulas Python publicadas (leitura do admin; nada muda).
  const cursos: Json[] = []
  for (const publico of ['kids', 'adult']) {
    for (let offset = 0; offset < 400; offset += 100) {
      const r = await borda(
        contas,
        'GET',
        `/members/admin/courses?audience=${publico}&limit=100&offset=${offset}`,
        undefined,
        admin,
      )
      const itens = (
        Array.isArray(r.dados) ? r.dados : ((r.dados?.items ?? r.dados?.courses ?? []) as unknown[])
      ) as Json[]
      if (offset === 0)
        registrar('cursos-admin', {
          publico,
          status: r.status,
          chaves: r.dados && !Array.isArray(r.dados) ? Object.keys(r.dados) : 'array',
          n: itens.length,
        })
      cursos.push(...itens)
      if (itens.length < 100) break
    }
  }
  const candidatos = cursos.filter((c) => /python|turtle|raylib|pygame/i.test(JSON.stringify(c)))
  registrar('cursos-python', {
    total: cursos.length,
    candidatos: candidatos.map((c) => ({
      id: c.id,
      slug: c.slug,
      titulo: c.title,
      publico: c.audience,
      status: c.status,
    })),
  })
  let leituras = 0
  for (const curso of candidatos.slice(0, 12)) {
    const detalhe = await borda(
      contas,
      'GET',
      `/members/admin/courses/${String(curso.id)}`,
      undefined,
      admin,
    )
    const aulas: Json[] = []
    const juntar = (no: unknown) => {
      if (Array.isArray(no)) return no.forEach(juntar)
      if (!objeto(no)) return
      if (Array.isArray(no.lessons)) for (const a of no.lessons) if (objeto(a)) aulas.push(a)
      for (const v of Object.values(no)) if (Array.isArray(v) || objeto(v)) juntar(v)
    }
    juntar(detalhe.dados)
    const comPython: Json[] = []
    for (const aula of aulas) {
      if (leituras >= 80) break
      leituras++
      const c = await borda(
        contas,
        'GET',
        `/members/admin/lessons/${String(aula.id)}/content`,
        undefined,
        admin,
      )
      const blocos = blocosPython(c.dados)
      if (blocos.length)
        comPython.push({ aula: aula.id, titulo: aula.title, status: aula.status ?? null, blocos })
    }
    registrar('curso-python-aulas', {
      curso: curso.slug,
      status: detalhe.status,
      aulas: aulas.length,
      comPython,
    })
  }

  const pessoas = [
    { quem: 'equipe', token: admin, perfil: contas.adminPerfil },
    { quem: 'anfitria', token: familia, perfil: contas.criancas[0] },
  ] as const
  for (const p of pessoas) {
    if (!p.perfil) throw new Error(`sem perfil: ${p.quem}`)
    const codigo = await codigoDeAcesso(contas, p.token, p.perfil, p.quem)
    const pessoa = await novaPessoa(browser, p.quem)
    await entrarNoKids(contas, pessoa, codigo)
    const opcoes = await bff(pessoa.page, '/api/studio/free-options')
    registrar('opcoes-livres-kids', {
      quem: p.quem,
      status: opcoes.status,
      ...resumoDasOpcoes(opcoes.dados),
    })
    // O projeto guardado (o Jogo 2D do laboratório, de 25/12): o que o editor mostra.
    const abrir = pessoa.page.getByRole('button', { name: /^Abrir/ }).first()
    if (await abrir.isVisible().catch(() => false)) {
      await abrir.click()
      await pessoa.page.waitForTimeout(15_000)
      await foto(pessoa.page, `${p.quem}-editor`)
      registrar('controles-editor', {
        quem: p.quem,
        url: new URL(pessoa.page.url()).pathname,
        controles: await controles(pessoa.page),
      })
      const jogarJunto = pessoa.page.getByRole('tab', { name: 'Jogar junto' })
      registrar('jogar-junto', {
        quem: p.quem,
        visivel: await jogarJunto.isVisible().catch(() => false),
      })
    }
    await pessoa.contexto.close()
  }
  expect(true).toBe(true)
})
