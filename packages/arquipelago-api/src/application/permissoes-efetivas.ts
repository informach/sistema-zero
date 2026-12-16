import {
  PERMISSOES_PADRAO,
  type PermissoesDaFamilia,
  permissoesDaCrianca,
} from '@sistemazero/arquipelago-contracts'
import type { RepositorioDaFamilia } from '../domain/familia.port'

/**
 * As permissões que valem para cada criança (16/12/2026, Mesa da família, lote 3): a escolha dela
 * ou, sem uma, a da família (e, sem nada gravado, `PERMISSOES_PADRAO`). Toda conferência de visita
 * e de foto passa por aqui, nunca pela regra da família sozinha.
 */
export type LeitorDePermissoes = Pick<
  RepositorioDaFamilia,
  'lerPermissoes' | 'lerPermissoesDasCriancas'
>

/** O que vale para cada um dos `perfis` desta conta (duas leituras, qualquer quantidade). */
export async function permissoesEfetivas(
  repo: LeitorDePermissoes,
  contaId: string,
  perfis: readonly string[],
): Promise<Map<string, PermissoesDaFamilia>> {
  const unicos = [...new Set(perfis)]
  const [familia, porCrianca] = await Promise.all([
    repo.lerPermissoes(contaId),
    unicos.length ? repo.lerPermissoesDasCriancas(contaId, unicos) : [],
  ])
  const todas = { ...(familia ?? PERMISSOES_PADRAO), porCrianca }
  return new Map(unicos.map((id) => [id, permissoesDaCrianca(todas, id)]))
}

/** O que vale para UMA criança desta conta. */
export async function permissoesDe(
  repo: LeitorDePermissoes,
  contaId: string,
  perfilId: string,
): Promise<PermissoesDaFamilia> {
  return (
    (await permissoesEfetivas(repo, contaId, [perfilId])).get(perfilId) ?? {
      ...PERMISSOES_PADRAO,
    }
  )
}

/**
 * Para o que é da conta inteira (aceitar o convite de outra família, a situação do cartão dos
 * responsáveis): ligado se a família liga ou se alguma criança com escolha própria liga. Cada
 * criança ainda é conferida por si quando ela visita ou é visitada.
 */
export async function algumaCriancaLiga(
  repo: LeitorDePermissoes,
  contaId: string,
  chave: keyof PermissoesDaFamilia,
): Promise<boolean> {
  const [familia, porCrianca] = await Promise.all([
    repo.lerPermissoes(contaId),
    repo.lerPermissoesDasCriancas(contaId),
  ])
  return (familia ?? PERMISSOES_PADRAO)[chave] || porCrianca.some((c) => c[chave])
}
