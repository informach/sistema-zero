import { type Machine, marcaDe, type SimConfig } from '@sistemazero/core/activity-games/simulador'
import { PecaDoPc, PerguntaDoPc } from '@sistemazero/ui/kids/computador'
import type { ReactNode } from 'react'
import type { Tela } from './comum'
import { Figura } from './figura'

/** Depois de Conferir, a resposta que não serviu fica em amarelo até a criança mudar. */
const comoFicou = (marcas: ReadonlySet<string>, id: string) =>
  marcas.has(marcaDe('campo', id)) ? ('quase' as const) : undefined

/** As perguntas do fim da missão, embaixo do computador. */
export function PerguntasDaMissao({
  c,
  s,
  marcas,
  disabled,
  onEscolher,
}: {
  c: SimConfig
  s: Machine
  marcas: ReadonlySet<string>
  disabled?: boolean
  onEscolher: (id: string, texto: string) => void
}) {
  const perguntas = c.fields.filter((f) => !f.inside)
  if (!perguntas.length) return null
  return (
    <div className="kz-perguntas-do-pc">
      {perguntas.map((f) => (
        <PerguntaDoPc
          key={f.id}
          pergunta={f.label}
          respostas={f.choices.map((texto, i) => {
            const art = f.art?.[i]
            return { texto, figura: art ? <Figura nome={art} /> : undefined }
          })}
          escolhida={s.values[`campo:${f.id}`]}
          resposta={comoFicou(marcas, f.id)}
          disabled={disabled}
          onEscolher={(texto) => onEscolher(f.id, texto)}
        />
      ))}
    </div>
  )
}

/** A pergunta que se responde tocando no próprio desenho do programa: a loja, o termômetro. */
export function perguntaDeDentro({ c, s, marcas, act }: Tela) {
  const f = c.fields.find((x) => x.inside)
  const escolhida = f && s.values[`campo:${f.id}`]
  return {
    pergunta: f,
    /** O que uma peça que é resposta recebe, pela posição dela. */
    peca: (i: number) => {
      const texto = f?.choices[i]
      if (!f || texto === undefined) return {}
      return {
        escolhida: escolhida === texto,
        resposta: escolhida === texto ? comoFicou(marcas, f.id) : undefined,
        onClick: () => act(`campo:${f.id}`, texto),
      }
    },
  }
}

/** Os números para tocar, dentro da janela. */
export function NumerosDeResposta({ tela, em = 'linha' }: { tela: Tela; em?: 'linha' | 'coluna' }) {
  const { pergunta, peca } = perguntaDeDentro(tela)
  if (!pergunta) return null
  return (
    <div className="kz-respostas-de-dentro" data-em={em} role="group" aria-label={pergunta.label}>
      {pergunta.choices.map((texto, i) => {
        const art = pergunta.art?.[i]
        const figura: ReactNode = art ? <Figura nome={art} /> : undefined
        return <PecaDoPc key={texto} nome={texto} figura={figura} {...peca(i)} />
      })}
    </div>
  )
}
