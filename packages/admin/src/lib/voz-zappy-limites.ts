/**
 * Os limites da voz do Zappy que o CLIENTE também precisa conhecer.
 *
 * ⚠️⚠️ Moram aqui, e não no `server/voz-zappy.ts`, porque aquele arquivo é `server-only`: o botão
 * do editor não pode importá-lo. Duplicar o número no componente foi exatamente o defeito que este
 * arquivo existe para impedir — o botão loteava de 60 em 60 contra uma rota que aceitava 24, e
 * toda aula grande respondia 400 antes de gerar uma frase sequer.
 */

/**
 * Quantas falas cabem em UM pedido, e o teto é de TEMPO, não de bom senso.
 *
 * O admin fica atrás do Cloudflare, que corta a requisição em ~100 s com um 524 (foi assim que o
 * livro 3D caiu em 07/09/2026). Com quatro sínteses em paralelo e prazo individual de 20 s, 12 falas cabem
 * em três ondas (até 60 s de síntese), deixando margem para cache e upload antes do limite.
 * O botão lotea sozinho, então este número não limita o tamanho da aula: limita o tempo de UMA
 * resposta.
 */
export const MAX_TEXTOS_POR_PEDIDO = 12

/**
 * Uma fala enviada pelo painel para a geração. A tela continua sendo a fonte editorial;
 * `speechText` é o roteiro já resolvido que realmente vai para o ElevenLabs.
 *
 * A rota recebe somente este par, nunca uma key de R2 nem uma URL: armazenamento e cache são
 * decisões do servidor.
 */
export interface FalaParaGerarVozDoZappy {
  visibleText: string
  speechText: string
}
