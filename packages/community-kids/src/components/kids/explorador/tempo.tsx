'use client'

import { Check, Moon } from 'lucide-react'
import { corDa } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { OuvirRedondo } from './pagina'

/** De onde a criança continua amanhã: a etapa de agora da trilha dela. */
export interface OndeContinua {
  titulo: string
  /** "Aula 2 de 3"; `null` na atividade. */
  detalhe: string | null
  capa: string | null
}

/**
 * O aviso de que o tempo está acabando (proposta de 24/12/2026): um cartão no canto, que não cobre
 * o que a criança está fazendo e fica até ela apertar "Certo".
 */
export function TempoAvisoDoExplorador({
  minutos,
  onCerto,
}: {
  minutos: number
  onCerto: () => void
}) {
  const titulo = minutos === 1 ? 'Falta 1 minuto.' : `Faltam ${minutos} minutos.`
  const texto =
    minutos >= 3 ? 'Dá tempo de terminar esta parte.' : 'Seu trabalho fica guardado sozinho.'
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-28 z-[90] flex flex-wrap items-center gap-4 rounded-[1.75rem] bg-white px-5 py-4 text-(--sz-ink) shadow-[0_0_0_4px_var(--sz-yellow),0_8px_0_4px_#b98100] sm:left-auto sm:w-[38rem] sm:flex-nowrap md:right-10 lg:bottom-9"
    >
      <KidsMascot expression="speaking" className="size-18 shrink-0 sm:size-24" />
      <div className="min-w-0 flex-1">
        <p className="sz-display m-0 text-2xl leading-tight md:text-[1.75rem]">{titulo}</p>
        <p className="m-0 font-extrabold text-lg leading-snug">{texto}</p>
      </div>
      <OuvirRedondo textos={[titulo, texto]} />
      <button
        type="button"
        onClick={onCerto}
        className="fx-botao fx-botao--ex max-sm:w-full"
        style={corDa('inicio')}
      >
        <Check className="size-6" strokeWidth={3} aria-hidden />
        Certo
      </button>
    </div>
  )
}

/** O miolo de "O tempo de hoje acabou": o Zappy dormindo e de onde ela continua amanhã. */
export function TempoAcabouDoExplorador({
  tituloId,
  textoId,
  tituloRef,
  continua,
}: {
  tituloId: string
  textoId: string
  tituloRef: React.Ref<HTMLHeadingElement>
  continua: OndeContinua | null
}) {
  const texto = continua
    ? 'Seu trabalho está guardado. Amanhã você continua daqui:'
    : 'Seu trabalho está guardado. Amanhã você continua de onde parou.'
  return (
    <div className="grid w-full max-w-[62rem] items-center gap-6 text-white md:grid-cols-[20rem_minmax(0,1fr)] md:gap-11">
      <KidsMascot expression="sleeping" className="size-44 justify-self-center md:size-80" />
      <div className="flex min-w-0 flex-col items-start gap-5">
        <h2
          id={tituloId}
          ref={tituloRef}
          tabIndex={-1}
          className="sz-display m-0 text-4xl leading-tight outline-none md:text-[3.5rem]"
        >
          O tempo de hoje acabou.
        </h2>
        <p id={textoId} className="m-0 font-extrabold text-xl leading-snug md:text-[1.4375rem]">
          {texto}
        </p>
        {continua ? (
          <div className="flex w-full max-w-[38.75rem] items-center gap-4 rounded-[1.625rem] bg-[#1b2540] p-3">
            {continua.capa ? (
              <img
                src={continua.capa}
                alt=""
                className="h-24 w-32 shrink-0 rounded-[1.125rem] object-cover md:h-28 md:w-38"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="sz-display m-0 text-2xl leading-tight [overflow-wrap:anywhere]">
                {continua.titulo}
              </p>
              {continua.detalhe ? (
                <p className="m-0 mt-1 font-extrabold text-[#ffd873] text-lg">{continua.detalhe}</p>
              ) : null}
            </div>
          </div>
        ) : null}
        <div className="flex w-full items-center gap-3.5">
          <button
            type="button"
            // A sessão fica como está: o que ainda estava sendo guardado termina de guardar, e a
            // escolha de quem vai usar abre para um irmão.
            onClick={() => window.location.assign('/perfis')}
            className="fx-botao fx-botao--ex fx-botao--g fx-botao--amarelo max-sm:flex-1"
          >
            <Moon className="size-7" strokeWidth={2.6} aria-hidden />
            Tchau, até amanhã!
          </button>
          <OuvirRedondo textos={['O tempo de hoje acabou.', texto]} />
        </div>
      </div>
    </div>
  )
}
