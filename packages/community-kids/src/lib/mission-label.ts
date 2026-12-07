import type { MissionView } from '@/lib/types'

/** Texto da meta da missão (PT, tom kids) — derivado do goalType + alvo. */
export function missionLabel(m: Pick<MissionView, 'goalType' | 'target'>): string {
  const n = m.target
  switch (m.goalType) {
    case 'lesson_complete':
      return n === 1 ? 'Conclua 1 aula' : `Conclua ${n} aulas`
    case 'quiz_passed':
      return n === 1 ? 'Acerte 1 quiz' : `Acerte ${n} quizzes`
    case 'unit_complete':
      return n === 1 ? 'Abra o baú de um módulo' : `Abra ${n} baús`
    case 'studio_submitted':
      return n === 1 ? 'Envie um projeto' : `Envie ${n} projetos`
    case 'studio_passed':
      return n === 1 ? 'Crie 1 projeto no Estúdio' : `Crie ${n} projetos no Estúdio`
    case 'course_showcased':
      return n === 1 ? 'Publique um jogo no Mural' : `Publique ${n} jogos no Mural`
    case 'course_rated':
      return n === 1 ? 'Avalie um curso' : `Avalie ${n} cursos`
    case 'room_item_buy':
      return n === 1 ? 'Decore seu quarto' : `Ganhe ${n} itens para o quarto`
    case 'avatar_part_buy':
      return n === 1 ? 'Personalize seu avatar' : `Ganhe ${n} peças do avatar`
    case 'mural_comment':
      return n === 1 ? 'Comente no Mural' : `Comente ${n} vezes no Mural`
    case 'clube_thread':
      return n === 1 ? 'Converse no Clube' : `Converse ${n} vezes no Clube`
    // Estúdio Completo (retenção pós-cursos): publicar standalone + remix do Mural.
    case 'studio_published':
      return n === 1 ? 'Lance um jogo seu no Mural' : `Lance ${n} jogos seus no Mural`
    case 'studio_remix':
      return n === 1 ? 'Faça sua versão de um jogo do Mural' : `Faça sua versão de ${n} jogos`
    // Oficinas ao vivo (14/10/2026): só aparece para quem tem vaga numa turma.
    case 'live_encounter':
      return n === 1 ? 'Participe de um encontro ao vivo' : `Participe de ${n} encontros ao vivo`
    // Trilhas por faixa (G2).
    case 'track_item':
      return n === 1 ? 'Faça um item de uma trilha' : `Faça ${n} itens de trilhas`
    case 'challenge_bonus':
      return n === 1 ? 'Experimente um desafio' : `Experimente ${n} desafios`
    case 'track_complete':
      return n === 1 ? 'Complete uma trilha' : `Complete ${n} trilhas`
    default:
      return 'Complete a missão'
  }
}
