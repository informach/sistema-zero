import 'server-only'
import { createParentReadRoutes } from '@sistemazero/member-shell/routes/parent-reads'
import { familyLearnersFromDirectory } from '@sistemazero/member-shell/server/family-learner-list'
import { readParentLearnerDirectory } from './parent-learner-directory'
import { shell } from './shell-context'

export const parentReads = createParentReadRoutes({
  session: shell.session,
  members: shell.members,
  familyLearnerList: familyLearnersFromDirectory(readParentLearnerDirectory),
})
