import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { arteDaFamilia } from '../../moldura/familia'
import { cenaDaVitoria } from '../../moldura/vitoria-da-faixa'

export async function lerRecurso(endereco: string, signal: AbortSignal): Promise<Response> {
  const resposta = await fetch(endereco, { signal })
  if (!resposta.ok || resposta.redirected) throw new Error(`Recurso do jogo não veio: ${endereco}`)
  return resposta
}

export const lerTexto = async (endereco: string, signal: AbortSignal) =>
  (await lerRecurso(endereco, signal)).text()

export async function lerComoDados(endereco: string, signal: AbortSignal): Promise<string> {
  const blob = await (await lerRecurso(endereco, signal)).blob()
  return new Promise((resolver, recusar) => {
    const leitor = new FileReader()
    leitor.onload = () => resolver(String(leitor.result))
    leitor.onerror = () => recusar(leitor.error)
    leitor.readAsDataURL(blob)
  })
}

/** As duas letras da plataforma: `lerTodos(LETRAS, lerComoDados, signal)`. */
export const LETRAS = {
  baloo: '/computacao-faisca/Baloo2.woff2',
  nunito: '/computacao-faisca/Nunito.woff2',
}

/** Lê vários endereços de uma vez e devolve com os mesmos nomes. */
export async function lerTodos<T extends Record<string, string>>(
  enderecos: T,
  ler: (endereco: string, signal: AbortSignal) => Promise<string>,
  signal: AbortSignal,
): Promise<Record<keyof T, string>> {
  const pares = Object.entries(enderecos)
  const lidos = await Promise.all(pares.map(([, endereco]) => ler(endereco, signal)))
  return Object.fromEntries(pares.map(([nome], i) => [nome, lidos[i] ?? ''])) as Record<
    keyof T,
    string
  >
}

/** As imagens que a moldura mostra: o Zappy nos quatro jeitos, a Helena e a cena do fim. */
export async function imagensDaMoldura(faixa: AgeBand, signal: AbortSignal, ler = lerComoDados) {
  const cena = cenaDaVitoria(faixa, null)
  const [zappy, rostos, vitoria] = await Promise.all([
    lerTodos(
      {
        happy: '/zappy/happy.webp',
        speaking: '/zappy/speaking.webp',
        thinking: '/zappy/thinking.webp',
        celebrating: '/zappy/celebrating.webp',
      },
      ler,
      signal,
    ),
    lerTodos({ helena: arteDaFamilia('rosto-helena', faixa) }, ler, signal),
    lerTodos(
      'pronta' in cena ? { pronta: cena.pronta } : { dede: cena.dede, debinha: cena.debinha },
      ler,
      signal,
    ),
  ])
  const helena = rostos.helena
  if ('pronta' in cena) return { zappy, helena, cena: vitoria }
  return {
    zappy,
    // Deixar as duas referências à mesma arte juntas na janela de 32 KiB do gzip.
    // Assim o pacote do mapa conserva as duas chaves e transmite a imagem uma única vez.
    cena: { zappy: zappy.celebrating, ...vitoria },
    helena,
  }
}
export type ImagensDaMoldura = Awaited<ReturnType<typeof imagensDaMoldura>>
