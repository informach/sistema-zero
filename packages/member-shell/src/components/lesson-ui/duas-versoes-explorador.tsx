'use client'

import { Button } from '@sistemazero/ui/button'
import { quandoFoi } from '@sistemazero/ui/creator-gallery-band-explorador'
import { Dialog } from '@sistemazero/ui/dialog'
import { Spinner } from '@sistemazero/ui/spinner'
import { Check, type LucideIcon, Pointer } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ZappyStill } from './mascot'

/** O que se sabe de uma das versões guardadas neste computador. */
export interface VersaoGuardada {
  /** Quando a criança mexeu nela pela última vez. */
  quando: number | null
  capa: string | null
}

const SEM_DADOS: VersaoGuardada = { quando: null, capa: null }

/**
 * "Este jogo mudou em outro computador" (Explorador, 24/12/2026, prancha AulaOutraVersao): as duas
 * versões lado a lado, com a hora. É a mesma troca da "outra versão" das outras faixas: a que não
 * foi escolhida continua guardada neste computador, e a criança volta para ela pelo mesmo botão.
 */
export function DuasVersoesDoExplorador({
  titulo,
  icone: Icone,
  carregar,
  trocando,
  aviso,
  onTrocar,
  onFechar,
}: {
  titulo: string
  /** A figura de quem não tem miniatura guardada. */
  icone: LucideIcon
  carregar: () => Promise<{ daqui: VersaoGuardada; outra: VersaoGuardada }>
  trocando: boolean
  aviso: string | null
  onTrocar: () => void
  onFechar: () => void
}) {
  const [escolhida, setEscolhida] = useState<'daqui' | 'outra'>('daqui')
  const [versoes, setVersoes] = useState({ daqui: SEM_DADOS, outra: SEM_DADOS })
  const carregarRef = useRef(carregar)
  useEffect(() => {
    let vivo = true
    // Sem a data ou a miniatura, a escolha continua valendo.
    carregarRef
      .current()
      .then((lidas) => {
        if (vivo) setVersoes(lidas)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])
  const pergunta = 'Qual você quer usar aqui?'
  const guardada = 'A outra continua guardada neste computador.'
  return (
    <Dialog
      open
      onClose={onFechar}
      title={titulo}
      footer={
        <Button
          size="sm"
          className="w-full"
          disabled={trocando}
          onClick={escolhida === 'outra' ? onTrocar : onFechar}
        >
          {trocando ? <Spinner /> : <Check className="size-5" />}
          Usar este
        </Button>
      }
    >
      <div className="flex items-center gap-4">
        <ZappyStill expression="speaking" className="size-20 shrink-0" />
        <p className="min-w-0 flex-1 font-extrabold text-lg">
          {pergunta} {guardada}
        </p>
        <ZappyOuvirButton
          compacto
          textos={[titulo, pergunta, 'O daqui ou o outro?', guardada]}
          className="fx-ouvir shrink-0"
        />
      </div>
      <fieldset className="m-0 mt-4 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
        <legend className="sr-only">{pergunta}</legend>
        {(
          [
            { id: 'daqui', nome: 'O daqui', cor: '#1b5cf3', degrau: '#1343b8' },
            { id: 'outra', nome: 'O outro', cor: '#6d3bf5', degrau: '#4a22b8' },
          ] as const
        ).map(({ id, nome, cor, degrau }) => {
          const versao = versoes[id]
          const marcada = escolhida === id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={marcada}
              disabled={trocando}
              onClick={() => setEscolhida(id)}
              className="fx-bloco text-left"
              style={
                {
                  '--fx-cor': cor,
                  '--fx-degrau': degrau,
                  ...(marcada ? { outline: '5px solid #ffc02e', outlineOffset: '3px' } : {}),
                } as CSSProperties
              }
            >
              {versao.capa ? (
                <img src={versao.capa} alt="" className="block h-36 w-full bg-white object-cover" />
              ) : (
                <span aria-hidden className="grid h-36 w-full place-items-center bg-black/15">
                  <Icone className="size-14" strokeWidth={2.2} />
                </span>
              )}
              <span className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="sz-display block text-2xl">{nome}</span>
                  {versao.quando ? (
                    <span className="block font-extrabold">{quandoFoi(versao.quando)}</span>
                  ) : null}
                </span>
                <span
                  aria-hidden
                  className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[#101a33]"
                >
                  {marcada ? (
                    <Check className="size-6" strokeWidth={3} />
                  ) : (
                    <Pointer className="size-6" />
                  )}
                </span>
              </span>
            </button>
          )
        })}
      </fieldset>
      {aviso ? (
        <p role="alert" className="mt-3 font-extrabold text-destructive">
          {aviso}
        </p>
      ) : null}
    </Dialog>
  )
}
