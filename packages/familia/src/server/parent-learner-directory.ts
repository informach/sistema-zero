import 'server-only'
import { createParentLearnerDirectoryReader } from '@sistemazero/member-shell/server/parent-learner-directory'
import { shell } from './shell'

const directory = createParentLearnerDirectoryReader({
  session: shell.session,
  gateway: shell.gateway,
})
export const readParentLearnerDirectory = directory.list
export const readParentLearner = directory.read
