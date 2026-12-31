// Shim: client do members do @sistemazero/member-shell — a vitrine deste app é `kids` (configurada no shell.ts`; o kids usa `kids`).
import { cache } from 'react'
import { filaDaLiga } from './fila-da-liga'
import { shell } from './shell-context'

export const {
  listMyCourses,
  listOwnCertificates,
  exportOwnCertificate,
  listCatalog,
  // Trilhas por faixa (U1): as trilhas de quem está na sessão e as faixas como as telas mostram.
  bandTracksReadonly,
  bandTrackReadonly,
  ageBandsReadonly,
  getSaleOfferReadonly,
  checkStudioAccessReadonly,
  checkChallengeAccessReadonly,
  checkPensaAccessReadonly,
  checkPintaAccessReadonly,
  checkMoldaAccessReadonly,
  checkCenariosAccessReadonly,
  checkCreativeToolsAccessReadonly,
  getProfileAllowanceReadonly,
  getMyCourse,
  getMyCourseReadonly,
  getLesson,
  openLessonStudio,
  resolveAttachment,
  resolveEbook,
  markLessonComplete,
  saveVideoPosition,
  saveCourseRating,
  submitQuizAttempt,
  getGamification,
  getGamificationReadonly,
  getUsageTodayReadonly,
  getStudioUnlocksReadonly,
  studioFreeOptionsReadonly,
  getChallengeReadonly,
  getAiCreditsReadonly,
  getAvatarReadonly,
  listAvatarsByProfileIdsReadonly,
  getPublicProfile,
  getRoomReadonly,
  getMissionsReadonly,
  getRanking,
  getRankingReadonly,
  listTeacherThreadsReadonly,
  getTeacherThreadsUnreadReadonly,
  // "Como fazer" (biblioteca de ajuda): só o publicado, qualquer perfil, sem progresso.
  listHelpCollectionsReadonly,
  listHelpTutorialsReadonly,
  getHelpTutorialReadonly,
} = shell.members

const consultarLiga = filaDaLiga()
// O cache do React é por requisição. A fila antecede a consulta autenticada.
export const getLeagueReadonly = cache(() => consultarLiga(() => shell.members.getLeagueReadonly()))
