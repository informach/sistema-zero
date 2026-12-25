/**
 * Publica bibliotecas na staging, do Node, com a sessão já aberta de quem está logado no Admin.
 * Guia: `docs/operations/publicar-bibliotecas.md`. Uso, na raiz do repositório:
 *
 *   python docs/aulas-interativas-tecnico/qa/arquivos-para-publicar.py <sha publicado> > lista.json
 *   node docs/aulas-interativas-tecnico/qa/publicar-bibliotecas.mjs lista.json resumo.json andamento.json [biblioteca ...]
 *
 * Com `SO_PREVIA=1` nada é gravado: só pergunta ao Admin o que cada arquivo mudaria e onde há conflito.
 *
 * `resumo.json`: { "geral": "...", "criterio": "..." }, com a verdade sobre a conferência.
 * O Chrome logado precisa ter a porta de depuração (padrão 9333). O roteiro abre uma aba nova, usa só
 * ela para o `fetch` e a fecha no fim; as outras abas e a senha ficam com a pessoa. Os relógios rodam
 * aqui, porque o Chrome atrasa os da aba em segundo plano. Só aceita o Admin da staging.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { comRitmo, publicarTudo, RAIZ } from './publicar-bibliotecas-no-admin.js'

const ADMIN = 'https://admin-staging-f8fe.up.railway.app'
const CDP = `http://127.0.0.1:${process.env.PORTA_CHROME ?? 9333}`
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function abrirAba() {
  const alvo = await (
    await fetch(`${CDP}/json/new?${encodeURIComponent(`${ADMIN}/admin/bibliotecas`)}`, {
      method: 'PUT',
      signal: AbortSignal.timeout(8000),
    })
  ).json()
  const ws = new WebSocket(alvo.webSocketDebuggerUrl)
  await new Promise((ok, nao) => {
    ws.onopen = ok
    ws.onerror = () => nao(Error('a aba não respondeu'))
  })
  let n = 0
  const aguardando = new Map()
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data)
    aguardando.get(d.id)?.(d)
    aguardando.delete(d.id)
  }
  const avaliar = (expression, prazo = 90_000) =>
    new Promise((ok, nao) => {
      const id = ++n
      const t = setTimeout(() => {
        aguardando.delete(id)
        nao(Error('a página não respondeu a tempo'))
      }, prazo)
      aguardando.set(id, (d) => {
        clearTimeout(t)
        const erro = d.error?.message ?? d.result?.exceptionDetails?.exception?.description
        if (erro) nao(Error(erro))
        else ok(d.result.result.value)
      })
      ws.send(
        JSON.stringify({
          id,
          method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true },
        }),
      )
    })
  const fechar = async () => {
    ws.close()
    await fetch(`${CDP}/json/close/${alvo.id}`).catch(() => {})
  }
  for (let i = 0; i < 40; i++) {
    await espera(500)
    const pronta = await avaliar('document.readyState + location.origin').catch(() => '')
    if (pronta === `complete${ADMIN}`) break
  }
  const url = new URL(await avaliar('location.href'))
  if (url.origin !== ADMIN || !url.pathname.startsWith('/admin')) {
    await fechar()
    throw Error(`Não é o Admin da staging com alguém logado: ${url.origin}${url.pathname}`)
  }
  return { avaliar, fechar }
}

const [lista, textos, andamento, ...so] = process.argv.slice(2)
const resumo = JSON.parse(readFileSync(textos, 'utf8'))
const manifestos = JSON.parse(readFileSync(lista, 'utf8'))
  .filter((x) => !so.length || so.includes(x.biblioteca))
  .map((x) => JSON.parse(readFileSync(x.arquivo, 'utf8')))
if (!manifestos.length) throw Error('Nenhum arquivo para publicar.')

const aba = await abrirAba()
const chamar = comRitmo(async (caminho, metodo, corpo) => {
  for (let tentativa = 1; ; tentativa++) {
    const { status, valor } = await aba.avaliar(
      `fetch(${JSON.stringify(RAIZ + caminho)}, {
        method: ${JSON.stringify(metodo)},
        headers: { 'content-type': 'application/json' },
        ${corpo === undefined ? '' : `body: ${JSON.stringify(JSON.stringify(corpo))},`}
      }).then(
        async (r) => ({ status: r.status, valor: await r.json().catch(() => null) }),
        // Serviço reiniciando derruba a conexão: vale como indisponível e o mesmo pedido se repete.
        () => ({ status: 503, valor: null }),
      )`,
    )
    if (status < 400) return valor
    // O mesmo pedido, com o mesmo requestId: repetir não publica duas vezes.
    if ([429, 502, 503, 504].includes(status) && tentativa < 20) {
      await espera(Math.min(2500 * tentativa, 20_000))
      continue
    }
    const e = valor?.error ?? valor
    throw Error(
      `${metodo} ${caminho}: ${status} ${e?.code ?? ''} ${String(e?.message ?? '').slice(0, 300)}`,
    )
  }
})
const conta = {}
const anotar = () => writeFileSync(andamento, JSON.stringify(conta, null, 1))
const relogio = setInterval(anotar, 5000)
/** O que cada arquivo mudaria, sem aplicar: quantas atividades por situação e os conflitos. */
async function soPrevia() {
  conta.arquivos = []
  for (const manifest of manifestos) {
    const arquivo = { biblioteca: manifest.library.slug, atividades: manifest.activities.length }
    conta.arquivos.push(arquivo)
    try {
      const previa = await chamar('/manifests/preview', 'POST', { manifest, targetLibraryId: null })
      arquivo.nome = previa.library.status
      arquivo.itens = Object.fromEntries(
        Object.entries(Object.groupBy(previa.items, (i) => i.status)).map(([s, i]) => [
          s,
          i.length,
        ]),
      )
      const conflitos = [previa.library, ...previa.items].filter((i) => i.status === 'conflict')
      if (conflitos.length) arquivo.conflitos = conflitos.map((c) => `${c.key}: ${c.reason ?? ''}`)
    } catch (e) {
      arquivo.erro = String(e.message ?? e)
    }
  }
}
try {
  if (process.env.SO_PREVIA) await soPrevia()
  else await publicarTudo({ manifestos, resumo, chamar, conta })
} catch (e) {
  conta.parou = String(e.message ?? e)
  process.exitCode = 1
} finally {
  clearInterval(relogio)
  anotar()
  await aba.fechar()
}
console.log(
  JSON.stringify({ ...conta, arquivos: conta.arquivos?.length, falhas: conta.falhas?.length }),
  conta.falhas?.slice(0, 5) ?? '',
)
