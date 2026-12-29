import 'server-only'
import { cache } from 'react'
import { readKidsPlatformContext } from '@/lib/platform-context-read'
import { shell } from './shell-context'

/** Cache só nesta requisição; o upstream resolve a própria identidade e nunca aceita idade do browser. */
export const getKidsPlatformContext = cache(() =>
  readKidsPlatformContext((path, options) => shell.gateway.gatewayFetchReadonly(path, options)),
)
