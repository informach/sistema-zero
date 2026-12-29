import {
  type StudioRemixCapability,
  type StudioRemixRequirement,
  studioRemixCovered,
} from '@sistemazero/member-shell/lib/studio-tier'

/**
 * A régua do "Fazer a minha versão" no Kids: as ferramentas da criança (`StudioRemixCapability`)
 * e, para o recado, o nome da faixa em que o código (o Estúdio Pro) chega (trilhas por faixa, U1:
 * prancha GK-Mural, "Fazer a minha versão · na faixa Arquiteto").
 */
export type RemixTier = StudioRemixCapability & {
  /** A faixa em que o código chega (`tools.upcoming`); `null` se ela já tem ou se não há. */
  readonly codeBandName?: string | null
}

/** O porquê do cadeado: com a faixa quando é o código que falta; sem ela, faltam blocos dos cursos. */
export interface RemixLock {
  readonly bandName: string | null
}

export function remixLockOf(
  tier: RemixTier,
  requirement: StudioRemixRequirement,
): RemixLock | null {
  if (studioRemixCovered(tier, requirement)) return null
  // A faixa só é dita quando o código é a ÚNICA coisa que falta: com o código e ainda sem os blocos
  // (ou numa extensão que nada cobre), chegar na faixa não abriria o remix.
  const onlyCode =
    requirement.pro && !tier.pro && studioRemixCovered({ ...tier, pro: true }, requirement)
  return { bandName: onlyCode ? (tier.codeBandName ?? null) : null }
}

/** O recado do clique no botão trancado. */
export function remixLockMessage(lock: RemixLock): string {
  return lock.bandName
    ? `Esse jogo usa código, que chega na faixa ${lock.bandName}. Você pode jogar e se inspirar nele à vontade!`
    : 'Esse jogo usa ferramentas que você ainda vai conquistar nas trilhas. Você pode jogar e se inspirar nele à vontade!'
}
