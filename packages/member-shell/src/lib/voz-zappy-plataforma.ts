/**
 * A voz do Zappy no "Ouvir" da PLATAFORMA do Kids (11/12/2026): os limites que o cliente e o BFF
 * dividem e a retirada do nome da criança. Fora de `server-only` para o botão conhecer os tetos
 * (duplicar o número no componente foi o defeito do botão do admin, ver `voz-zappy-limites.ts` lá).
 *
 * O desenho inteiro está em `docs/voz-do-zappy.md`, seção "A voz do Zappy na plataforma".
 */

/** Quantos textos cabem num pedido à rota (`POST /api/voz-zappy/falas`). O botão lotea acima disso. */
export const VOZ_PLATAFORMA_MAX_TEXTOS = 8

/**
 * Teto de caracteres de UMA fala (o roteiro que iria ao ElevenLabs). Acima dele a fala fica de fora
 * (`null`) e o botão lê a fala inteira na voz do navegador. Os textos da plataforma são títulos e
 * frases curtas: o teto segura o custo de um texto inesperado (uma descrição longa de curso).
 */
export const VOZ_PLATAFORMA_MAX_CARACTERES = 300

const LETRA = '[\\p{L}\\p{N}]'
const escapar = (valor: string) => valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Tira os nomes da criança do texto ANTES de ele ir ao ElevenLabs: "Oi, Lia!" vira "Oi!".
 *
 * ⚠️⚠️ Proteção do menor: o nome da criança nunca sai para um provedor externo, e o MP3 vai para o
 * bucket PÚBLICO (a key é um hash, mas o áudio é de quem tiver a URL). Sem o nome, a fala é a mesma
 * para todas as crianças, e uma geração serve a todas (o custo cai junto).
 *
 * Os nomes mais longos saem primeiro (o nome completo antes do primeiro nome), com a vírgula que os
 * acompanha. Não diferencia maiúsculas; a tela mostra o nome como ele foi cadastrado.
 */
export function semNomeDaCrianca(texto: string, nomes: readonly string[]): string {
  const lista = [...new Set(nomes.map((nome) => nome.replace(/\s+/g, ' ').trim()))]
    .filter((nome) => nome.length >= 2)
    .sort((a, b) => b.length - a.length)
  let resultado = texto
  for (const nome of lista) {
    const n = escapar(nome)
    const padrao = new RegExp(
      `,\\s*${n}(?!${LETRA})|(?<!${LETRA})${n}\\s*,\\s*|(?<!${LETRA})${n}(?!${LETRA})`,
      'giu',
    )
    resultado = resultado.replace(padrao, ' ')
  }
  if (resultado === texto) return texto
  return resultado
    .replace(/\s+([,.!?…;:])/g, '$1')
    .replace(/^[\s,;:]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\p{Ll}/u, (letra) => letra.toUpperCase())
}
