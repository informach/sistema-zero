import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import type { TrackRewardView } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CelebrationWatcher } from '../src/components/kids/celebration-watcher'
import type { DrawerSnapshot } from '../src/lib/tools-gain'

const PERFIL = 'perfil-1'
const toolsKey = `sz:kids:tools:${PERFIL}`
const REV_1 = 'revision-1'
const REV_2 = 'revision-2'

/** A gaveta é identificada pelo caminho INTEIRO da paleta, nunca pela folha. */
function gaveta(label: string, blockIds: string[], family = 'Jogo 2D'): DrawerSnapshot {
  return { key: `${family} › ${label}`, family, label, blockIds }
}

const sprites: DrawerSnapshot[] = [gaveta('🎮 Sprites', ['sprite:draw', 'sprite:move'])]
const spritesMaisColisoes: DrawerSnapshot[] = [
  ...sprites,
  gaveta('💥 Colisões', ['collision:touch']),
]

const restores: Array<() => void> = []

function stored(revision: string, blockIds: string[]): string {
  return JSON.stringify({ version: 2, revision, blockIds: [...blockIds].sort() })
}

function respondWith(drawers: DrawerSnapshot[], status = 200) {
  const fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ drawers }), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  )
  restores.push(() => fetchSpy.mockRestore())
  return fetchSpy
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  while (restores.length > 0) restores.pop()?.()
})

describe('CelebrationWatcher', () => {
  it('primeira carga busca uma vez, registra e NÃO comemora retroativamente', async () => {
    const fetchSpy = respondWith(sprites)
    render(<CelebrationWatcher toolsRevision={REV_1} ownsStudio={true} profileKey={PERFIL} />)

    await waitFor(() =>
      expect(localStorage.getItem(toolsKey)).toBe(stored(REV_1, sprites[0]!.blockIds)),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('revisão igual não busca payload nem comemora', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    const fetchSpy = respondWith(sprites)
    render(<CelebrationWatcher toolsRevision={REV_1} ownsStudio={true} profileKey={PERFIL} />)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('revisão nova + ids novos → festa da gaveta', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    respondWith(spritesMaisColisoes)
    render(<CelebrationWatcher toolsRevision={REV_2} ownsStudio={true} profileKey={PERFIL} />)
    expect((await screen.findByRole('dialog')).getAttribute('aria-label')).toBe(
      'Você ganhou 💥 Colisões!',
    )
  })

  it('acesso desconhecido não busca nem toca no snapshot anterior', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    const fetchSpy = respondWith([])
    render(<CelebrationWatcher toolsRevision={REV_2} ownsStudio={null} profileKey={PERFIL} />)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(localStorage.getItem(toolsKey)).toBe(stored(REV_1, sprites[0]!.blockIds))
  })

  it('sem produto não busca nem apaga uma posse anterior', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    const fetchSpy = respondWith([])
    render(<CelebrationWatcher toolsRevision={REV_2} ownsStudio={false} profileKey={PERFIL} />)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(localStorage.getItem(toolsKey)).toBe(stored(REV_1, sprites[0]!.blockIds))
  })

  it('revisão desconhecida não toca no snapshot', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    const fetchSpy = respondWith([])
    render(<CelebrationWatcher toolsRevision={null} ownsStudio={true} profileKey={PERFIL} />)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(localStorage.getItem(toolsKey)).toBe(stored(REV_1, sprites[0]!.blockIds))
  })

  it('irmãos no mesmo navegador têm snapshots independentes', async () => {
    localStorage.setItem(toolsKey, stored(REV_1, sprites[0]!.blockIds))
    respondWith(sprites)
    render(<CelebrationWatcher toolsRevision={REV_1} ownsStudio={true} profileKey="perfil-2" />)
    await waitFor(() =>
      expect(localStorage.getItem('sz:kids:tools:perfil-2')).toBe(
        stored(REV_1, sprites[0]!.blockIds),
      ),
    )
    expect(localStorage.getItem(toolsKey)).toBe(stored(REV_1, sprites[0]!.blockIds))
  })
})

const NOW = Date.now()
const reward = (over: Partial<TrackRewardView>): TrackRewardView => ({
  kind: 'track_complete',
  id: 'trilha-1',
  xp: 100,
  coins: 60,
  at: new Date(NOW - 60_000).toISOString(),
  ...over,
})

describe('CelebrationWatcher — as festas das trilhas', () => {
  afterEach(cleanup)

  it('faixa nova pelo aniversário: a festa com o presente, uma vez por aparelho', async () => {
    const band = {
      band: 'construtor' as const,
      source: 'age' as const,
      coins: 100,
      at: new Date(NOW - 60_000).toISOString(),
    }
    const first = render(
      <CelebrationWatcher
        toolsRevision={null}
        ownsStudio={false}
        profileKey={PERFIL}
        name="Raio Azul"
        bandCelebration={band}
      />,
    )
    expect((await screen.findByRole('dialog')).getAttribute('aria-label')).toBe(
      'Sua faixa nova: Construtor',
    )
    expect(screen.getByText('Feliz aniversário, Raio Azul!')).toBeTruthy()
    expect(screen.getByText('Presente: +100 moedas')).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Gastar no quarto' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    first.unmount()

    render(
      <CelebrationWatcher
        toolsRevision={null}
        ownsStudio={false}
        profileKey={PERFIL}
        bandCelebration={band}
      />,
    )
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })

  it('a faixa da turma é festejada sem presente', async () => {
    render(
      <CelebrationWatcher
        toolsRevision={null}
        ownsStudio={false}
        profileKey={PERFIL}
        name="Lia"
        bandCelebration={{
          band: 'inventor',
          source: 'class',
          coins: 0,
          at: new Date(NOW - 60_000).toISOString(),
        }}
      />,
    )
    await screen.findByRole('dialog')
    expect(screen.getByText('Faixa nova, Lia!')).toBeTruthy()
    expect(screen.queryByText(/Presente/) === null).toBe(true)
  })

  it('uma festa por vez: a trilha completa e depois o desafio', async () => {
    render(
      <CelebrationWatcher
        toolsRevision={null}
        ownsStudio={false}
        profileKey={PERFIL}
        trackRewards={[reward({}), reward({ kind: 'challenge', id: 'curso-1', xp: 35, coins: 17 })]}
      />,
    )
    expect((await screen.findByRole('dialog')).getAttribute('aria-label')).toBe(
      'Você completou a trilha!',
    )
    expect(screen.getByText('+100 XP')).toBeTruthy()
    expect(screen.getByText('+60 moedas')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    await waitFor(() =>
      expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Você foi além!'),
    )
    expect(screen.getByText('+35 XP · em dobro')).toBeTruthy()
    expect(screen.getByText('+17 moedas · em dobro')).toBeTruthy()
  })

  it('prêmio antigo (fora da janela) não vira festa', async () => {
    render(
      <CelebrationWatcher
        toolsRevision={null}
        ownsStudio={false}
        profileKey={PERFIL}
        trackRewards={[reward({ at: new Date(NOW - 30 * 86_400_000).toISOString() })]}
      />,
    )
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })
})
