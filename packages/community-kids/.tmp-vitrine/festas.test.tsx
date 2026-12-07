import { mock, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { CATALOG, VIEW } from './dados'

mock.module('@sistemazero/ui/use-modal-a11y', () => ({ useModalA11y: () => ({ current: null }) }))
const OUT = process.env.VITRINE_OUT as string
const pagina = (titulo: string, corpo: string) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="kids.css"><title>${titulo}</title></head><body class="bg-background text-foreground">${corpo}</body></html>`

test('festas', async () => {
  mkdirSync(OUT, { recursive: true })
  const { BandNewCelebration, TrackCompleteCelebration, WentBeyondCelebration } = await import('../src/components/kids/track-celebrations')
  const at = new Date().toISOString()
  const track = VIEW.official[0]!
  const badges = [{ slug: 'track-complete', unlockedAt: at }, { slug: 'went-beyond', unlockedAt: at }]
  const ch = VIEW.challenges?.items[0]
  writeFileSync(`${OUT}/festa-faixa.html`, pagina('Faixa', renderToStaticMarkup(<BandNewCelebration band={{ band: 'construtor', source: 'age', coins: 100, at }} name="Raio Azul" view={VIEW} catalog={CATALOG} rankingShown onClose={() => {}} />)))
  writeFileSync(`${OUT}/festa-trilha.html`, pagina('Trilha', renderToStaticMarkup(<TrackCompleteCelebration reward={{ kind: 'track_complete', id: track.id, xp: 100, coins: 60, at }} view={VIEW} catalog={CATALOG} badges={badges} onClose={() => {}} />)))
  writeFileSync(`${OUT}/festa-alem.html`, pagina('Além', renderToStaticMarkup(<WentBeyondCelebration reward={{ kind: 'challenge', id: ch?.id ?? 'x', xp: 80, coins: 40, at }} view={VIEW} catalog={CATALOG} badges={badges} onClose={() => {}} />)))
})
