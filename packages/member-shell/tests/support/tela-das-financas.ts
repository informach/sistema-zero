export const liso = (texto: string | null | undefined) => (texto ?? '').replace(/\s+/g, ' ').trim()

/** O que os testes leem na tela dos jogos de Educação financeira: o balão, o recado e o exemplo. */
export function lerTela(raiz: ShadowRoot | null) {
  const texto = (seletor: string) => liso(raiz?.querySelector(seletor)?.textContent)
  const recado = () => ({
    tipo: raiz?.querySelector('.kz-balao [data-resposta]')?.getAttribute('data-resposta') ?? '',
    texto: texto('.kz-balao [role="status"]'),
  })
  return {
    texto,
    recado,
    /** A parte feita, a pergunta de agora e o recado. */
    balao: () => texto('.kz-balao'),
    /** "Exemplo, passo 2 de 4" vira [2, 4]. */
    passo: () =>
      [...texto('.kz-palco').matchAll(/Exemplo, passo (\d+) de (\d+)/g)].flatMap(
        ([, passo, total]) => [Number(passo), Number(total)],
      ),
    temVerDeNovo: () => !!raiz?.querySelector('[data-do="againDemo"]'),
  }
}

/** Na primeira vez no jogo a abertura vem antes: o "Vamos!" dela leva à rodada. */
export function passarAbertura(raiz: ShadowRoot | null) {
  if (raiz?.querySelector('.kz-telinha'))
    raiz.querySelector<HTMLElement>('[data-do="endDemo"]')?.click()
}
