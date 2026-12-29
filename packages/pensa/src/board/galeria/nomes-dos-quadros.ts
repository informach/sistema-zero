/** Os três quadros da história do Explorador, na ordem: os nomes que os grupos têm no quadro. */
export const QUADROS = [
  { id: 'comeco', nome: 'Começo', pergunta: 'Quem está e onde?', falta: 'Falta pensar no começo' },
  {
    id: 'acontece',
    nome: 'Acontece',
    pergunta: 'O que muda?',
    falta: 'Falta desenhar o que acontece',
  },
  { id: 'final', nome: 'Final', pergunta: 'Como termina?', falta: 'Falta desenhar o final' },
] as const
export type QuadroId = (typeof QUADROS)[number]['id']

/** O quadro que o título do grupo diz ser, ou `null` (a criança pode ter outros grupos). */
export function quadroDoGrupo(texto: string): QuadroId | null {
  const lido = texto.trim().toLocaleLowerCase('pt-BR')
  return QUADROS.find((quadro) => quadro.nome.toLocaleLowerCase('pt-BR') === lido)?.id ?? null
}
