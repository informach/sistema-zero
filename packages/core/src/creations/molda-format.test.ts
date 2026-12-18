import { afterEach, expect, test } from 'bun:test'
import {
  MOLDA_SCENE_FORMAT_VERSION,
  moldaDeclaredFormatVersion,
  moldaWriteFormatFloor,
} from './molda-format'
import { ARQUITETO_FORMATO, CONSTRUTOR_FORMATO, INVENTOR_FORMATO } from './named-versions'

const publicado = {
  construtor: CONSTRUTOR_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  arquiteto: ARQUITETO_FORMATO.grava,
}
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = publicado.construtor
  INVENTOR_FORMATO.grava = publicado.inventor
  ARQUITETO_FORMATO.grava = publicado.arquiteto
})
const passo = (construtor: boolean, inventor: boolean, arquiteto: boolean) => {
  CONSTRUTOR_FORMATO.grava = construtor
  INVENTOR_FORMATO.grava = inventor
  ARQUITETO_FORMATO.grava = arquiteto
}

test('o piso é o passo publicado, nunca o conteúdo', () => {
  passo(false, false, false)
  expect(moldaWriteFormatFloor()).toBe(MOLDA_SCENE_FORMAT_VERSION)
  passo(true, false, false)
  expect(moldaWriteFormatFloor()).toBe(3)
  passo(true, true, false)
  expect(moldaWriteFormatFloor()).toBe(4)
  passo(true, true, true)
  expect(moldaWriteFormatFloor()).toBe(5)
})

test('a declarada é a do JSON, sem descer do piso', () => {
  passo(false, false, false)
  expect(moldaDeclaredFormatVersion(2, 5)).toBe(2)
  expect(moldaDeclaredFormatVersion(4, 5)).toBe(4)
  passo(true, true, false)
  // Apagou as versões e o trabalho do Inventor: o JSON volta a 2, a declaração fica em 4.
  expect(moldaDeclaredFormatVersion(2, 5)).toBe(4)
  expect(moldaDeclaredFormatVersion(5, 5)).toBe(5)
  passo(true, true, true)
  expect(moldaDeclaredFormatVersion(2, 5)).toBe(5)
})

test('torto, abaixo de 2 ou acima do que quem chama lê: o piso', () => {
  passo(true, true, false)
  for (const torto of [undefined, null, '3', 2.5, 1, 0, -3, 6, Number.NaN])
    expect(moldaDeclaredFormatVersion(torto, 5)).toBe(4)
  expect(moldaDeclaredFormatVersion(5, 4)).toBe(4)
})
