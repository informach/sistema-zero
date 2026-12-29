import { createDeviceHandoffRoute } from '@/server/device-handoff'
import { kidsBaseUrl } from '@/server/kids-url'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { shell } from '@/server/shell-context'

/** "Abrir o Kids do filho": confere a guarda, fecha a sessão adulta e devolve a entrada do Kids. */
export const { POST } = createDeviceHandoffRoute({
  getSession: () => shell.session.getSession(),
  readDirectory: () => readParentLearnerDirectory(),
  endSession: async () => {
    const refresh = await shell.session.getRefreshToken()
    if (refresh && !(await shell.gateway.logoutRequest(refresh))) return false
    await shell.session.clearSessionCookies()
    return true
  },
  kidsBaseUrl,
})
