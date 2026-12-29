import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'

/**
 * "Pais" não aparece na tela do Família (redesenho pelo perfil Realizador, 12/12/2026, pedido
 * dela): nem todo adulto aqui é mãe ou pai. Saber que o público é de pais é informação da equipe;
 * as telas falam com "você" e, quando há perfil de criança, de "seu filho". Os comentários do
 * código podem dizer "pais"; o texto que a pessoa lê, não.
 */
const SRC = join(import.meta.dir, '..', 'src')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(tsx|ts)$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })
}

const semComentarios = (code: string) =>
  code
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/ .*$/gm, '')

const NA_TELA = /\b(?:para|dos|aos|os|outros|Área dos|área dos)\s+[Pp]ais\b/

describe('o texto das telas do Família não chama ninguém de pai', () => {
  test('nenhum arquivo de tela diz "para pais", "dos pais" ou parecido', () => {
    const achados = files(SRC).flatMap((path) => {
      const linhas = semComentarios(readFileSync(path, 'utf8')).split('\n')
      return linhas
        .filter((linha) => NA_TELA.test(linha))
        .map((linha) => `${relative(SRC, path)}: ${linha.trim()}`)
    })
    expect(achados).toEqual([])
  }, 60_000)
})

describe('o texto do pacote que vem do core e aparece no Família', () => {
  // O cadeado (`/pacote`) mostra o quadro do core, que este varrimento de `src/` não lê: os itens
  // do pacote, o texto geral, os preços e o "à parte". Aqui, nem "pais" solto.
  test('nenhum "pais" nos itens, no texto e nos preços do quadro', () => {
    const board = FAMILY_PACKAGE_BOARD_TEXT
    const textos = [
      board.texto,
      board.aParte,
      board.anualPorMes,
      ...board.planos.flatMap((plano) => Object.values(plano).map(String)),
      ...board.itensDoPacote.flatMap((item) => [item.titulo, item.detalhe]),
    ]
    expect(board.itensDoPacote.length).toBeGreaterThan(0)
    expect(textos.filter((texto) => /\b[Pp]ais\b/.test(texto))).toEqual([])
  })
})
