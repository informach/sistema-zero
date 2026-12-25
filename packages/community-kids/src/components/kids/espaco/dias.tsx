'use client'

import {
  Botao,
  Cartao,
  Dias,
  desde,
  diaDoMes,
  Janela,
  Ladrilho,
  type Periodo,
  Selo,
  Semana,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { CircleUserRound, Flame, Shield, Sun } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import type { MeuFogo } from '@/lib/meu-fogo'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'

/** Na Faísca e no Explorador a viagem é uma quantidade de dias (o members aceita até 30). */
const DIAS_DE_FERIAS = [1, 2, 3, 5, 7, 14] as const
const contar = (n: number) => (n === 1 ? '1 dia' : `${n} dias`)

const COMO_ACENDE = 'Uma aula ou uma criação já acende o fogo do dia.'
const PROTETOR = 'Se você faltar um dia, ele segura o seu fogo.'
const PERGUNTA = 'Quantos dias você vai descansar?'
const BOAS_FERIAS = ['Boas férias!', 'Seus dias seguidos ficam guardados até você voltar.'] as const

/** O período das férias: começa hoje (dia civil de São Paulo) e conta `dias` dias, com o de hoje. */
export function periodoDeFerias(dias: number, agora = new Date()): { from: string; to: string } {
  const from = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora)
  const fim = new Date(`${from}T12:00:00Z`)
  fim.setUTCDate(fim.getUTCDate() + dias - 1)
  return { from, to: fim.toISOString().slice(0, 10) }
}

/** Quantos dias há num período, contando o primeiro e o último. */
function tamanhoDo(inicio: string, fim: string): number {
  return (
    Math.round((Date.parse(`${fim}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / 864e5) + 1
  )
}

/** "De 1 a 5 de janeiro: 5 dias." */
export function fraseDoPeriodo(inicio: string, fim: string): string {
  if (inicio === fim) return `Só ${diaDoMes(inicio)}: 1 dia.`
  const mesmoMes = inicio.slice(0, 7) === fim.slice(0, 7)
  const de = mesmoMes ? Number(inicio.slice(8)) : diaDoMes(inicio)
  return `De ${de} a ${diaDoMes(fim)}: ${contar(tamanhoDo(inicio, fim))}.`
}

type Ferias = { from: string; to: string } | { from: null; to: null }

function useFerias(somenteLeitura: boolean, aoGuardar?: () => void) {
  const router = useRouter()
  const [ocupado, setOcupado] = useState(false)
  async function guardar(corpo: Ferias) {
    if (ocupado || somenteLeitura) return
    setOcupado(true)
    try {
      const resposta = await sessionFetch('/api/members/gamification/vacation', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      })
      if (!resposta.ok) throw new Error('ferias')
      if (corpo.from && aoGuardar) aoGuardar()
      else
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
  return { guardar, travado: ocupado || somenteLeitura, ocupado }
}

/** Marca a viagem: em botões até o Explorador; no calendário, do Construtor em diante. */
function VouViajar({
  somenteLeitura,
  aoGuardar,
}: {
  somenteLeitura: boolean
  aoGuardar?: () => void
}) {
  const crianca = useCrianca()
  const faixa = useFaixa()
  const { guardar, travado, ocupado } = useFerias(somenteLeitura, aoGuardar)
  const [dias, setDias] = useState(3)
  const [hoje] = useState(() => new Date())
  const [periodo, setPeriodo] = useState<Periodo>({ inicio: null, fim: null })
  const inicio = periodo.inicio
  const fim = periodo.fim ?? inicio
  const total = crianca ? dias : inicio && fim ? tamanhoDo(inicio, fim) : null
  return (
    <Cartao como="section" aria-labelledby="vou-viajar" className="kz-dias-parte">
      <div className="kz-linha">
        <Ladrilho icone={Sun} cor="laranja" />
        <div className="min-w-0 flex-1">
          <TituloDaParte id="vou-viajar" ouvir={crianca ? ['Vou viajar', PERGUNTA] : null}>
            Vou viajar
          </TituloDaParte>
        </div>
      </div>
      <p id="vou-viajar-pergunta">
        {crianca ? PERGUNTA : 'Toque no primeiro e no último dia da viagem.'}
      </p>
      {crianca ? (
        <fieldset aria-labelledby="vou-viajar-pergunta" className="kz-quantos">
          {DIAS_DE_FERIAS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === dias}
              aria-label={contar(n)}
              disabled={travado}
              onClick={() => setDias(n)}
              className="kz-carta kz-escolha"
            >
              {n}
            </button>
          ))}
        </fieldset>
      ) : (
        <>
          <Dias
            rotulo="Dias da viagem"
            hoje={hoje}
            periodo={periodo}
            onMudar={setPeriodo}
            desligado={travado}
          />
          <p className="kz-apoio" aria-live="polite">
            {inicio && fim ? fraseDoPeriodo(inicio, fim) : 'Nenhum dia marcado ainda.'}
          </p>
        </>
      )}
      <Botao
        papel="terminar"
        cheio={crianca}
        disabled={somenteLeitura || total === null}
        ocupado={ocupado ? 'Guardando' : false}
        onClick={() => {
          if (crianca) void guardar(periodoDeFerias(dias))
          else if (inicio && fim) void guardar({ from: inicio, to: fim })
        }}
      >
        {faixa === 'faisca' || total === null
          ? 'Guardar meu fogo'
          : `Guardar meu fogo por ${contar(total)}`}
      </Botao>
    </Cartao>
  )
}

/** O protetor de dias e a viagem, sem culpa por faltar e sem nada à venda. */
function ProtetorEViagem({
  protetores,
  somenteLeitura,
  aoGuardar,
}: {
  protetores: number
  somenteLeitura: boolean
  /** Em vez do aviso curto, quando a tela tem outro jeito de contar. */
  aoGuardar?: () => void
}) {
  const crianca = useCrianca()
  return (
    <div className="grid items-start gap-[calc(var(--fx-vao)*0.8)] md:grid-cols-2">
      <Cartao como="section" aria-labelledby="protetor-de-dias" className="kz-dias-parte">
        <div className="kz-linha">
          <Ladrilho icone={Shield} cor="azul" />
          <div className="min-w-0 flex-1">
            <TituloDaParte
              id="protetor-de-dias"
              ouvir={crianca ? ['Protetor de dias', PROTETOR] : null}
            >
              Protetor de dias
            </TituloDaParte>
          </div>
        </div>
        <p>{PROTETOR}</p>
        {protetores > 0 ? (
          <p>
            <Selo tipo="lembrete" icone={Shield}>
              Você tem {protetores}
            </Selo>
          </p>
        ) : null}
        <p className="kz-apoio">Todo mês chega um de presente.</p>
      </Cartao>
      <VouViajar somenteLeitura={somenteLeitura} aoGuardar={aoGuardar} />
    </div>
  )
}

/** De férias, a página inteira vira o descanso, com a volta a um toque. */
function DeFerias({
  fogo,
  somenteLeitura,
}: {
  fogo: Pick<MeuFogo, 'atual' | 'feriasAte'>
  somenteLeitura: boolean
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const { guardar, ocupado } = useFerias(somenteLeitura)
  const ate = fogo.feriasAte ? ` até ${diaDoMes(fogo.feriasAte.slice(0, 10))}` : ''
  const naFaisca = faixa === 'faisca'
  const titulo = naFaisca ? BOAS_FERIAS[0] : 'Você está de férias!'
  return (
    <Cartao como="section" solto aria-labelledby="ferias" className="kz-ferias">
      <Familia arte="ferias" faixa={faixa} />
      <div>
        <TituloDaParte
          id="ferias"
          ouvir={crianca ? [titulo, 'O seu fogo fica guardado até você voltar.'] : null}
        >
          {titulo}
        </TituloDaParte>
        <p>
          {naFaisca
            ? BOAS_FERIAS[1]
            : `Seu fogo de ${contar(fogo.atual)} fica guardado${ate}. Você pode criar quando quiser, sem contar os dias.`}
        </p>
        <div className="kz-acoes">
          <Botao
            papel="seguir"
            icone={Flame}
            disabled={somenteLeitura}
            ocupado={ocupado ? 'Voltando' : false}
            onClick={() => void guardar({ from: null, to: null })}
          >
            Voltar antes
          </Botao>
          {naFaisca ? null : (
            <Botao
              como={Link}
              href="/perfil"
              prefetch={false}
              papel="outro"
              icone={CircleUserRound}
            >
              Ver o meu espaço
            </Botao>
          )}
        </div>
      </div>
    </Cartao>
  )
}

/** Dias seguidos, do Explorador em diante: o fogo da semana, o protetor e "Vou viajar". */
export function DiasSeguidos({ fogo, somenteLeitura }: { fogo: MeuFogo; somenteLeitura: boolean }) {
  const faixa = useFaixa()
  if (fogo.deFerias) return <DeFerias fogo={fogo} somenteLeitura={somenteLeitura} />
  return (
    <>
      <section aria-label="O meu fogo" className="kz-fogo">
        <div className="kz-linha">
          <Ladrilho icone={Flame} cor="laranja" />
          <div>
            <h2 className="kz-titulo">{contar(fogo.atual)}</h2>
            <p>Seu recorde é {fogo.recorde}.</p>
          </div>
        </div>
        <div>
          <Semana feitos={fogo.semana} fogo />
          {faixa && desde(faixa, 'construtor') ? null : <p>{COMO_ACENDE}</p>}
        </div>
      </section>
      <ProtetorEViagem protetores={fogo.protetores} somenteLeitura={somenteLeitura} />
    </>
  )
}

/** Na Faísca o protetor e a viagem moram no Meu espaço, e as férias começam com uma janela. */
export function FogoNaFaisca({ fogo, somenteLeitura }: { fogo: MeuFogo; somenteLeitura: boolean }) {
  const [boasFerias, setBoasFerias] = useState(false)
  const { guardar, ocupado } = useFerias(somenteLeitura)
  return (
    <>
      {fogo.deFerias ? (
        <DeFerias fogo={fogo} somenteLeitura={somenteLeitura} />
      ) : (
        <ProtetorEViagem
          protetores={fogo.protetores}
          somenteLeitura={somenteLeitura}
          aoGuardar={() => setBoasFerias(true)}
        />
      )}
      {boasFerias ? (
        <Janela
          titulo={BOAS_FERIAS[0]}
          frase={BOAS_FERIAS[1]}
          figura={<Familia arte="ferias" faixa="faisca" />}
          ouvir={BOAS_FERIAS}
          presa={ocupado}
          onFechar={() => setBoasFerias(false)}
          acoes={(fechar) => (
            <>
              <Botao papel="seguir" onClick={fechar}>
                Continuar
              </Botao>
              <Botao
                papel="outro"
                icone={Flame}
                ocupado={ocupado ? 'Voltando' : false}
                onClick={() => void guardar({ from: null, to: null }).then(fechar)}
              >
                Voltar antes
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}
