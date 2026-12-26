#!/usr/bin/env bun
/** `bun run regua:gen`: escreve `src/kids/regua.css` a partir de `src/kids/regua.ts`. */
import { join } from 'node:path'
import { reguaCss } from '../src/kids/regua-css'

await Bun.write(join(import.meta.dir, '../src/kids/regua.css'), reguaCss())
console.log('regua.css atualizado')
