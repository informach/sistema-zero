import { expect, test } from 'bun:test'
import { treinos } from '@sistemazero/core/activity-games/simulador'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  marks,
  nextKey,
  nomeTecla,
  rows,
  TecladoDoPc,
  virtualKey,
} from '../../src/kids/computador/teclado'

test('as dicas do teclado permitem completar as 84 rodadas, inclusive acentos e símbolos', () => {
  let rodadas = 0
  for (const [faixa, missoes] of Object.entries(treinos)) {
    expect(missoes.length).toBe(4)
    for (const { lines } of missoes) {
      expect(lines.length).toBe(3)
      for (const frase of lines) {
        rodadas++
        if (faixa === 'faisca') expect(frase).toMatch(/^[aeiou123]+$/)
        let digitada = ''
        for (const letra of frase) {
          let acento = '',
            shift = false
          for (let i = 0; i < 4; i++) {
            const [tecla, dedo] = nextKey(letra, acento, shift, false)
            expect(rows.flat().some(([k, f]) => k === tecla && f === dedo)).toBe(true)
            if (tecla === 'Shift') {
              shift = !shift
              continue
            }
            const c = virtualKey(tecla, shift, false)
            shift = false
            if (marks[c]) {
              acento = c
              continue
            }
            digitada += (c + (marks[acento] ?? '')).normalize('NFC')
            break
          }
        }
        expect(digitada).toBe(frase)
      }
    }
  }
  expect(rodadas).toBe(84)
})
test('a mão oposta faz a maiúscula e a cedilha usa a tecla própria', () => {
  expect(nextKey('A', '', false, false)).toEqual(['Shift', 9])
  expect(nextKey('J', '', false, false)).toEqual(['Shift', 0])
  expect(nextKey('ç', '', false, false)).toEqual(['ç', 9])
  expect(nextKey(' ', '', false, false)).toEqual([' ', 5])
  expect(virtualKey('a', true, true)).toBe('a')
})
test('o teclado da Faísca só mostra as vogais ou os três números da vez', () => {
  for (const [alvo, n] of [...Array.from('aeiou', (c) => [c, 5] as const), ['2', 3]] as const) {
    const tela = renderToStaticMarkup(
      <TecladoDoPc
        target={nextKey(alvo, '', false, false)}
        tips
        onPress={() => {}}
        shift={false}
        caps={false}
        accent=""
        flash=""
        reduzido
      />,
    )
    expect(tela.match(/<button/g)?.length).toBe(n)
    expect(tela).toContain(`data-key="${alvo}"`)
    expect(tela.match(/kz-dt-next/g)?.length).toBe(1)
  }
})

test('a orientação permite corrigir um acento antes de pressionar a letra', () => {
  expect(nextKey('ã', '´', false, false)).toEqual(['~', 9])
  expect(nextKey('ã', '~', false, false)).toEqual(['a', 0])
  expect(nextKey('f', '~', false, false)).toEqual(['Apagar', 9])
  expect(nextKey('ç', '´', false, false)).toEqual(['Apagar', 9])
})

test('o teclado ocupa uma parada de Tab, inclusive sem dicas', () => {
  for (const tips of [true, false]) {
    for (const reduzido of [true, false]) {
      const html = renderToStaticMarkup(
        <TecladoDoPc
          target={nextKey(reduzido ? 'o' : 'A', '', false, false)}
          tips={tips}
          onPress={() => {}}
          shift={false}
          caps={false}
          accent=""
          flash=""
          reduzido={reduzido}
        />,
      )
      expect(html.match(/tabindex="0"/gi)).toHaveLength(1)
      if (!reduzido) {
        expect(html).toContain('Shift esquerdo')
        expect(html).toContain('Shift direito')
      }
    }
  }
})

test('a pista mostra o símbolo da tecla após Shift, inclusive para os acentos', () => {
  for (const c of ['!', '@', '$', '%', '(', ')', ':', '?', '<', '>', '"', '^', '`']) {
    const [k] = nextKey(c, '', true, false)
    expect(nomeTecla(k, true)).toBe(c)
  }
  expect(nomeTecla(' ', false)).toBe('Espaço')
  expect(nomeTecla('a', false)).toBe('A')
})
