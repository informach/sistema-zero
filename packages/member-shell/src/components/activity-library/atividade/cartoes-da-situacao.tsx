import type { FiguraDaPergunta } from '@sistemazero/core/activity-games'
import type { ActivityInteractionFigure } from '@sistemazero/core/activity-interactions'
import { FiguraPergunta } from '../games/explorador/pergunta-arte'

// Vocabulário visual dos cartões antigos. Só há rótulos públicos, sem respostas ou posições.
const desenhos = new Map<string, FiguraDaPergunta>([
  ['Fazer um buraco', 'buraco'],
  ['Fazer outro buraco', 'buraco'],
  ['Colocar a semente', 'semente'],
  ['Cobrir com terra', 'terra'],
  ['Palma', 'palma'],
  ['Bater palma', 'palma'],
  ['Pé', 'pe'],
  ['Bater o pé', 'pe'],
  ['Girar', 'girar'],
  ['Visor aceso', 'robo-aceso'],
  ['Botão de desligar', 'dedo-no-botao'],
  ['Visor apagado', 'robo-apagado'],
  ['O brinquedo ficou desligado', 'robo-apagado'],
  ['O brinquedo virou outro', 'carrinho'],
  ['O botão desapareceu', 'robo-sem-botao'],
  ['Sino na tela', 'sino-na-tela'],
  ['Toque ou tecla marcada', 'tecla-estrela'],
  ['Balançar a mesa', 'mesa'],
  ['Esperar o sino sozinho', 'esperar'],
  ['Apertar a tecla marcada', 'tecla-estrela'],
  ['Foto em grupo', 'foto'],
  ['Pedido: guardar a foto', 'album'],
  ['Mostrar a foto mesmo assim', 'mural'],
  ['Respeitar o pedido e guardar a foto', 'album'],
  ['Pedir a outra pessoa que mostre', 'mostrar'],
  ['Olhos cansados', 'olhos-cansados'],
  ['Hora de escolher', 'esperar'],
  ['Fazer uma pausa e olhar para longe', 'janela'],
  ['Chegar ainda mais perto', 'perto-da-tela'],
  ['Aumentar a luz da tela e continuar', 'luz-da-tela'],
])

export function desenhoDaCarta(texto: string) {
  const nome = desenhos.get(texto)
  return nome ? <FiguraPergunta nome={nome} lado={100} /> : null
}

/** Só a pilha de cartões da primeira edição. Não reinterpretar diagramas ou figuras com relações espaciais. */
export function cartoesDaSituacao(figura: ActivityInteractionFigure | null | undefined) {
  if (figura?.kind !== 'illustration' || figura.title !== 'Cartões da situação') return null
  const itens: string[] = []
  let fim = 0
  for (let i = 0; i < figura.elements.length; i += 2) {
    const caixa = figura.elements[i]
    const palavra = figura.elements[i + 1]
    if (caixa?.shape !== 'rect' || !caixa.outline || palavra?.shape !== 'text') return null
    const [x, y] = caixa.origin
    const [px, py] = palavra.origin
    if (y < fim || px < x || px > x + caixa.width || py < y || py > y + caixa.height) return null
    if (palavra.text !== '?' && !desenhos.has(palavra.text)) return null
    itens.push(palavra.text)
    fim = y + caixa.height
  }
  return itens.length ? itens : null
}

export function SequenciaIlustrada({ itens, descricao }: { itens: string[]; descricao: string }) {
  return (
    <figure className="kz-sequencia-ilustrada">
      <figcaption className="sr-only">{descricao}</figcaption>
      <ol aria-hidden="true" data-longa={itens.length > 3 || undefined}>
        {itens.map((texto, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição distingue os passos repetidos da sequência
          <li key={i} data-falta={texto === '?' || undefined}>
            {desenhoDaCarta(texto)}
            <span>{texto}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
