import { describe, expect, it } from 'bun:test'
import { FAISCA_STAGE_GAME_NAME, faiscaCopyName, faiscaUniqueName } from './faiscaNames'
import { faiscaPlaceNeedsRead, faiscaPlaceOfBlocksRecord } from './faiscaPlace'

describe('os nomes dos jogos da Faísca', () => {
  it('o jogo novo nasce com o nome da escolha do palco', () => {
    expect(FAISCA_STAGE_GAME_NAME['2d']).toBe('Zappy na praia')
    expect(FAISCA_STAGE_GAME_NAME['3d']).toBe('Zappy na mesa')
    expect(faiscaUniqueName('Zappy na praia', [])).toBe('Zappy na praia')
  })

  it('repetido ganha o próximo número livre, sem diferença de maiúsculas', () => {
    expect(faiscaUniqueName('Zappy na praia', ['Zappy na praia'])).toBe('Zappy na praia 2')
    expect(faiscaUniqueName('Zappy na praia', ['zappy na praia', 'Zappy na praia 2'])).toBe(
      'Zappy na praia 3',
    )
    expect(faiscaUniqueName('  Pula   com a luz ', ['Outro'])).toBe('Pula com a luz')
  })

  it('a cópia troca o número do fim, não soma "(cópia)"', () => {
    expect(faiscaCopyName('Nave', ['Nave'])).toBe('Nave 2')
    expect(faiscaCopyName('Zappy na praia 2', ['Zappy na praia', 'Zappy na praia 2'])).toBe(
      'Zappy na praia 3',
    )
  })
})

describe('o lugar do jogo (o selo do ladrilho)', () => {
  it('lê o palco dos dados da Cena Viva na partição de blocos', () => {
    expect(faiscaPlaceOfBlocksRecord({ blocksState: { szCenaViva: { palco: '2d' } } })).toBe(
      'palco',
    )
    expect(faiscaPlaceOfBlocksRecord({ blocksState: { szCenaViva: { palco: '3d' } } })).toBe('mesa')
  })

  it('sem a Cena Viva, ou com o registro torto, é "Outro jogo"', () => {
    expect(faiscaPlaceOfBlocksRecord({ blocksState: { blocks: {} } })).toBe('outro')
    expect(faiscaPlaceOfBlocksRecord(null)).toBe('outro')
    expect(faiscaPlaceOfBlocksRecord({ blocksState: 'x' })).toBe('outro')
  })

  it('Python e Pro nem são lidos', () => {
    const base = { id: 'a', name: 'a', createdAt: 0, updatedAt: 0, mode: 'blocks' as const }
    expect(faiscaPlaceNeedsRead({ ...base, programmingLanguage: 'javascript' })).toBe(true)
    expect(faiscaPlaceNeedsRead({ ...base, programmingLanguage: 'python' })).toBe(false)
    expect(faiscaPlaceNeedsRead({ ...base, programmingLanguage: 'javascript', kind: 'pro' })).toBe(
      false,
    )
  })
})
