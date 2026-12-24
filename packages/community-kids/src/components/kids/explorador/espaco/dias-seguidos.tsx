'use client'

import {
  BotaoDoExplorador,
  LadrilhoDaCor,
} from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, CircleUserRound, Flame, Shield, Sun } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { FaiscaBotao } from '../../faisca/faisca-parts'
import { ExploradorRecado, OuvirRedondo } from '../pagina'
import { dataPorExtenso, FiguraDoRecado, SemanaDeFogos } from './pecas'

/** Quantos dias dá para descansar de uma vez (o members aceita até 30). */
export const DIAS_DE_FERIAS = [1, 2, 3, 5, 7, 14] as const
const contar = (n: number) => (n === 1 ? '1 dia' : `${n} dias`)

/** O período das férias: começa hoje (dia civil de São Paulo) e conta `dias` dias, com o de hoje. */
export function periodoDeFerias(dias: number, agora = new Date()): { from: string; to: string } {
  const dia = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const from = dia.format(agora)
  const fim = new Date(`${from}T12:00:00Z`)
  fim.setUTCDate(fim.getUTCDate() + dias - 1)
  return { from, to: fim.toISOString().slice(0, 10) }
}

const COMO_ACENDE = 'Uma parte de aula, uma atividade ou uma criação já acende o fogo do dia.'
const PROTETOR = 'Se você faltar um dia, ele segura o seu fogo.'
const PERGUNTA = 'Quantos dias você vai descansar?'

/**
 * Dias seguidos e férias (pranchas DiasSeguidos e FeriasLigadas): o fogo da semana, o protetor e
 * "Vou viajar", com a quantidade de dias em botões. Sem culpa por faltar e sem nada à venda. De
 * férias, a página inteira vira o descanso, com a volta a um toque.
 */
export function DiasSeguidos({
  atual,
  recorde,
  semana,
  protetores,
  deFerias,
  feriasAte,
  somenteLeitura,
}: {
  atual: number
  recorde: number
  semana: readonly boolean[]
  protetores: number
  deFerias: boolean
  feriasAte: string | null
  somenteLeitura: boolean
}) {
  const router = useRouter()
  const [dias, setDias] = useState<number>(3)
  const [ocupado, setOcupado] = useState(false)

  async function guardar(corpo: { from: string; to: string } | { from: null; to: null }) {
    if (ocupado || somenteLeitura) return
    setOcupado(true)
    try {
      const resposta = await sessionFetch('/api/members/gamification/vacation', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      })
      if (!resposta.ok) throw new Error('ferias')
      toast.success(
        corpo.from ? 'Seu fogo está guardado. Bom descanso!' : 'Que bom que você voltou!',
      )
      router.refresh()
    } catch {
      toast.error('Não guardou agora. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  if (deFerias) {
    const ate = dataPorExtenso(feriasAte)
    return (
      <ExploradorRecado
        id="ferias"
        icone={<FiguraDoRecado icone={Sun} cor="espaco" />}
        titulo="Você está de férias!"
        texto={`Seu fogo de ${contar(atual)} fica guardado${ate ? ` até ${ate}` : ''}. Pode criar quando quiser, sem contar dias.`}
      >
        <div className="w-full max-w-[32.5rem] basis-full pb-2">
          <SemanaDeFogos dias={semana} />
        </div>
        <BotaoDoExplorador
          cor="amarelo"
          icone={Flame}
          disabled={ocupado || somenteLeitura}
          onClick={() => void guardar({ from: null, to: null })}
        >
          Voltar antes
        </BotaoDoExplorador>
        <FaiscaBotao
          href="/perfil"
          branco
          className="fx-botao--ex text-(--sz-ink)"
          icone={<CircleUserRound className="size-6" strokeWidth={2.6} aria-hidden />}
        >
          Ver o meu espaço
        </FaiscaBotao>
      </ExploradorRecado>
    )
  }

  return (
    <>
      <section
        aria-label="O meu fogo"
        className="grid items-center gap-6 rounded-[2.25rem] bg-[#fff3c4] p-5 text-(--sz-ink) shadow-[0_8px_0_#e0bf62] md:grid-cols-[14rem_minmax(0,1fr)] md:gap-9 md:p-8"
      >
        <div className="flex flex-col items-center text-center">
          <LadrilhoDaCor
            icone={Flame}
            cor="amarelo"
            className="size-24 rounded-[2.4rem] md:size-30"
          />
          <p className="sz-display m-0 mt-3 text-[2.75rem] leading-tight">{contar(atual)}</p>
          <p className="m-0 font-extrabold text-lg">Seu recorde é {recorde}</p>
        </div>
        <div className="rounded-[1.625rem] bg-white p-4 md:p-6.5">
          <SemanaDeFogos dias={semana} />
          <div className="mt-5 flex items-center gap-4">
            <p className="m-0 min-w-0 flex-1 font-extrabold text-xl leading-snug">{COMO_ACENDE}</p>
            <OuvirRedondo textos={[COMO_ACENDE]} />
          </div>
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="protetor" className="fx-carta flex flex-col gap-4 p-5 md:p-6.5">
          <div className="flex items-center gap-4">
            <LadrilhoDaCor icone={Shield} cor="azul" className="size-15" />
            <h2 id="protetor" className="sz-display m-0 min-w-0 flex-1 text-[1.75rem]">
              Protetor de dias
            </h2>
            <OuvirRedondo textos={['Protetor de dias', PROTETOR]} />
          </div>
          <p className="m-0 font-extrabold text-xl leading-snug">{PROTETOR}</p>
          <p className="m-0 flex items-center gap-3 font-black text-(--sz-action-step) text-xl">
            <Shield className="size-7.5" strokeWidth={2.6} aria-hidden />
            {protetores > 0 ? `Você tem ${protetores}` : 'Todo mês chega um de presente'}
          </p>
        </section>
        <section aria-labelledby="viajar" className="fx-carta flex flex-col gap-4 p-5 md:p-6.5">
          <div className="flex items-center gap-4">
            <LadrilhoDaCor icone={Sun} cor="laranja" className="size-15" />
            <h2 id="viajar" className="sz-display m-0 min-w-0 flex-1 text-[1.75rem]">
              Vou viajar
            </h2>
            <OuvirRedondo textos={['Vou viajar', PERGUNTA]} />
          </div>
          <p id="viajar-pergunta" className="m-0 font-extrabold text-xl leading-snug">
            {PERGUNTA}
          </p>
          <div
            role="group"
            aria-labelledby="viajar-pergunta"
            className="grid grid-cols-3 gap-2.5 sm:grid-cols-6"
          >
            {DIAS_DE_FERIAS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === dias}
                aria-label={contar(n)}
                disabled={ocupado || somenteLeitura}
                onClick={() => setDias(n)}
                className="sz-display min-h-15.5 rounded-[1.125rem] bg-(--sz-surface-2) text-[1.625rem] shadow-[0_5px_0_var(--sz-card-step)] aria-pressed:bg-(--sz-yellow) aria-pressed:shadow-[0_5px_0_#b98100]"
              >
                {n}
              </button>
            ))}
          </div>
          <BotaoDoExplorador
            cor="laranja"
            icone={Check}
            className="w-full"
            disabled={ocupado || somenteLeitura}
            onClick={() => void guardar(periodoDeFerias(dias))}
          >
            Guardar meu fogo por {contar(dias)}
          </BotaoDoExplorador>
        </section>
      </div>
    </>
  )
}
