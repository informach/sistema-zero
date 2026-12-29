import { describe, expect, test } from 'bun:test'
import {
  type AuthorizedSessionOpening,
  exportLauncherSource,
  OFFICIAL_PLAY_ORIGINS,
  officialPlayTarget,
} from '../src/export-launcher'

const PLAY_ID = '0b9a2f4e-1c3d-4e5f-8a7b-6c5d4e3f2a1b'

/** O texto do lançador como a cópia exportada o roda: um script clássico, sem nada importado. */
function launcher(): (target: unknown, win: unknown) => AuthorizedSessionOpening {
  return new Function(`${exportLauncherSource()}\nreturn openAuthorizedSession;`)()
}

function windowThatOpens(result: 'window' | 'blocked' | 'throws') {
  const calls: { url: string; target: string }[] = []
  const opened = { opener: 'a cópia' as unknown }
  return {
    calls,
    opened,
    win: {
      open(url: string, target: string) {
        calls.push({ url, target })
        if (result === 'throws') throw new Error('bloqueado pela política do quadro')
        return result === 'window' ? opened : null
      },
    },
  }
}

describe('o endereço do player oficial', () => {
  test('origem fora da lista, com caminho, porta ou http não vira endereço', () => {
    for (const origin of [
      'https://exemplo.github.io',
      'https://kids.sistemazero.com.br/',
      'https://kids.sistemazero.com.br:8443',
      'http://kids.sistemazero.com.br',
      'https://kids.sistemazero.com.br.exemplo.com',
      'http://localhost:3008',
      'null',
      '*',
    ])
      expect(officialPlayTarget(origin, PLAY_ID)).toBeNull()
  })

  test('id que não é de publicação não vira endereço', () => {
    for (const playId of ['', '../admin', `${PLAY_ID}?sala=1`, PLAY_ID.toUpperCase(), 7])
      expect(officialPlayTarget('https://kids.sistemazero.com.br', playId)).toBeNull()
  })

  test('as quatro origens oficiais dão o caminho exato do player', () => {
    expect(OFFICIAL_PLAY_ORIGINS).toHaveLength(4)
    for (const origin of OFFICIAL_PLAY_ORIGINS) {
      const target = officialPlayTarget(origin, PLAY_ID)
      expect(target).toEqual({ origin, playId: PLAY_ID, url: `${origin}/jogar/${PLAY_ID}` })
      expect(Object.isFrozen(target)).toBe(true)
    }
  })
})

describe('openAuthorizedSession na cópia exportada', () => {
  test('endereço gravado fora das origens oficiais é recusado sem abrir janela', () => {
    const open = launcher()
    for (const target of [
      null,
      'https://kids.sistemazero.com.br/jogar/x',
      {
        origin: 'https://exemplo.github.io',
        playId: PLAY_ID,
        url: `https://exemplo.github.io/jogar/${PLAY_ID}`,
      },
      // A URL não confere com a origem e o id: um callback trocado no arquivo não passa.
      {
        origin: 'https://kids.sistemazero.com.br',
        playId: PLAY_ID,
        url: `https://exemplo.github.io/jogar/${PLAY_ID}`,
      },
      {
        origin: 'https://kids.sistemazero.com.br',
        playId: PLAY_ID,
        url: `https://kids.sistemazero.com.br/jogar/${PLAY_ID}?volta=https://exemplo.github.io`,
      },
    ]) {
      const fake = windowThatOpens('window')
      expect(open(target, fake.win)).toBe('refused')
      expect(fake.calls).toHaveLength(0)
    }
  })

  test('janela bloqueada (ou quadro sem pop-up) é dita, sem tentar outra coisa', () => {
    const open = launcher()
    const target = officialPlayTarget('https://kids.sistemazero.com.br', PLAY_ID)
    for (const result of ['blocked', 'throws'] as const) {
      const fake = windowThatOpens(result)
      expect(open(target, fake.win)).toBe('popup-blocked')
      expect(fake.calls).toEqual([{ url: target!.url, target: '_blank' }])
    }
  })

  test('abre só o player oficial e corta o opener da janela nova', () => {
    const open = launcher()
    const target = officialPlayTarget('https://comunidade.sistemazero.com.br', PLAY_ID)
    const fake = windowThatOpens('window')
    expect(open(target, fake.win)).toBe('opened')
    expect(fake.calls).toEqual([
      { url: `https://comunidade.sistemazero.com.br/jogar/${PLAY_ID}`, target: '_blank' },
    ])
    expect(fake.opened.opener).toBeNull()
  })

  test('o texto do lançador não tem rede, mensagens nem import', () => {
    const source = exportLauncherSource()
    for (const forbidden of [
      'fetch',
      'WebSocket',
      'XMLHttpRequest',
      'EventSource',
      'sendBeacon',
      'postMessage',
      'addEventListener',
      'import',
      'eval',
    ])
      expect(source.includes(forbidden)).toBe(false)
  })
})
