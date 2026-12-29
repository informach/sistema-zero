/**
 * "Quem mais usa o que você mudou" (proposta visual do Inventor, 11/12/2026, prancha P5): o bloco
 * escolhido mexe numa variável ou numa função; as OUTRAS pilhas que usam o mesmo nome também mudam
 * de comportamento. O guia do Inventor: verificar o efeito de uma mudança nas outras partes.
 * Lido só do que está na bancada, sem mexer em nada.
 */
export interface BlocoLido {
  id: string
  type: string
  /** O campo NAME do bloco (o nome da variável ou da função), quando ele tem. */
  nome: string | null
  /** O primeiro bloco da pilha. */
  raiz: string
}

export type TipoDoNome = 'variavel' | 'funcao'

/** O bloco fala de uma variável ou de uma função pelo nome? */
export function tipoDoNome(type: string): TipoDoNome | null {
  if (/function/.test(type)) return 'funcao'
  if (/(^|_)var(_|iable|$)|variable/.test(type)) return 'variavel'
  return null
}

export interface UsoEmOutraPilha {
  nome: string
  tipo: TipoDoNome
  /** As raízes das OUTRAS pilhas que usam o nome, na ordem da bancada. */
  pilhas: string[]
}

/**
 * Os nomes que o bloco escolhido (e o que está dentro dele) usa, e as outras pilhas que usam cada
 * um. `dentro` são os ids do bloco escolhido e dos blocos dentro dele.
 */
export function quemMaisUsa(
  blocos: readonly BlocoLido[],
  dentro: ReadonlySet<string>,
): UsoEmOutraPilha[] {
  const escolhidos = blocos.filter((bloco) => dentro.has(bloco.id))
  const raizDoEscolhido = escolhidos[0]?.raiz
  const nomes = new Map<string, TipoDoNome>()
  for (const bloco of escolhidos) {
    const tipo = tipoDoNome(bloco.type)
    if (tipo && bloco.nome && !nomes.has(bloco.nome)) nomes.set(bloco.nome, tipo)
  }
  return [...nomes].map(([nome, tipo]) => {
    const pilhas: string[] = []
    for (const bloco of blocos) {
      if (bloco.raiz === raizDoEscolhido || pilhas.includes(bloco.raiz)) continue
      if (bloco.nome === nome && tipoDoNome(bloco.type) === tipo) pilhas.push(bloco.raiz)
    }
    return { nome, tipo, pilhas }
  })
}
