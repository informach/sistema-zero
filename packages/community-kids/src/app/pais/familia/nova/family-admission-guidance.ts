/** Orientação de acesso, sem confundir regularização com falta de vaga. */
export function familyAdmissionGuidance(failureCode: string | null) {
  switch (failureCode) {
    case 'PROFILE_CAPACITY_FULL':
      return {
        canChooseSource: true,
        message:
          'A fonte escolhida está sem vaga. Atualize os acessos: se uma vaga foi liberada, você pode tentar a mesma fonte novamente ou escolher outra.',
      }
    case 'PROFILE_SOURCE_UNAVAILABLE':
    case 'PROFILE_RESERVATION_CONFLICT':
      return {
        canChooseSource: true,
        message:
          'O acesso escolhido mudou ou não está disponível. Atualize os acessos e escolha a fonte que deseja usar.',
      }
    case 'MEMBERS_UNAVAILABLE':
      return {
        canChooseSource: true,
        message:
          'Não foi possível preparar o acesso agora. O perfil foi mantido; atualize os acessos e tente novamente.',
      }
    case 'RESPONSIBILITY_REQUIRED':
      return {
        canChooseSource: false,
        message:
          'Precisamos regularizar a responsabilidade pela criança antes de continuar. Fale com a equipe pela Ajuda; trocar de acesso não resolve essa pendência.',
      }
    case 'AGE_REGULARIZATION_REQUIRED':
      return {
        canChooseSource: false,
        message:
          'Precisamos regularizar a declaração de idade antes de continuar. Fale com a equipe pela Ajuda; o perfil foi mantido.',
      }
    case 'JOURNEY_NOT_READY':
      return {
        canChooseSource: false,
        message:
          'A Jornada ainda precisa de um ajuste da equipe para preparar este acesso. O perfil foi mantido; fale com a equipe pela Ajuda.',
      }
    case 'LEARNER_PROFILE_CONFLICT':
    case 'PROFILE_CUSTODY_CHANGED':
      return {
        canChooseSource: false,
        message:
          'Os vínculos deste perfil precisam ser conferidos antes de continuar. Fale com a equipe pela Ajuda; não é necessário cadastrar outra criança.',
      }
    default:
      return {
        canChooseSource: false,
        message:
          'Não conseguimos concluir a preparação do acesso. O perfil foi mantido; fale com a equipe pela Ajuda para conferir a pendência.',
      }
  }
}
