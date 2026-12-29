import type { CreativeToolId } from '@sistemazero/core/journey'

/** As ferramentas que guardam criações na conta: as que aparecem em Minhas criações. */
export type FerramentaComCriacoes = CreativeToolId | 'sonora'

/** As seis entradas de Criar. Os arquivos do Meu Computador ficam só no aparelho. */
export type FerramentaDoCriar = FerramentaComCriacoes | 'meu-computador'

/**
 * As ferramentas com índice de criações na conta: o nome na rota do índice e o endereço que abre uma
 * criação. As ideias do Pensa têm leitura própria.
 */
export const COM_INDICE_NA_CONTA = [
  { id: 'estudio-completo', rota: 'studio', nome: 'Estúdio', abre: '/estudio?projeto=' },
  { id: 'pinta', rota: 'pinta', nome: 'Pinta', abre: '/pinta?desenho=' },
  { id: 'molda', rota: 'molda', nome: 'Molda', abre: '/molda?criacao=' },
  { id: 'sonora', rota: 'sonora', nome: 'Sonora', abre: '/sonora?musica=' },
] as const
export type RotaDoIndice = (typeof COM_INDICE_NA_CONTA)[number]['rota']
