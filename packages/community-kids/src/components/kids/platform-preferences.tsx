'use client'

import { Escolha, LinhaInterruptor } from '@sistemazero/ui/band-controls'
import { CirclePause, Maximize2, Route, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { bandTheme, bandVisual, jeitoPequeno } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { type JaProgramouResposta, jaProgramouDe } from './arquiteto/ja-programou-resposta'
import { usePlatformSupports } from './platform-supports'

/**
 * "Do seu jeito" no Meu espaço (proposta de 12/12/2026, pranchas XX-5-Perfil): os mesmos apoios do
 * menu "Apoios" (Botões maiores e Menos movimento, no `Interruptor` da faixa) e a `Escolha` para
 * "Ao abrir o Início" e para as respostas do Arquiteto. Grava na hora, como antes.
 *
 * Apoios permanecem disponíveis independentemente da faixa, inclusive para adultos iniciantes.
 */
export function PlatformPreferences() {
  const { band, preferences, apoios, readOnly, save } = usePlatformSupports()
  const arquiteto = bandTheme(band) === 'arquiteto'
  const visual = bandVisual(band)
  const pequena = jeitoPequeno(visual)
  const jaCriou = jaProgramouDe(preferences)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const travado = readOnly || pending
  async function change(patch: Parameters<typeof save>[0]) {
    setPending(true)
    setMessage('')
    try {
      await save(patch)
      setMessage('Preferência guardada.')
    } catch {
      setMessage(
        'Não conseguimos guardar agora. Sua preferência anterior foi mantida. Tente novamente.',
      )
    } finally {
      setPending(false)
    }
  }
  return (
    <section
      className={cn(visual ? 'fx-carta' : 'kids-carta', 'flex flex-col gap-4 p-5 md:p-7')}
      aria-labelledby="platform-preferences"
    >
      <h2 id="platform-preferences" className="sz-display text-2xl">
        Do seu jeito
      </h2>
      <p className={pequena ? 'font-bold text-(--sz-ink-muted) text-lg' : undefined}>
        {pequena
          ? 'Escolha o que ajuda você.'
          : 'Escolha os apoios que ajudam você. Exemplos, explicações e ajuda continuam disponíveis em todas as idades.'}
      </p>
      {readOnly ? <p>Esta sessão permite apenas consultar as preferências.</p> : null}
      <fieldset disabled={travado} className="flex min-w-0 flex-col gap-4">
        <legend className="sr-only">Apoios e apresentação</legend>
        <div className="kids-preferencias grid grid-cols-1 gap-3 md:grid-cols-2">
          <LinhaInterruptor
            icone={<Maximize2 />}
            cor="#1b5cf3"
            titulo="Botões maiores"
            frase={
              pequena
                ? 'Os botões ficam maiores.'
                : 'Aumenta botões, controles e texto em um degrau.'
            }
            ligado={apoios.largeControls}
            desligado={travado}
            faixa={band}
            onMudar={(ligado) => void change({ largeControls: ligado })}
          />
          <LinhaInterruptor
            icone={<CirclePause />}
            cor="#0b7a54"
            titulo="Menos movimento"
            frase={
              pequena
                ? 'As coisas param de mexer.'
                : 'Desliga transições, animações e vídeos automáticos.'
            }
            ligado={apoios.reducedMotion}
            desligado={travado}
            faixa={band}
            onMudar={(ligado) => void change({ reducedMotion: ligado })}
          />
        </div>
        <Escolha
          rotulo="Ao abrir o Início"
          faixa={band}
          desligado={travado}
          valor={preferences?.goal ?? 'guided'}
          onMudar={(goal) => void change({ goal })}
          opcoes={[
            {
              valor: 'guided',
              rotulo: pequena ? 'Uma proposta' : 'Ver uma proposta guiada',
              icone: <Route />,
              cor: '#0b7a54',
            },
            {
              valor: 'explore',
              rotulo: pequena ? 'Minhas criações' : 'Retomar minhas criações livres',
              icone: <Sparkles />,
              cor: '#6d3bf5',
            },
          ]}
        />
        {arquiteto ? (
          <>
            {/* Proposta visual do Arquiteto (11/12/2026, prancha M1): a posição na liga só para
                si continua calculada; os colegas veem a linha sem nome nem foto. */}
            <Escolha
              rotulo="Mostrar minha posição na liga para a turma"
              faixa={band}
              desligado={travado}
              valor={preferences?.leagueSelfOnly ? 'eu' : 'turma'}
              onMudar={(valor) => void change({ leagueSelfOnly: valor === 'eu' })}
              opcoes={[
                { valor: 'turma', rotulo: 'Mostrar' },
                { valor: 'eu', rotulo: 'Só para mim' },
              ]}
            />
            <Escolha<JaProgramouResposta>
              rotulo="O que você já criou até aqui?"
              faixa={band}
              desligado={travado}
              valor={jaCriou ?? null}
              onMudar={(valor) =>
                void change({ priorBlocks: valor !== 'nunca', priorCode: valor === 'codigo' })
              }
              opcoes={[
                { valor: 'nunca', rotulo: 'Nunca programei' },
                { valor: 'blocos', rotulo: 'Já montei jogos com blocos' },
                { valor: 'codigo', rotulo: 'Já escrevi código' },
              ]}
            />
          </>
        ) : null}
      </fieldset>
      <p className="text-sm text-muted-foreground">
        O ranking mensal e a liga semanal ficam no Meu espaço. A participação segue as permissões do
        perfil; os responsáveis podem desativá-la sem perder XP ou trabalhos.
      </p>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </section>
  )
}
