import { describe, expect, test } from 'bun:test'
import { publicGiftSourceName } from './index'
import { INVITER_FIRST_NAME_MAX, inviterFirstNameOf, isInviterFirstName } from './inviter-name'

describe('MP-47: o primeiro nome de quem convidou', () => {
  test('só a primeira palavra, sem os espaços das pontas', () => {
    expect(inviterFirstNameOf('Pedro Alves Souza')).toBe('Pedro')
    expect(inviterFirstNameOf('  Ana  Maria ')).toBe('Ana')
    expect(inviterFirstNameOf('José')).toBe('José')
    // NFD (e + acento combinado) vira NFC: a mesma grafia guardada e comparada.
    expect(inviterFirstNameOf('Jose\u0301 Silva')).toBe('José')
  })

  test('vazio, só espaços, outro tipo ou caractere de controle: nenhum nome', () => {
    for (const raw of ['', '   ', '\t\n', null, undefined, 42, {}, ['Pedro']])
      expect(inviterFirstNameOf(raw)).toBeNull()
    expect(inviterFirstNameOf('Pe\u0000dro')).toBeNull()
    expect(inviterFirstNameOf('Pedro\u0007')).toBeNull()
    expect(inviterFirstNameOf('\u202ePedro')).toBeNull()
    expect(inviterFirstNameOf('Pe\u200bdro')).toBeNull()
    expect(inviterFirstNameOf('Pedro\u0085')).toBeNull()
    expect(inviterFirstNameOf('\ud800Pedro')).toBeNull()
  })

  test('contato, link e identificador não são nome, nem cortados no limite', () => {
    for (const raw of [
      'ana@example.invalid',
      `${'a'.repeat(45)}@example.invalid`,
      'Ａｎａ＠ｅｘａｍｐｌｅ',
      '+5511999999999',
      'contato.example',
      'https://example.invalid',
      '00000000-0000-4000-8000-0000000000aa',
      '@perfil',
      'Ana\tSilva',
    ]) {
      expect(inviterFirstNameOf(raw)).toBeNull()
      expect(isInviterFirstName(raw)).toBe(false)
      expect(publicGiftSourceName({ kind: 'account', name: raw })).toBe('Alguém')
    }
    expect(publicGiftSourceName({ kind: 'campaign', name: 'Turma 2027' })).toBe('Turma 2027')
    for (const name of ['Ana-Clara', 'D’Ávila', "O'Neil", 'João', '李', 'कीर्ति']) {
      expect(inviterFirstNameOf(`${name} Silva`)).toBe(name)
    }
  })

  test('o nome longo é cortado sem partir um caractere', () => {
    const longo = 'a'.repeat(INVITER_FIRST_NAME_MAX + 10)
    expect(inviterFirstNameOf(longo)).toBe('a'.repeat(INVITER_FIRST_NAME_MAX))
    // 39 letras e uma bandeira (um grafema de dois pontos de código): não cabe inteira e sai inteira.
    const comEmoji = `${'b'.repeat(INVITER_FIRST_NAME_MAX - 1)}🇧🇷`
    expect(inviterFirstNameOf(comEmoji)).toBe('b'.repeat(INVITER_FIRST_NAME_MAX - 1))
    // A letra com acento combinado (dois pontos sem forma composta) também não se parte.
    const combinado = `${'c'.repeat(INVITER_FIRST_NAME_MAX - 1)}q\u0301`
    const cortado = inviterFirstNameOf(combinado)
    expect(cortado).toBe('c'.repeat(INVITER_FIRST_NAME_MAX - 1))
    expect([...(cortado ?? '')].length <= INVITER_FIRST_NAME_MAX).toBe(true)
  })

  test('isInviterFirstName aceita só a forma já aplicada', () => {
    expect(isInviterFirstName('Pedro')).toBe(true)
    expect(isInviterFirstName('Pedro Alves')).toBe(false)
    expect(isInviterFirstName(' Pedro')).toBe(false)
    expect(isInviterFirstName('')).toBe(false)
    expect(isInviterFirstName('a'.repeat(INVITER_FIRST_NAME_MAX + 1))).toBe(false)
  })
})
