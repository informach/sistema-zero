/** O que o Zappy está respondendo agora, no balão do jogo. */
export const respostaNoBalao = (raiz: Element) =>
  raiz.querySelector('.kz-jogo__corpo > .kz-balao [role="status"]')?.textContent ?? ''

/**
 * No celular a tela inteira rola e o botão do pé responde num balão que ficou lá em cima. Aqui ele
 * volta à vista. No computador e no tablet ele já está, e nada se move.
 */
export function mostrarBalao(raiz: Element) {
  raiz
    .querySelector('.kz-jogo__corpo > .kz-balao > .kz-balao__caixa')
    ?.scrollIntoView?.({ block: 'nearest' })
}
