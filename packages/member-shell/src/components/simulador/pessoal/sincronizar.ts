import { type SimConfig, simConfig } from '@sistemazero/core/activity-games/simulador'
import { sessionFetch } from '../../../lib/session-fetch'
import ambientes from '../ambientes.json'
import { chaveLivre } from '../livre'
import { conciliar, equivalentes, iguais, vazio } from './conciliar'
import { discoLocal, importar, type Registro } from './disco'
import type { Disco } from './modelo'

const rota = '/api/meu-computador'
const offline = 'Sem conexão. Vamos sincronizar quando a internet voltar.'
const pendente = 'Alterações neste aparelho. Sincronização pendente.'
const salvo = 'Arquivos sincronizados com a sua conta.'
const conteudo = ({ arquivos, pastas, diretorios }: Disco): Disco => ({
  arquivos,
  pastas,
  ...(diretorios ? { diretorios } : {}),
})

export function sincronizador(
  config: SimConfig,
  perfil: string,
  chaveAnterior: string,
  exibir: (d: Disco, conflitos: Map<string, string>) => void,
  status: (s: string) => void,
  erro: (s: string) => void,
) {
  const adulto = perfil.startsWith('adult:')
  const chave = adulto ? chaveAnterior : `sz:meu-computador:2:${perfil}`
  const local = discoLocal(
    chave,
    adulto
      ? undefined
      : {
          perfil,
          faixa: config.band,
          legado: lerAntigo,
        },
  )
  const headers = { 'x-sz-viewer': perfil.replace(/^adult:/, ''), 'x-sz-faixa': config.band }
  let revisao = '',
    encerrado = false,
    ocupada = false,
    alteracao = 0,
    emMemoria = false
  let registro: Registro = vazio
  let carregando = true
  let antigoInvalido = false
  let cache: Disco = vazio
  let mudancas: Disco | null = null
  let ultimaTentativa: Disco | null = null
  function lerAntigo(faixa = config.band) {
    try {
      const salvo = localStorage.getItem(chaveLivre(perfil, faixa))
      if (!salvo) return vazio
      return importar(
        faixa === config.band ? config : simConfig.parse(ambientes[faixa].base),
        salvo,
      )
    } catch {
      antigoInvalido = true
      return vazio
    }
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  let fila = Promise.resolve()
  let refazer = false
  function agendar(ms: number) {
    if (encerrado) return
    clearTimeout(timer)
    timer = setTimeout(() => void sincronizar(), ms)
  }
  // As operações de rede nunca bloqueiam a edição nem ficam dentro de uma transação.
  function aplicar(mudar: (d: Registro) => Registro) {
    const executar = async () => {
      if (!emMemoria) {
        try {
          registro = await local.atualizar((d) => mudar(d ?? (carregando ? lerAntigo() : registro)))
          return registro
        } catch {
          emMemoria = true
          if (!encerrado) erro('Sem cópia local. Aguarde a sincronização antes de sair.')
        }
      }
      registro = mudar(carregando ? lerAntigo() : registro)
      return registro
    }
    const acao = fila.then(executar)
    fila = acao.then(
      () => {},
      () => {},
    )
    return acao
  }
  function mostrar(d: Registro, n: number, conflitos = new Map<string, string>()) {
    if (!encerrado && n === alteracao) exibir(conteudo(d), conflitos)
  }
  async function iniciar() {
    const inicial = await aplicar((d) => (d.conta ? d : { ...d, conta: vazio }))
    carregando = false
    if (encerrado) return
    mostrar(inicial, alteracao)
    if (antigoInvalido) erro('Não foi possível ler o arquivo antigo. O original foi preservado.')
    agendar(0)
  }
  function editar(antes: Disco, depois: Disco) {
    mudancas = depois
    const n = ++alteracao
    status(navigator.onLine ? pendente : offline)
    let conflitos = new Map<string, string>()
    void aplicar((d) => {
      const resultado = conciliar(antes, depois, d)
      conflitos = resultado.conflitos
      return { ...resultado.disco, conta: d.conta ?? vazio }
    }).then((d) => {
      if (n === alteracao) mudancas = conteudo(d)
      mostrar(d, n, conflitos)
      if (!encerrado) agendar(850)
    })
  }
  async function trocar() {
    const h = new Headers(headers)
    if (revisao) h.set('x-sz-revisao', revisao)
    const r = await sessionFetch(rota, {
      headers: h,
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    })
    if (!r.ok) throw r.status === 409 ? 403 : r.status
    const tag = r.headers.get('x-sz-revisao')
    if (r.status !== 204 && !tag) throw Error('Resposta inválida')
    const conta: Disco = r.status === 204 ? cache : await r.json()
    if (encerrado) return
    const n = alteracao
    let conflitos = new Map<string, string>()
    const atual = await aplicar((d) => {
      const resultado = conciliar(d.conta ?? vazio, conteudo(d), conta)
      conflitos = resultado.conflitos
      if (iguais(d.conta, conta) && iguais(conteudo(d), resultado.disco)) return d
      return { ...resultado.disco, conta }
    })
    if (encerrado) return
    cache = conta
    revisao = tag ?? revisao
    mostrar(atual, n, conflitos)
    const envio = conteudo(atual)
    if (n === alteracao) mudancas = envio
    if (!equivalentes(envio, conta)) {
      const json = JSON.stringify(envio)
      const zip = typeof CompressionStream !== 'undefined'
      const body = zip
        ? await new Response(
            new Blob([json]).stream().pipeThrough(new CompressionStream('gzip')),
          ).blob()
        : json
      if (encerrado) return
      h.set('content-type', zip ? 'application/gzip' : 'application/json')
      h.set('x-sz-revisao', revisao)
      const gravado = await sessionFetch(rota, {
        method: 'PUT',
        headers: h,
        body,
        signal: AbortSignal.timeout(30000),
      })
      if (
        gravado.status === 409 &&
        (await gravado.json().catch(() => null))?.error?.code === 'SESSION_CHANGED'
      )
        throw 403
      if (gravado.status !== 204) throw gravado.status
      revisao = gravado.headers.get('x-sz-revisao') ?? ''
      cache = envio
      await aplicar((d) => ({ ...d, conta: envio }))
      if (encerrado) local.fechar()
    }
    if (encerrado) return
    if (n !== alteracao) {
      refazer = true
      return
    }
    mudancas = null
    status(salvo)
  }
  async function sincronizar() {
    if (encerrado || carregando) return
    if (ocupada) {
      refazer = true
      return
    }
    if (!navigator.onLine) {
      status(offline)
      return
    }
    ocupada = true
    let espera = 20000
    try {
      if (navigator.locks)
        await navigator.locks.request(chave, async () => {
          if (!encerrado) await trocar()
        })
      else await trocar()
    } catch (e) {
      if (encerrado) return
      revisao = ''
      if (e === 409) {
        espera = 350 + Math.random() * 700
      } else if (e === 401 || e === 403) {
        status('Confira o perfil e entre de novo para sincronizar.')
        espera = 60000
      } else if (e === 422 || e === 413) {
        status(
          'Não foi possível enviar os arquivos. Confira a cópia local e exporte seus trabalhos.',
        )
        espera = 120000
      } else status(navigator.onLine ? pendente : offline)
    } finally {
      ocupada = false
      if (!document.hidden || refazer) agendar(refazer ? 400 : espera)
      refazer = false
    }
  }
  function retomar() {
    if (document.visibilityState === 'visible') agendar(0)
  }
  function desconectar() {
    status(offline)
  }
  // Na saída não há tempo garantido para um GET e a compressão. A última
  // revisão recebida ainda protege o PUT. Sem confirmação, o disco local
  // continua pendente e a próxima abertura confere o que chegou à conta.
  function enviarAoSair() {
    if (!mudancas || mudancas === ultimaTentativa || !revisao || !navigator.onLine) return false
    const body = new Blob([JSON.stringify(mudancas)], { type: 'application/json' })
    if (body.size > 60000) return false
    ultimaTentativa = mudancas
    void sessionFetch(rota, {
      method: 'PUT',
      headers: { ...headers, 'x-sz-revisao': revisao },
      body,
      keepalive: true,
    }).catch(() => {})
    return true
  }
  function pausar() {
    if (document.hidden) {
      clearTimeout(timer)
      if (!enviarAoSair() && !equivalentes(registro, registro.conta ?? vazio)) void sincronizar()
    } else retomar()
  }
  window.addEventListener('online', retomar)
  window.addEventListener('offline', desconectar)
  window.addEventListener('focus', retomar)
  document.addEventListener('visibilitychange', pausar)
  void iniciar()
  return {
    editar,
    atualizar: () => agendar(0),
    fechar() {
      enviarAoSair()
      encerrado = true
      window.removeEventListener('online', retomar)
      window.removeEventListener('offline', desconectar)
      window.removeEventListener('focus', retomar)
      document.removeEventListener('visibilitychange', pausar)
      clearTimeout(timer)
      void fila.finally(() => local.fechar())
    },
  }
}
