/**
 * Escreve o conteúdo do computador das atividades a partir das missões de cada faixa.
 *
 *   bun docs/aulas-interativas-tecnico/computador/gerar.ts                 todas as faixas prontas
 *   bun docs/aulas-interativas-tecnico/computador/gerar.ts construtor      uma faixa
 *   … construtor --destino .cache/construtor-v1                            e as 72 aulas numa pasta nova
 *   … --conferir                                                           só diz o que ficou para trás
 *
 * As missões ficam em `docs/aulas-interativas/<faixa>/simuladores/missoes`. O resultado vai para
 * `simuladores/bibliotecas`, `simuladores/cursos` e, no Admin, para `missoes-do-computador/<faixa>.json`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { missoesDoAdmin } from './admin'
import { aulasDaFaixa } from './aulas'
import { AULAS_DA_FAIXA, bibliotecasDa, FAIXAS, type Materias, RAIZ } from './bibliotecas'
import type { Faixa, Parada } from './missao'

const conferir = process.argv.includes('--conferir')
const entrada = process.argv.slice(2).filter((x) => x !== '--conferir')
const corte = entrada.indexOf('--destino')
const destino = corte < 0 ? null : resolve(entrada[corte + 1] ?? '')
const pedidas = (corte < 0 ? entrada : entrada.slice(0, corte)) as Faixa[]
for (const f of pedidas) if (!FAIXAS.includes(f)) throw Error(`Não conheço a faixa "${f}".`)
if (destino && (existsSync(destino) || !relative(resolve(RAIZ, 'docs'), destino).startsWith('..')))
  throw Error('Escolha uma pasta nova, fora de docs.')

const escritos: string[] = []
const velhos: string[] = []
/** O arquivo no repositório diz o mesmo que as missões? O formato fica com o Biome. */
function emDia(caminho: string, dado: unknown) {
  if (!existsSync(caminho)) return false
  const texto = readFileSync(caminho, 'utf8')
  return typeof dado === 'string'
    ? texto === dado
    : isDeepStrictEqual(JSON.parse(texto), JSON.parse(JSON.stringify(dado)))
}
function salvar(caminho: string, dado: unknown) {
  if (conferir) {
    if (!emDia(caminho, dado)) velhos.push(relative(RAIZ, caminho))
    return
  }
  mkdirSync(dirname(caminho), { recursive: true })
  writeFileSync(caminho, typeof dado === 'string' ? dado : `${JSON.stringify(dado, null, 2)}\n`)
  // O texto já vem no formato final; só o dado passa pelo formatador.
  if (typeof dado !== 'string' && !relative(RAIZ, caminho).startsWith('..')) escritos.push(caminho)
}

/** As missões da faixa, ou nada quando ela ainda não tem. */
export async function missoesDa(faixa: Faixa): Promise<Materias | null> {
  const pasta = resolve(AULAS_DA_FAIXA(faixa), 'simuladores/missoes')
  if (!existsSync(resolve(pasta, 'computacao.ts'))) return null
  const [a, b, c] = await Promise.all([
    import(resolve(pasta, 'computacao.ts')) as Promise<{ COMPUTACAO: Parada[] }>,
    import(resolve(pasta, 'matematica.ts')) as Promise<{ MATEMATICA: Parada[] }>,
    import(resolve(pasta, 'financas.ts')) as Promise<{ FINANCAS: Parada[] }>,
  ])
  return [a.COMPUTACAO, b.MATEMATICA, c.FINANCAS]
}

if (import.meta.main) {
  for (const faixa of pedidas.length ? pedidas : FAIXAS) {
    const materias = await missoesDa(faixa)
    if (!materias) continue
    const lotes = bibliotecasDa(faixa, materias)
    for (const lote of lotes) {
      salvar(resolve(AULAS_DA_FAIXA(faixa), `simuladores/bibliotecas/${lote.key}.json`), lote)
      if (destino) salvar(resolve(destino, `bibliotecas/${lote.key}.json`), lote)
    }
    const dasAulas =
      faixa === 'construtor' ||
      faixa === 'inventor' ||
      faixa === 'arquiteto' ||
      faixa === 'visionario' ||
      faixa === 'realizador'
        ? aulasDaFaixa(faixa, salvar, destino)
        : []
    missoesDoAdmin(faixa, lotes, dasAulas, salvar)
    console.log(`${faixa}: ${lotes.length} lotes`)
  }
  if (velhos.length) {
    console.error(`Ficaram para trás. Rode o gerar.ts:\n${velhos.join('\n')}`)
    process.exit(1)
  }
  // Os manifestos passam pelo mesmo formatador do CI.
  const biome = resolve(RAIZ, 'node_modules/@biomejs/biome/bin/biome')
  for (let i = 0; i < escritos.length; i += 40) {
    const r = Bun.spawnSync(['node', biome, 'format', '--write', ...escritos.slice(i, i + 40)], {
      cwd: RAIZ,
      stderr: 'inherit',
    })
    if (r.exitCode) process.exit(r.exitCode)
  }
}
