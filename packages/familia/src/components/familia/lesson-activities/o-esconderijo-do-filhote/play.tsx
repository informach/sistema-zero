import { Pencil, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Art, Listen, Options } from '../shared'
import { type Game, obstacles } from './game'
import { LocalVoice } from './local-voice'
import { Paths, Scene } from './scene'

export function Play({ model, close }: { model: Game; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [stage, set] = useState<'start' | 'won' | 'lost' | 'ready'>('start')
  const [choice, pick] = useState<number>()
  const [idea, write] = useState('')
  const [parent, pass] = useState(false)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  useEffect(() => {
    ref.current?.querySelector('h2')?.focus()
    ref.current?.scrollTo(0, 0)
  }, [stage])
  const changed = { ...model, other: obstacles[choice ?? -1] ?? model.other }
  return (
    <dialog
      ref={ref}
      aria-labelledby="forest-title"
      className="fa-lesson forest-game"
      onCancel={close}
    >
      <header className="fa-line">
        <button type="button" className="sz-btn-outline" onClick={close}>
          <X size={18} />
          Sair do jogo
        </button>
        <Listen read={() => ref.current?.querySelector('main')?.innerText ?? ''} />
      </header>
      <main className="fa-stack">
        <h2 className="fa-line" id="forest-title" tabIndex={-1}>
          <span className="forest-cub">
            <Art id="floresta-festa" size={180} />
          </span>
          {stage === 'won' ? 'Achou!' : stage === 'ready' ? 'Pronto!' : 'Cadê o filhote?'}
        </h2>
        {stage === 'start' && (
          <Paths model={model} select={(id) => set(id === model.good ? 'won' : 'lost')} />
        )}
        {stage === 'lost' && (
          <Scene
            model={parent ? changed : model}
            side="lost"
            idea={parent && choice === 3 ? idea : undefined}
            back={() => set('start')}
          />
        )}
        {stage === 'won' && (
          <>
            <Scene model={model} side="won" />
            <p>{model.prize?.[1]}</p>
            {parent ? (
              <button type="button" className="sz-btn" onClick={() => set('start')}>
                <RotateCcw size={18} /> Jogar de novo
              </button>
            ) : (
              <>
                <h3>Agora muda o jogo. O que tem {model.away[5]}?</h3>
                <Options
                  options={[...obstacles.map((x) => x[0]), 'Outra ideia minha']}
                  value={choice}
                  choose={pick}
                />
                {choice === 3 && (
                  <div>
                    <label htmlFor="forest-idea">Escreva ou fale a sua ideia</label>
                    <input
                      id="forest-idea"
                      autoComplete="off"
                      maxLength={80}
                      type="text"
                      value={idea}
                      onChange={(e) => write(e.target.value)}
                    />
                    <div className="fa-line" style={{ marginTop: 12 }}>
                      <LocalVoice write={write} />
                      <Listen read={() => idea} />
                    </div>
                  </div>
                )}
                {choice !== undefined && (choice !== 3 || idea.trim()) && (
                  <button type="button" className="sz-btn" onClick={() => set('ready')}>
                    <Pencil size={18} /> Mudar a {model.away[0].toLowerCase()}
                  </button>
                )}
                <button type="button" className="fa-link" onClick={() => set('start')}>
                  <RotateCcw size={18} /> Jogar de novo
                </button>
              </>
            )}
          </>
        )}
        {stage === 'ready' && (
          <>
            <Scene model={changed} side="lost" idea={choice === 3 ? idea : undefined} />
            <p>Agora passa pra quem fez o jogo. Será que acha o filhote?</p>
            <button
              type="button"
              className="sz-btn"
              onClick={() => {
                pass(true)
                set('start')
              }}
            >
              Jogar
            </button>
          </>
        )}
      </main>
    </dialog>
  )
}
