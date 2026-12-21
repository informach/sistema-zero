import 'server-only'
import { createParentLearnerDirectoryReader } from '@sistemazero/member-shell/server/parent-learner-directory'
import { cache } from 'react'
import { shell } from './shell-context'

const directory = createParentLearnerDirectoryReader({
  session: shell.session,
  gateway: shell.gateway,
})
// Uma leitura por requisição: o layout (o menu com ou sem Minha família) e a página leem o mesmo.
export const readParentLearnerDirectory = cache(directory.list)
export const readParentLearner = directory.read
