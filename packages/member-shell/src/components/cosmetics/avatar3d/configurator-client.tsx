'use client'

import type { MoldeDoVestuario } from '@sistemazero/arquipelago-contracts'
import type { AgeBand } from '@sistemazero/core/age-bands'
import dynamic from 'next/dynamic'
import { createContext, useContext } from 'react'
import { type AvatarReturnPath, rotuloDaVolta } from '../../../lib/avatar-return'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
import { MesaFechada } from '../kids/mesa'
import type { CosmeticsSkin } from '../skin'

/** O Voltar da espera: a tela de espera do `dynamic` não recebe props. */
const VoltaDaEspera = createContext<{ rotulo: string; voltar: () => void } | null>(null)

/**
 * Carrega o configurador 3D SÓ no cliente (`ssr:false`): three/fiber/drei + o `<Canvas>`
 * não rodam no SSR e o chunk pesado só baixa nesta rota. Espelha o `studio-full-client`.
 * ⚠️ São DOIS `dynamic`: a tela de espera do `dynamic` não recebe props (o adulto não pode ver o
 * Zappy nem o texto do Kids enquanto o 3D baixa) e a tela adulta mora num módulo próprio (o Kids
 * não a baixa).
 */
const AvatarConfigurator = dynamic(
  () => import('./configurator').then((m) => m.AvatarConfigurator),
  { ssr: false, loading: () => <ConfiguratorLoading /> },
)
const AdultAvatarConfiguratorLoader = dynamic(
  () => import('./configurator-adult-entry').then((m) => m.AdultAvatarConfiguratorEntry),
  { ssr: false, loading: () => <AdultConfiguratorLoading /> },
)

function AdultConfiguratorLoading() {
  return (
    <div className="sz-cos-av" data-state="loading">
      <p role="status" className="sz-cos-muted text-[17px]">
        Carregando o seu avatar…
      </p>
    </div>
  )
}

/** A mesma mesa fechada de quando o personagem é lido: no celular, o Voltar é a única saída. */
function ConfiguratorLoading() {
  const volta = useContext(VoltaDaEspera)
  return (
    <MesaFechada
      montando="personagem"
      titulo="Meu personagem"
      voltar={volta?.rotulo}
      onVoltar={volta?.voltar}
    >
      <EsperaDaFaixa ferramenta="personagem" />
    </MesaFechada>
  )
}

/** `skin="adult"`: a pele da comunidade adulta (padrão: a do Kids). */
export function AvatarConfiguratorClient({
  returnTo,
  skin = 'kids',
  onReturn,
  festa,
  faixa,
  rostos,
}: {
  returnTo: AvatarReturnPath
  skin?: CosmeticsSkin
  onReturn?: (saved: boolean) => void
  festa?: MoldeDoVestuario['festa']
  /** No Kids. Sem ela, a que o Kids pôs na raiz do documento. */
  faixa?: AgeBand | null
  /** Os rostos da pergunta "Quais roupas você quer ver?" (as imagens moram no app). */
  rostos?: { menina: string; menino: string }
}) {
  // O tema escuro não existe nesta plataforma desde 11/09/2026.
  if (skin === 'adult')
    return (
      <AdultAvatarConfiguratorLoader
        dark={false}
        returnTo={returnTo}
        onReturn={onReturn}
        festa={festa}
      />
    )
  const volta = {
    rotulo: rotuloDaVolta(returnTo, Boolean(onReturn)),
    voltar: () => (onReturn ? onReturn(false) : window.location.assign(returnTo)),
  }
  return (
    <VoltaDaEspera.Provider value={volta}>
      <AvatarConfigurator
        faixa={faixa}
        returnTo={returnTo}
        onReturn={onReturn}
        festa={festa}
        rostos={rostos}
      />
    </VoltaDaEspera.Provider>
  )
}
