import { describe, expect, test } from 'bun:test'
import { linhasVisiveis, listarFontes, varrerCopy } from './helpers/copy-scan'

/**
 * A tela do produto bloqueado prometia "fica tudo liberado" com a assinatura (20/10/2026). Era falso:
 * na Comunidade as ferramentas chegam com a faixa etária. Este guarda reprova a promessa em qualquer
 * texto de tela do app.
 */
const PROMESSA = /tudo liberado/i

describe('nenhuma tela promete "tudo liberado"', () => {
  test('o src/ não tem a frase fora de comentário', () => {
    // Anti-vácuo: guarda que não lê nada aprova tudo.
    expect(listarFontes().length).toBeGreaterThan(100)
    expect(varrerCopy((texto) => PROMESSA.test(texto))).toEqual([])
  })

  test('o detector pega a frase e ignora comentário', () => {
    const achar = (fonte: string) => linhasVisiveis(fonte).filter((l) => PROMESSA.test(l.texto))
    expect(achar('<p>Assim que você entrar, fica tudo liberado pra você</p>')).toHaveLength(1)
    expect(achar("const t = 'Tudo liberado'")).toHaveLength(1)
    expect(achar('// a tela antiga dizia "tudo liberado"')).toEqual([])
  })
})
