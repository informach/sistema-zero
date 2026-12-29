/** As rodadas descritas no roteiro (`telas`), que o `computacao-comum/rodadas.js` desenha. */
interface Tela {
  ordem?: { fichas: string[]; certa: number[] }
  itens?: string[]
  destinos?: string[]
  certa?: number[]
  grupos?: { nome: string; opcoes: string[]; certa: number }[]
  campos?: { nome: string; certo?: number; exige?: unknown[] }[]
}

/** As respostas que a conta confere: os mesmos nomes que o jogo manda em `novas.responder`. */
export function respostasDaRodada(game: object, rodada: number) {
  const tela = (game as { telas?: Tela[] }).telas?.[rodada]
  if (!tela) return null
  const { ordem, itens, destinos, certa, grupos = [], campos = [] } = tela
  const unico = grupos.length === 1 && !campos.length ? grupos[0] : undefined
  if (unico)
    return {
      certa: 'opcao-' + (unico.certa + 1),
      opcoes: Object.fromEntries(unico.opcoes.map((t, n) => ['opcao-' + (n + 1), t])),
    }
  const resposta = ordem
    ? 'Pôr os passos na ordem que funciona no teste'
    : itens && destinos && certa
      ? certa.map((n, i) => itens[i]!.split(' · ')[0] + ': ' + destinos[n]).join('. ')
      : [
          // Um número tem um valor certo. Uma frase tem de trazer as informações pedidas.
          ...campos.map((c) => c.nome + ': ' + (c.certo ?? 'com as informações pedidas')),
          ...grupos.map((v) => v.opcoes[v.certa]!),
        ].join(' · ')
  return {
    certa: 'certa',
    opcoes: {
      outra: ordem
        ? 'Deixar um passo fora do lugar'
        : itens
          ? 'Trocar o lugar de uma ficha'
          : 'Outra combinação de respostas',
      certa: resposta,
    } as Record<string, string>,
  }
}
