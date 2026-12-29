import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao, Janela, Ladrilho } from '@sistemazero/ui/kids'
import { Archive, Download, History, Pencil, Trash2, Users, Workflow } from 'lucide-react'
import type { usePensaBoard } from '../usePensaBoard'
import { useVersoesDoQuadro, versoesDe } from '../VersoesDoQuadro'

/** O que é do adulto na história da Faísca, em botões grandes e num lugar só. */
export function ParaUmAdulto({
  parada,
  aoMudarONome,
  aoVerVersoes,
  aoBaixar,
  aoAbrirQuadroLivre,
  tirar,
  onFechar,
}: {
  /** Guardando: baixar e olhar continuam valendo. */
  parada: boolean
  aoMudarONome?: () => void
  aoVerVersoes?: () => void
  aoBaixar: () => void
  aoAbrirQuadroLivre: () => void
  tirar?: { guarda: boolean; onClick: () => void }
  onFechar: () => void
}) {
  return (
    <Janela
      titulo="Para um adulto"
      simbolo={<Ladrilho icone={Users} cor="noite" />}
      aEsquerda
      onFechar={onFechar}
    >
      <div className="pz-do-adulto">
        {aoMudarONome ? (
          <Botao papel="outro" icone={Pencil} cheio disabled={parada} onClick={aoMudarONome}>
            Mudar o nome
          </Botao>
        ) : null}
        {aoVerVersoes ? (
          <Botao papel="outro" icone={History} cheio onClick={aoVerVersoes}>
            Versões guardadas
          </Botao>
        ) : null}
        <Botao papel="outro" icone={Download} cheio onClick={aoBaixar}>
          Baixar uma cópia
        </Botao>
        <Botao papel="outro" icone={Workflow} cheio onClick={aoAbrirQuadroLivre}>
          Abrir o quadro livre
        </Botao>
        {tirar ? (
          <Botao
            papel={tirar.guarda ? 'outro' : 'tirar'}
            icone={tirar.guarda ? Archive : Trash2}
            cheio
            disabled={parada}
            onClick={tirar.onClick}
          >
            {tirar.guarda ? 'Tirar daqui' : 'Apagar este quadro'}
          </Botao>
        ) : null}
      </div>
    </Janela>
  )
}

/** As versões do quadro numa janela: na história não há painel do lado. */
export function JanelaDasVersoes({
  estado,
  agora,
  parada,
  aoVoltar,
  onFechar,
}: {
  estado: ReturnType<typeof usePensaBoard>
  agora: PensaBoardDocument
  parada: boolean
  aoVoltar: (documento: PensaBoardDocument) => void
  onFechar: () => void
}) {
  const { lista, voltar } = useVersoesDoQuadro({ ...versoesDe(estado), agora, parada, aoVoltar })
  return (
    <Janela titulo="Versões guardadas" aEsquerda onFechar={onFechar} acoes={voltar}>
      {lista}
    </Janela>
  )
}
