import {
  type InstitutionLinkClaim,
  isInstitutionGrade,
  isInstitutionWallStaffRole,
  type WallSegment,
  wallSegmentOfGrade,
} from '@sistemazero/core/institutions'
import type { Channel, Space } from './space'

/**
 * O que um ator pode fazer no mural de uma instituição (Famílias e Escolas, lote 17, seção 3.2):
 * - `read`: ver o servidor, o canal e os posts;
 * - `interact`: comentar e reagir;
 * - `publish`: publicar um jogo (a vitrine);
 * - `moderate`: tirar do ar pelas rotas da instituição.
 */
export interface WallAccess {
  read: boolean
  interact: boolean
  publish: boolean
  moderate: boolean
}

export const NO_WALL_ACCESS: WallAccess = Object.freeze({
  read: false,
  interact: false,
  publish: false,
  moderate: false,
})

export interface InstitutionWallAccessInput {
  space: Pick<Space, 'institution'>
  /** Ausente = a decisão do servidor (sem estreitar por canal). */
  channel?: Pick<Channel, 'segment'> | null
  /** Os vínculos do token (`x-auth-institutions`), nunca do navegador. */
  links: readonly InstitutionLinkClaim[]
  /** Na clínica: o perfil está em `wall_participants` deste servidor. */
  participant: boolean
  /** Equipe interna (superadmin/admin/staff). */
  privileged: boolean
}

/**
 * O segmento do vínculo de aluno na escola, ou `null` sem ano (regra adotada 60). O
 * `wallSegmentOfGrade` LANÇA com ano ausente: o `g` é conferido aqui antes.
 */
export function studentWallSegment(link: Pick<InstitutionLinkClaim, 'g'>): WallSegment | null {
  return link.g !== undefined && isInstitutionGrade(link.g) ? wallSegmentOfGrade(link.g) : null
}

/** O vínculo de aluno do ator naquela instituição (o tipo do token precisa bater). */
export function studentWallLink(
  space: Pick<Space, 'institution'>,
  links: readonly InstitutionLinkClaim[],
): InstitutionLinkClaim | null {
  const institution = space.institution
  if (!institution) return null
  return (
    links.find(
      (link) => link.i === institution.id && link.k === institution.kind && link.r === 'aluno',
    ) ?? null
  )
}

/** O vínculo de quem cuida do mural (escola: gestão, coordenação, professor; outras: coordenação). */
export function staffWallLink(
  space: Pick<Space, 'institution'>,
  links: readonly InstitutionLinkClaim[],
): InstitutionLinkClaim | null {
  const institution = space.institution
  if (!institution) return null
  return (
    links.find(
      (link) =>
        link.i === institution.id &&
        link.k === institution.kind &&
        link.r !== 'aluno' &&
        isInstitutionWallStaffRole(institution.kind, link.r),
    ) ?? null
  )
}

/**
 * A regra do mural da instituição (seção 3.2). Função PURA: o vínculo vem do token, o
 * participante do banco (a clínica), e nada aqui consulta o `accessConfig`.
 *
 * | Quem                         | read                       | interact      | publish | moderate |
 * |------------------------------|----------------------------|---------------|---------|----------|
 * | equipe (`privileged`)        | sim                        | sim           | não     | não*     |
 * | quem cuida (vínculo de staff)| sim, todos os canais       | não           | não     | sim      |
 * | vínculo `aluno`              | aberto ou pausado (+part.) | aberto (+part)| = inter.| não      |
 * | qualquer outro               | não                        | não           | não     | não      |
 *
 * (*) a equipe modera pelas rotas `/hub/admin/*`, como sempre.
 *
 * - "Aberto" = `em_uso` e `wall_open`; "pausado" = `pausada` e `wall_open`. Encerrada ou desligada
 *   fecha para os alunos.
 * - Escola: o canal do aluno é o do segmento do ano do vínculo; sem ano, o servidor abre (o recado
 *   "falta o ano") e nenhum canal. Clínica e parceira: o canal sem segmento (`parede`).
 * - Clínica: só o perfil participante (a família autorizou).
 * - O profissional da clínica e da parceira não lê o mural (vê só as crianças que atende).
 */
export function institutionWallAccess(input: InstitutionWallAccessInput): WallAccess {
  const institution = input.space.institution
  if (!institution) return NO_WALL_ACCESS
  const channel = input.channel ?? null

  const access: WallAccess = { read: false, interact: false, publish: false, moderate: false }
  if (input.privileged) {
    access.read = true
    access.interact = true
  }
  if (staffWallLink(input.space, input.links)) {
    access.read = true
    access.moderate = true
  }

  const student = studentWallLink(input.space, input.links)
  if (student) {
    const open = institution.status === 'em_uso' && institution.open
    const paused = institution.status === 'pausada' && institution.open
    const member = institution.kind !== 'clinica' || input.participant
    let channelOk = true
    if (channel) {
      if (institution.kind === 'escola') {
        const segment = studentWallSegment(student)
        channelOk = segment !== null && channel.segment === segment
      } else {
        channelOk = channel.segment === null
      }
    }
    if ((open || paused) && member && channelOk) access.read = true
    if (open && member && channelOk) {
      access.interact = true
      access.publish = true
    }
  }
  return access
}
