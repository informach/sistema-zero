'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Archive, ArrowRight, LifeBuoy, type LucideIcon, Route, Volume2 } from 'lucide-react'
import Link from 'next/link'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { dismissRenovation, isRenovationDismissed } from '@/lib/platform-renovation-visit'
import { JanelaDoExplorador } from './explorador/janela'
import { Ladrilho } from './explorador/pagina'
import { corDa, FaiscaBotao, type FaiscaParte } from './faisca/faisca-parts'
import { useFaixaDosEstados } from './faixa/estados-da-faixa-kids'
import { KidsMascot } from './mascot'

const OverlayContext = createContext({
  noticePending: false,
  guideOpen: false,
  setGuideOpen: (_open: boolean) => {},
})

export const useChildOverlayState = () => useContext(OverlayContext)

export function PlatformRenovationNotice({
  enabled,
  profileId,
  children,
}: {
  enabled: boolean
  profileId: string | null
  children: ReactNode
}) {
  const [decision, setDecision] = useState<{ profileId: string; dismissed: boolean } | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const noticePending =
    enabled && profileId !== null && (decision?.profileId !== profileId || !decision.dismissed)

  useEffect(() => {
    if (enabled && profileId)
      setDecision({ profileId, dismissed: isRenovationDismissed(profileId) })
  }, [enabled, profileId])

  const overlays = useMemo(
    () => ({ noticePending, guideOpen, setGuideOpen }),
    [noticePending, guideOpen],
  )
  function close() {
    if (!profileId) return
    dismissRenovation(profileId)
    setDecision({ profileId, dismissed: true })
  }

  const aberta = noticePending && decision?.profileId === profileId
  // O aviso mora fora do `PlatformSupports`: a faixa vem da raiz da página.
  const explorador = useFaixaDosEstados() === 'explorador'

  return (
    <OverlayContext.Provider value={overlays}>
      {children}
      {aberta && explorador ? <NovidadesDoExplorador onClose={close} /> : null}
      <Dialog
        open={aberta && !explorador}
        onClose={close}
        title="Tem novidade por aqui!"
        closeLabel="Fechar aviso"
        className="max-w-lg rounded-3xl"
        footer={
          <Button onClick={close} className="min-h-11 w-full sm:w-auto">
            Continuar
          </Button>
        }
      >
        <div className="flex flex-col gap-4 text-base leading-relaxed">
          <KidsMascot expression="happy" className="mx-auto size-20" />
          <p>Abra Aprender e escolha uma trilha para ver as aulas e as atividades.</p>
          <p>
            Em Criar, você encontra as ferramentas disponíveis no seu perfil. Alguns vídeos ainda
            mostram a versão antiga.
          </p>
          <p>Precisa de uma dica? Abra a ajuda para ver por onde começar.</p>
          <Link
            href="/como-fazer"
            prefetch={false}
            onClick={close}
            className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4"
          >
            Abrir a ajuda
          </Link>
        </div>
      </Dialog>
    </OverlayContext.Provider>
  )
}

const NOVIDADES: readonly {
  icone: LucideIcon
  cor: FaiscaParte
  titulo: string
  texto: string
}[] = [
  {
    icone: Route,
    cor: 'aprender',
    titulo: 'O caminho ganhou unidades',
    texto: 'Cada unidade da trilha tem o seu baú.',
  },
  {
    icone: Archive,
    cor: 'criar',
    titulo: 'Tirar daqui',
    texto: 'O que você tira espera 30 dias na caixa.',
  },
  {
    icone: Volume2,
    cor: 'inicio',
    titulo: 'Mais botões de Ouvir',
    texto: 'O Zappy lê a página com você.',
  },
]

/** O aviso do Explorador (24/12/2026, prancha Novidades): três novidades com figura e o Ouvir. */
function NovidadesDoExplorador({ onClose }: { onClose: () => void }) {
  return (
    <JanelaDoExplorador
      titulo="Tem novidade por aqui!"
      texto="Veja o que chegou para você:"
      arte={<KidsMascot expression="celebrating" className="size-24" />}
      ouvir={[
        'Tem novidade por aqui!',
        ...NOVIDADES.map(({ titulo, texto }) => `${titulo}. ${texto}`),
      ]}
      onClose={onClose}
      acoes={(fechar) => (
        <>
          <button
            type="button"
            onClick={fechar}
            className="fx-botao fx-botao--ex flex-1"
            style={corDa('inicio')}
          >
            <ArrowRight className="size-6" strokeWidth={2.75} aria-hidden />
            Continuar
          </button>
          <FaiscaBotao
            href="/como-fazer"
            branco
            className="fx-botao--ex text-(--sz-ink)!"
            icone={<LifeBuoy className="size-6" strokeWidth={2.4} aria-hidden />}
          >
            Ver a ajuda
          </FaiscaBotao>
        </>
      )}
    >
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {NOVIDADES.map(({ icone, cor, titulo, texto }) => (
          <li
            key={titulo}
            className="flex items-center gap-4 rounded-[1.25rem] bg-(--sz-ground-alt) px-4 py-3"
          >
            <Ladrilho icone={icone} cor={cor} />
            <span>
              <span className="block font-black text-lg leading-tight">{titulo}</span>
              <span className="block font-bold text-(--sz-ink-muted)">{texto}</span>
            </span>
          </li>
        ))}
      </ul>
    </JanelaDoExplorador>
  )
}
