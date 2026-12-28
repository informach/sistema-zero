/**
 * O que está publicado na staging, comparado com os arquivos do repositório. Só lê o Admin.
 * Uso, na raiz do repositório, depois de publicar (ver `docs/operations/publicar-bibliotecas.md`):
 *
 *   node docs/aulas-interativas-tecnico/qa/recibo-das-bibliotecas.mjs lista.json
 *
 * Grava `bibliotecas-na-staging.json`, aqui ao lado, e os `cadastro-staging.json` da Matemática de
 * cada faixa. Com uma lista parcial, só as bibliotecas dela mudam no recibo. Termina com erro se faltar
 * alguma atividade publicada ou sobrar alguma que saiu dos arquivos.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { abrirAdmin } from './aba-do-admin.mjs'

const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'))
const gravar = (caminho, valor) => writeFileSync(caminho, `${JSON.stringify(valor, null, 2)}\n`)
const TESTAR = 'https://admin-staging-f8fe.up.railway.app/admin/bibliotecas/biblioteca'
const MATEMATICA =
  'docs/aulas-interativas-tecnico/matematica-olimpica/producao/catalogo-staging.json'
const SAIDA = 'docs/aulas-interativas-tecnico/qa/bibliotecas-na-staging.json'

/** O mesmo endereço fixo que a importação dá à atividade (`activity-manifests.repository.ts`). */
function idDaAtividade(biblioteca, atividade) {
  const h = createHash('sha256')
    .update(
      `activity-manifest-v1:activity:${biblioteca}:${atividade.sourceNamespace}:${atividade.key}`,
    )
    .digest('hex')
  const v = ((Number.parseInt(h[16], 16) & 3) | 8).toString(16)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`
}

const { chamar, fechar } = await abrirAdmin()
async function tudo(caminho) {
  const itens = []
  for (let cursor = null; ; ) {
    const depois = cursor
      ? `?after=${encodeURIComponent(typeof cursor === 'string' ? cursor : JSON.stringify(cursor))}`
      : ''
    const pagina = await chamar(caminho + depois)
    itens.push(...pagina.items)
    if (!pagina.hasMore) return itens
    cursor = pagina.nextCursor
  }
}

const agora = new Date().toISOString()
const nossas = Map.groupBy(ler(process.argv[2]), (x) => x.biblioteca)
const recibos = new Map()
const problemas = []
try {
  const remotas = new Map((await tudo('/libraries')).map((l) => [l.slug, l]))
  const fila = [...nossas]
  const conferir = async ([slug, arquivos]) => {
    const remota = remotas.get(slug)
    if (!remota) return problemas.push(`${slug}: não existe no Admin`)
    if (remota.state !== 'published') problemas.push(`${slug}: ${remota.state}`)
    const la = new Map(
      (await tudo(`/libraries/${remota.id}/activities`)).map((a) => [a.activityId, a]),
    )
    const itens = arquivos
      .flatMap((x) => ler(x.arquivo).activities)
      .map((a) => {
        const id = idDaAtividade(remota.id, a)
        const x = la.get(id)
        la.delete(id)
        if (!x?.currentRevisionId) problemas.push(`${slug}: ${a.key} não está publicada`)
        else if (x.title !== a.content.title)
          problemas.push(`${slug}: ${a.key} com o título "${x.title}", e não "${a.content.title}"`)
        return {
          key: a.key,
          activityId: id,
          draftId: x?.draftId ?? null,
          draftVersion: x?.draftVersion ?? null,
          revisionId: x?.currentRevisionId ?? null,
        }
      })
    for (const sobra of la.values())
      if (sobra.currentRevisionId)
        problemas.push(`${slug}: "${sobra.title}" publicada e fora dos arquivos`)
    recibos.set(slug, { remota, arquivos: arquivos.map((x) => x.arquivo), itens })
  }
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let x = fila.shift(); x; x = fila.shift()) await conferir(x)
    }),
  )
} finally {
  await fechar()
}

const conferidas = [...recibos].map(([slug, { remota, itens }]) => ({
  id: remota.id,
  slug,
  title: remota.title,
  state: remota.state,
  version: remota.version,
  activities: itens.length,
  published: itens.filter((i) => i.revisionId).length,
}))
const deAntes = existsSync(SAIDA) ? ler(SAIDA).libraries.filter((l) => !recibos.has(l.slug)) : []
gravar(SAIDA, {
  environment: 'staging',
  checkedAt: agora,
  libraries: [...deAntes, ...conferidas].sort((a, b) => a.slug.localeCompare(b.slug)),
})
const porFaixa = Map.groupBy(ler(MATEMATICA).libraries, (l) => l.profile)
for (const [faixa, bibliotecas] of porFaixa) {
  const destino = `docs/aulas-interativas/${faixa}/bibliotecas/matematica-olimpica/cadastro-staging.json`
  const feitas = bibliotecas.filter((l) => recibos.has(l.slug))
  if (!existsSync(destino) || feitas.length !== bibliotecas.length) continue
  gravar(destino, {
    environment: 'staging',
    checkedAt: agora,
    libraries: feitas.map((l) => {
      const { remota, arquivos, itens } = recibos.get(l.slug)
      return {
        id: remota.id,
        slug: l.slug,
        title: remota.title,
        profile: faixa,
        kind: l.kind,
        state: remota.state,
        version: remota.version,
        testUrl: `${TESTAR}/${remota.id}/testar`,
        files: arquivos,
        items: itens,
      }
    }),
  })
}
const soma = [...recibos.values()].reduce((s, r) => s + r.itens.length, 0)
console.log(`${recibos.size} bibliotecas, ${soma} atividades, ${problemas.length} problemas`)
for (const p of problemas.slice(0, 40)) console.log(p)
if (problemas.length) process.exitCode = 1
