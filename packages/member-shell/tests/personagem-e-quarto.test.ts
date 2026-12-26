import { describe, expect, test } from 'bun:test'
import { AVATAR_CATALOG } from '@sistemazero/core/avatar'
import { MORADA_CATALOG } from '@sistemazero/core/morada'
import {
  coresQueMudam,
  fraseDoQuarto,
  lugarDaPeca,
  nomeDaParte,
  nomeDaPeca,
} from '../src/components/cosmetics/room/quarto-textos'
import { nextRoomTurn, ROOM_TURN } from '../src/components/cosmetics/room/room-zoom'
import { AVATAR_TABS } from '../src/lib/avatar-pack'
import {
  fraseDoQueSaiu,
  GRUPOS_DO_PERSONAGEM,
  grupoDaParte,
  MAIS_PARTES_DA_FAISCA,
  miniaturaDaParte,
  nomeDaRoupa,
  PARTES_DO_PERSONAGEM,
  parteDaPeca,
} from '../src/lib/personagem'

describe('Meu personagem', () => {
  test('toda parte da loja está em um grupo só e tem nome e convite', () => {
    const partes = GRUPOS_DO_PERSONAGEM.flatMap((g) => g.partes)
    expect([...partes].sort()).toEqual(AVATAR_TABS.map((t) => t.id).sort())
    for (const { id } of AVATAR_TABS) {
      expect(GRUPOS_DO_PERSONAGEM.find((g) => g.id === grupoDaParte(id))?.partes).toContain(id)
      expect(PARTES_DO_PERSONAGEM[id].convite).toMatch(/^Escolha /)
      expect(PARTES_DO_PERSONAGEM[id].quer).toMatch(/^Quer .+\?$/)
      expect(PARTES_DO_PERSONAGEM[id].custa).toMatch(/ custam?$/)
    }
  })
  test('na Faísca, toda parte que não abre pela família está em "Mais partes", com figura', () => {
    const aVista = GRUPOS_DO_PERSONAGEM.filter((g) => g.id !== 'enfeite').map((g) => g.partes[0])
    const todas = [...aVista, ...MAIS_PARTES_DA_FAISCA].sort()
    expect(todas as string[]).toEqual(AVATAR_TABS.map((t) => t.id).sort())
    for (const id of MAIS_PARTES_DA_FAISCA)
      expect([id, miniaturaDaParte(id)]).toEqual([id, expect.any(String)])
    // A pele mostra uma pele, não a primeira cor da lista.
    expect(miniaturaDaParte('corpo')).toContain('pele')
  })
  test('a pergunta da compra é sobre a peça, mesmo com outra parte aberta', () => {
    const [blusa = ''] = AVATAR_CATALOG.rules.groups.camiseta?.parts ?? []
    expect(parteDaPeca({ id: blusa, kind: 'part' })).toBe('roupa_cima')
    expect(parteDaPeca({ id: 'qualquer', kind: 'set' })).toBe('fantasia')
  })
  test('o aviso das regras fala do que saiu', () => {
    expect(nomeDaRoupa({ label: 'Corpo azul' })).toBe('Azul')
    expect(fraseDoQueSaiu('Blusa rosa', ['Vestido azul'])).toBe(
      'Para usar blusa rosa, saiu vestido azul.',
    )
    expect(fraseDoQueSaiu('Capacete', ['Óculos', 'Cabelo curto'])).toBe(
      'Para usar capacete, saíram óculos e cabelo curto.',
    )
    expect(fraseDoQueSaiu('Traje', ['A', 'B', 'C'])).toBe(
      'Para usar traje, saíram 3 peças que não combinam.',
    )
  })
})

describe('Meu quarto', () => {
  test('a indicação da superfície é curta e preserva nomes desconhecidos', () => {
    expect(lugarDaPeca('Mesa de centro com prateleira (madeira e branca)')).toBe(
      'Está em cima da mesa.',
    )
    expect(lugarDaPeca('Baú')).toBe('Está em cima do baú.')
    expect(lugarDaPeca('Estante')).toBe('Está em cima da estante.')
    expect(lugarDaPeca('Caixa de estrelas')).toBe('Está em cima de caixa de estrelas.')
  })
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
  test('toda parte de peça do catálogo tem nome de gente', () => {
    expect(nomeDaParte('face_a')).toBe('Parede por dentro')
    expect(nomeDaParte('madeira_media')).toBe('Madeira média')
    const nomes = Object.values(MORADA_CATALOG.pieces).flatMap(({ colors, materials }) => [
      ...colors,
      ...materials.map(({ name }) => name),
    ])
    for (const nome of new Set(nomes)) expect(nomeDaParte(nome)).toMatch(/^\p{Lu}[^_]*$/u)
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
