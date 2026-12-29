import { economiaDeDados } from '../../../lib/economia-de-dados'
import { lerRecurso } from '../bibliotecas/quadro/recursos'
import { pacotesDaTela } from './arquivos'
import type { Nivel } from './catalogo'
import type { jogoPublico, molduraPublica } from './recursos-publicos'

// Atraso adicional depois de receber e interpretar o outro arquivo inteiro.
// Se a conexão estiver lenta nos dois, não concorrer com o próprio download.
const ATRASO_MS = 1500

function iniciar<T>(caminho: string, signal: AbortSignal) {
  let recebeu = false
  const saida = new AbortController()
  const cancelar = () => saida.abort()
  signal.addEventListener('abort', cancelar, { once: true })
  const ler = async (endereco: string) => {
    const resposta = await lerRecurso(endereco, saida.signal)
    recebeu = true
    return (await resposta.json()) as T
  }
  const original = ler(caminho)
  async function aguardar(outro: Promise<unknown>) {
    let prazo: ReturnType<typeof setTimeout> | undefined
    try {
      if (economiaDeDados()) return await original
      const alternativa = outro.then(
        () =>
          new Promise<T>((resolve) => {
            if (recebeu || saida.signal.aborted) return resolve(original)
            prazo = setTimeout(() => {
              // Um endereço distinto evita entrar na mesma espera do preload do HTML.
              // Uma falha da cópia não cancela um original que ainda possa chegar.
              if (recebeu || saida.signal.aborted) return resolve(original)
              const separador = caminho.includes('?') ? '&' : '?'
              resolve(ler(`${caminho}${separador}reserva=1`).catch(() => original))
            }, ATRASO_MS)
          }),
      )
      return await Promise.race([original, alternativa])
    } finally {
      clearTimeout(prazo)
      signal.removeEventListener('abort', cancelar)
      cancelar()
    }
  }
  return { original, aguardar }
}

// Só os dois JSON públicos do mesmo nível. A outra leitura precisa ter terminado
// antes do prazo começar. Assim só um dos dois arquivos pode pedir uma reserva.
export function lerPacotes(nivel: Nivel, signal: AbortSignal) {
  signal.throwIfAborted()
  const nomes = pacotesDaTela(nivel)
  type Jogo = Awaited<ReturnType<typeof jogoPublico>>
  type Moldura = Awaited<ReturnType<typeof molduraPublica>> & { retratos?: Jogo['images'] }
  const moldura = iniciar<Moldura>(nomes.moldura, signal)
  const jogo = iniciar<Jogo>(nomes.jogo, signal)
  const comum = moldura.aguardar(jogo.original)
  const recursos = Promise.all([comum, jogo.aguardar(moldura.original)]).then(([faixa, dados]) =>
    faixa.retratos ? { ...dados, images: faixa.retratos } : dados,
  )
  return [comum, recursos] as const
}
