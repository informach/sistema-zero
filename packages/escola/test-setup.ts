import { AsyncLocalStorage } from 'node:async_hooks'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register()
// O bootstrap do servidor do Next normalmente provê isto antes dos módulos dele. O Bun os carrega
// direto; sem isto o Next guarda o substituto que lança (mesma nota do `familia/test-setup.ts`).
if (!('AsyncLocalStorage' in globalThis)) Object.assign(globalThis, { AsyncLocalStorage })
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const { cleanup } = await import('@testing-library/react')
const { afterEach } = await import('bun:test')
afterEach(cleanup)
