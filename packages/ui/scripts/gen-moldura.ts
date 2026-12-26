#!/usr/bin/env bun
/**
 * `bun run moldura:gen`: escreve `src/kids/moldura/gerada/` a partir das peças e do `pecas.css`.
 * Com `--conferir`, só diz o que ficou para trás e sai com erro.
 */
import { join } from 'node:path'
import { montarMoldura, PASTA_DA_MOLDURA } from './moldura'

const conferir = process.argv.includes('--conferir')
for (const [nome, texto] of Object.entries(await montarMoldura())) {
  const arquivo = Bun.file(join(PASTA_DA_MOLDURA, nome))
  if (!conferir) {
    await Bun.write(arquivo, texto)
    console.log(`${nome}: ${Math.round(texto.length / 1024)} KB`)
  } else if (!(await arquivo.exists()) || (await arquivo.text()) !== texto) {
    console.log(`${nome} está atrasado: rode \`bun run moldura:gen\` em packages/ui`)
    process.exitCode = 1
  }
}
