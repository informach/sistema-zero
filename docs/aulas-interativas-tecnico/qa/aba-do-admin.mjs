/**
 * Uma aba própria no Admin da staging, na janela do Chrome em que a pessoa já está logada (porta de
 * depuração, padrão 9333). Só esta aba é usada e fechada; a senha e as outras abas ficam com a pessoa.
 */
import { comRitmo, RAIZ, recusado } from './publicar-bibliotecas-no-admin.js'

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
  const avaliar = (expression, prazo = 60_000) =>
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

/**
 * `chamar(caminho, metodo, corpo)` no Admin, no ritmo dos limites dele, e `fechar()`.
 *
 * Com pouca memória, o Chrome descarta a aba em segundo plano e a recarrega depois: o pedido que
 * estava nela nunca responde. Nesse caso abre outra aba e repete o mesmo pedido, até três vezes.
 */
export async function abrirAdmin({ abrir = abrirAba, pausa = espera } = {}) {
  let aba = abrir()
  await aba
  /** Vários pedidos percebem a queda juntos: só o primeiro troca a aba, os outros usam a nova. */
  function trocar(caida) {
    if (aba === caida) {
      aba = caida
        .then((velha) => velha.fechar())
        .catch(() => {})
        .then(abrir)
      // Quem usar a aba nova vê o erro; sem ninguém esperando, ele não derruba o programa.
      aba.catch(() => {})
    }
  }
  async function naAba(expressao) {
    for (let queda = 1; ; queda++) {
      const atual = aba
      try {
        return await (await atual).avaliar(expressao)
      } catch (e) {
        if (queda > 3) throw e
        await pausa(3000)
        trocar(atual)
      }
    }
  }
  const chamar = comRitmo(async (caminho, metodo, corpo) => {
    for (let tentativa = 1; ; tentativa++) {
      const { status, valor } = await naAba(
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
      if (status === 429) throw recusado(`${metodo} ${caminho}: 429`)
      // O mesmo pedido, com o mesmo requestId: repetir não publica duas vezes.
      if ([502, 503, 504].includes(status) && tentativa < 20) {
        await pausa(Math.min(2500 * tentativa, 20_000))
        continue
      }
      const e = valor?.error ?? valor
      throw Error(
        `${metodo} ${caminho}: ${status} ${e?.code ?? ''} ${String(e?.message ?? '').slice(0, 300)}`,
      )
    }
  })
  return { chamar, fechar: async () => (await aba).fechar() }
}
