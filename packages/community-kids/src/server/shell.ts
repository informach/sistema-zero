import 'server-only'
import { composeShell } from '@sistemazero/member-shell'
import { shell as context } from './shell-context'

export const shell = composeShell(context)
