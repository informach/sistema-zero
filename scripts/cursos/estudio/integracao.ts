import { test } from 'bun:test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { EDISVG_APP } from '../lib/edisvg'
import { refresh } from './catalogo'

// Um checkout avulso do Sistema Zero não tem os editores privados.
// Se o repositório existe ou foi configurado, uma instalação incompleta deve falhar.
let prepared = false
export async function integrar(nome: string, carregar: () => Promise<unknown>) {
  if (process.env.EDISVG_APP === undefined && !existsSync(resolve(EDISVG_APP, '../..'))) {
    test.skip(nome + ' · integração requer o repositório irmão informach-apps', () => {})
    return
  }
  if (!prepared) {
    refresh()
    prepared = true
  }
  await carregar()
}
