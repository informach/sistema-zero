import { notifySessionChange } from '@sistemazero/member-shell/lib/session-fetch'
import { studyRequest } from '@sistemazero/member-shell/lib/study-request'
import { endRenovationVisits, startRenovationVisit } from './platform-renovation-visit'

export {
  CONNECTION_ERROR,
  CONNECTION_MESSAGE,
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@sistemazero/member-shell/lib/study-request'

export async function enterStudyProfile(profileId: string, destination = '/', pin?: string) {
  await studyRequest('/api/study/enter', { profileId, pin })
  startRenovationVisit(profileId)
  notifySessionChange()
  window.location.replace(destination)
}
export async function leaveStudy(destination: string, forgetProfileId?: string) {
  await studyRequest('/api/study/leave', { forgetProfileId })
  endRenovationVisits()
  notifySessionChange()
  window.location.replace(destination)
}
