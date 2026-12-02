import 'server-only'
import { createParentDashboardReader } from '@sistemazero/member-shell/server/parent-dashboard'
import { shell } from './shell'

export const readParentDashboard = createParentDashboardReader(shell.gateway)
