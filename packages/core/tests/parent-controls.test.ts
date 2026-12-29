import { describe, expect, test } from 'bun:test'
import {
  applyParentControlsPatch,
  DEFAULT_PARENT_CONTROLS,
  isParentDailyLimit,
  PINTA_PAPER_SIZES,
  parentAllowsRecordedVoices,
  parentPintaPaperSize,
  parentRankingShown,
  parentShowsStreak,
  parseParentControlsPatch,
  pintaPaperSizePixels,
} from '../src/parent-controls'

describe('chaves dos pais', () => {
  test('o padrão reproduz a plataforma de antes: tudo ligado e sem limite', () => {
    expect(DEFAULT_PARENT_CONTROLS).toEqual({
      aiChat: true,
      streak: true,
      clube: true,
      // Trilhas por faixa (G1): o ranking segue o padrão da faixa até os pais escolherem.
      ranking: null,
      dailyLimitMinutes: null,
      limitWarning: true,
      // E6: o "Feita antes" da escola nasce desligado (compartilhar é escolha da família).
      shareJourneyCompletionsWithSchool: false,
      // Oficinas ao vivo: voz e chat ligados, como antes.
      liveVoice: true,
      liveChat: true,
      // Trilhas por faixa (U2): as falas gravadas da Cena Viva nascem desligadas.
      recordedVoices: false,
      multiplayerParticipate: false,
      multiplayerHost: false,
      // Criações na área do responsável (16/12/2026): a folha nova do Pinta é a média de sempre.
      pintaPaperSize: 'media',
    })
    expect(Object.isFrozen(DEFAULT_PARENT_CONTROLS)).toBe(true)
  })

  test('limite por dia de 15 em 15 minutos, até 12 horas, ou sem limite', () => {
    for (const ok of [null, 15, 60, 90, 720]) expect(isParentDailyLimit(ok)).toBe(true)
    for (const ruim of [0, 10, 14, 61, 735, 1.5, -15, '60', undefined])
      expect(isParentDailyLimit(ruim)).toBe(false)
  })

  test('o pedido aceita só chaves conhecidas com o tipo certo', () => {
    expect(parseParentControlsPatch({ aiChat: false })).toEqual({ aiChat: false })
    expect(parseParentControlsPatch({ dailyLimitMinutes: 60, limitWarning: false })).toEqual({
      dailyLimitMinutes: 60,
      limitWarning: false,
    })
    expect(parseParentControlsPatch({ dailyLimitMinutes: null })).toEqual({
      dailyLimitMinutes: null,
    })
    expect(parseParentControlsPatch({ shareJourneyCompletionsWithSchool: true })).toEqual({
      shareJourneyCompletionsWithSchool: true,
    })
    expect(parseParentControlsPatch({ shareJourneyCompletionsWithSchool: 'sim' })).toBeNull()
    for (const ruim of [
      null,
      [],
      {},
      'aiChat',
      { aiChat: 'false' },
      { aiChat: false, outra: true },
      { dailyLimitMinutes: 61 },
    ])
      expect(parseParentControlsPatch(ruim)).toBeNull()
  })

  test('a sequência só some com a chave desligada; sem o campo, segue aparecendo', () => {
    expect(parentShowsStreak({ parentControls: { streak: false } })).toBe(false)
    expect(parentShowsStreak({ parentControls: { streak: true } })).toBe(true)
    expect(parentShowsStreak({ parentControls: {} })).toBe(true)
    expect(parentShowsStreak({})).toBe(true)
    expect(parentShowsStreak(null)).toBe(true)
    expect(parentShowsStreak(undefined)).toBe(true)
  })

  test('o gravador das falas só aparece com a chave ligada; sem o campo, fica desligado', () => {
    expect(parentAllowsRecordedVoices({ parentControls: { recordedVoices: true } })).toBe(true)
    expect(parentAllowsRecordedVoices({ parentControls: { recordedVoices: false } })).toBe(false)
    expect(parentAllowsRecordedVoices({ parentControls: {} })).toBe(false)
    expect(parentAllowsRecordedVoices({ parentControls: DEFAULT_PARENT_CONTROLS })).toBe(false)
    expect(parentAllowsRecordedVoices({})).toBe(false)
    expect(parentAllowsRecordedVoices(null)).toBe(false)
    expect(parentAllowsRecordedVoices(undefined)).toBe(false)
  })

  test('aplicar o pedido muda só o que veio', () => {
    expect(applyParentControlsPatch(DEFAULT_PARENT_CONTROLS, { aiChat: false })).toEqual({
      ...DEFAULT_PARENT_CONTROLS,
      aiChat: false,
    })
  })
})

describe('o ranking pela faixa (trilhas por faixa, G1)', () => {
  test('sem escolha dos pais: desligado na Faísca e sem faixa; ligado nas outras faixas', () => {
    expect(parentRankingShown(DEFAULT_PARENT_CONTROLS, 'faisca')).toBe(false)
    expect(parentRankingShown(null, null)).toBe(false)
    expect(parentRankingShown(null, 'explorador')).toBe(true)
    expect(parentRankingShown({ ranking: null }, 'realizador')).toBe(true)
  })

  test('a escolha dos pais vale nos dois sentidos, e `null` volta ao padrão', () => {
    expect(parentRankingShown({ ranking: true }, 'faisca')).toBe(true)
    expect(parentRankingShown({ ranking: false }, 'inventor')).toBe(false)
    expect(parseParentControlsPatch({ ranking: null })).toEqual({ ranking: null })
    expect(parseParentControlsPatch({ ranking: 'sim' })).toBeNull()
  })
})

describe('o tamanho da folha nova do Pinta (Criações, 16/12/2026)', () => {
  test('três tamanhos; a média é a folha de sempre e a grande é a outra folha pronta do Pinta', () => {
    expect(PINTA_PAPER_SIZES).toEqual(['pequena', 'media', 'grande'])
    expect(pintaPaperSizePixels('pequena')).toEqual({ width: 320, height: 240 })
    expect(pintaPaperSizePixels('media')).toEqual({ width: 480, height: 360 })
    expect(pintaPaperSizePixels('grande')).toEqual({ width: 960, height: 540 })
    // Tamanho ausente ou fora da régua vale a média.
    expect(pintaPaperSizePixels(undefined)).toEqual({ width: 480, height: 360 })
    expect(pintaPaperSizePixels('enorme' as never)).toEqual({ width: 480, height: 360 })
  })

  test('o pedido aceita só os três nomes; members antigo (sem o campo) lê a média', () => {
    expect(parseParentControlsPatch({ pintaPaperSize: 'grande' })).toEqual({
      pintaPaperSize: 'grande',
    })
    for (const ruim of ['enorme', 'Média', null, 480]) {
      expect(parseParentControlsPatch({ pintaPaperSize: ruim })).toBeNull()
    }
    expect(parentPintaPaperSize({ pintaPaperSize: 'pequena' })).toBe('pequena')
    expect(parentPintaPaperSize({})).toBe('media')
    expect(parentPintaPaperSize({ pintaPaperSize: 'xx' })).toBe('media')
    expect(parentPintaPaperSize(null)).toBe('media')
  })
})
