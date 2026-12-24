import { describe, expect, test } from 'bun:test'
import { MORADA_CATALOG } from '@sistemazero/core/morada'
import {
  coresQueMudam,
  fraseDoQuarto,
  nomeDaPeca,
} from '../src/components/cosmetics/room/quarto-explorador-textos'
import { nextRoomTurn, ROOM_TURN } from '../src/components/cosmetics/room/room-zoom'
import { AVATAR_TABS } from '../src/lib/avatar-pack'
import {
  GRUPOS_DO_PERSONAGEM,
  grupoDaParte,
  PARTES_DO_PERSONAGEM,
} from '../src/lib/personagem-explorador'

describe('personagem do Explorador', () => {
  test('toda parte da loja está em um grupo só e tem nome e convite', () => {
    const partes = GRUPOS_DO_PERSONAGEM.flatMap((g) => g.partes)
    expect([...partes].sort()).toEqual(AVATAR_TABS.map((t) => t.id).sort())
    for (const { id } of AVATAR_TABS) {
      expect(GRUPOS_DO_PERSONAGEM.find((g) => g.id === grupoDaParte(id))?.partes).toContain(id)
      expect(PARTES_DO_PERSONAGEM[id].convite).toMatch(/^Escolha /)
    }
  })
})

describe('quarto do Explorador', () => {
  test('o motivo do editor vira a frase da faixa', () => {
    expect(fraseDoQuarto('Ocupa o lugar de cama.')).toBe('Aqui não cabe. No lugar já tem: cama.')
    expect(fraseDoQuarto('Encosta em mesa.')).toBe('Aqui não cabe. No lugar já tem: mesa.')
    expect(fraseDoQuarto('Um recado novo.')).toBe('Um recado novo.')
  })
  test('o nome da peça sai sem as marcas do catálogo', () => {
    expect(nomeDaPeca('Armário turquesa (pacote)')).toBe('Armário turquesa')
    expect(nomeDaPeca('Sofá (verde, pacote)')).toBe('Sofá (verde)')
    expect(nomeDaPeca('Armário (verde_agua)')).toBe('Armário (verde agua)')
    for (const { label } of Object.values(MORADA_CATALOG.pieces))
      expect(nomeDaPeca(label)).not.toMatch(/_|\(\)|pacote\)/)
  })
  test('pintar muda a família da primeira cor viva e deixa a madeira', () => {
    expect(coresQueMudam(['madeira_clara', 'rosa_bebe', 'rosa_claro', 'azul'])).toEqual([
      'rosa_bebe',
      'rosa_claro',
    ])
    expect(coresQueMudam(['madeira', 'branco'])).toEqual(['branco'])
    expect(coresQueMudam(['madeira', 'metal'])).toEqual([])
    // Em todo o catálogo, a cor que muda é sempre uma das cores da própria peça.
    for (const { colors } of Object.values(MORADA_CATALOG.pieces))
      for (const cor of coresQueMudam(colors)) expect(colors).toContain(cor)
  })
  test('girar passa pelos três ângulos e volta ao meio', () => {
    const meio = Math.PI / 4
    const direita = nextRoomTurn(meio)
    const esquerda = nextRoomTurn(direita)
    expect(direita).toBeCloseTo(meio + ROOM_TURN)
    expect(esquerda).toBeCloseTo(meio - ROOM_TURN)
    expect(nextRoomTurn(esquerda)).toBeCloseTo(meio)
    // De um ângulo solto, sai do ponto mais perto.
    expect(nextRoomTurn(meio + 0.4)).toBeCloseTo(meio - ROOM_TURN)
  })
})
