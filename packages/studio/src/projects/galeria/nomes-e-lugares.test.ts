import { describe, expect, it } from 'bun:test'
import { lugarDoRegistro, temLugar } from './lugares'
import { NOME_DO_JOGO_NOVO, nomeLivre, proximoNome } from './nomes'

describe('os nomes dos jogos da Faísca', () => {
  it('o jogo novo nasce com o nome da escolha do palco', () => {
    expect(NOME_DO_JOGO_NOVO['2d']).toBe('Zappy na praia')
    expect(NOME_DO_JOGO_NOVO['3d']).toBe('Zappy na mesa')
    expect(nomeLivre('Zappy na praia', [])).toBe('Zappy na praia')
  })

  it('repetido ganha o próximo número livre, sem diferença de maiúsculas', () => {
    expect(nomeLivre('Zappy na praia', ['Zappy na praia'])).toBe('Zappy na praia 2')
    expect(nomeLivre('Zappy na praia', ['zappy na praia', 'Zappy na praia 2'])).toBe(
      'Zappy na praia 3',
    )
    expect(nomeLivre('  Pula   com a luz ', ['Outro'])).toBe('Pula com a luz')
  })

  it('a cópia troca o número do fim, não soma "(cópia)"', () => {
    expect(proximoNome('Nave', ['Nave'])).toBe('Nave 2')
    expect(proximoNome('Zappy na praia 2', ['Zappy na praia', 'Zappy na praia 2'])).toBe(
      'Zappy na praia 3',
    )
  })
})

describe('o lugar do jogo (o selo do ladrilho)', () => {
  it('lê o palco dos dados da Cena Viva na partição de blocos', () => {
    expect(lugarDoRegistro({ blocksState: { szCenaViva: { palco: '2d' } } })).toBe('palco')
    expect(lugarDoRegistro({ blocksState: { szCenaViva: { palco: '3d' } } })).toBe('mesa')
  })

  it('sem a Cena Viva, ou com o registro torto, é "Outro jogo"', () => {
    expect(lugarDoRegistro({ blocksState: { blocks: {} } })).toBe('outro')
    expect(lugarDoRegistro(null)).toBe('outro')
    expect(lugarDoRegistro({ blocksState: 'x' })).toBe('outro')
  })

  it('Python e Pro nem são lidos', () => {
    const base = { id: 'a', name: 'a', createdAt: 0, updatedAt: 0, mode: 'blocks' as const }
    expect(temLugar({ ...base, programmingLanguage: 'javascript' })).toBe(true)
    expect(temLugar({ ...base, programmingLanguage: 'python' })).toBe(false)
    expect(temLugar({ ...base, programmingLanguage: 'javascript', kind: 'pro' })).toBe(false)
  })
})
