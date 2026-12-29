import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'

/** A cor do cartão de cada pessoa, na ordem em que aparecem: na entrada e em "Trocar de perfil". */
const CORES: readonly CorDeFuncao[] = ['azul', 'teal', 'roxo', 'laranja', 'rosa', 'verde']

export const corDaPessoa = (indice: number): CorDeFuncao => CORES[indice % CORES.length] ?? 'azul'
