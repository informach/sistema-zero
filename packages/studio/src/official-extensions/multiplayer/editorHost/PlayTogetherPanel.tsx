/**
 * A aba "Jogar junto" da criança (MP-45, prancha "Estúdio: aba Jogar junto" da proposta aprovada em
 * 23/12/2026): a mesma seção da sala online da equipe, com o texto da criança, sem o laboratório de
 * quatro telas. Só monta quando o host liberou as salas da criança e passou o adaptador; quem decide
 * se a sala abre é o servidor (o direito do editor, a chave dos pais e o limite do dia).
 */
import type { JSX } from 'react'
import { useProjectStore } from '../../../state/projectStore'
import { useStudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { labSupport } from './labInputs'
import { OnlineRoomSection } from './OnlineRoomSection'

export function PlayTogetherPanel(): JSX.Element | null {
  const online = useStudioMultiplayerOnline()
  // Primitivo no seletor: um objeto novo a cada leitura faria o painel renderizar sem parar.
  const supported = useProjectStore((s) => (s.project ? labSupport(s.project).ok : false))
  if (!online) return null
  return (
    <div className="flex flex-col gap-3 text-sm" data-multiplayer-play-together="">
      <OnlineRoomSection online={online} supported={supported} variant="child" />
    </div>
  )
}

export default PlayTogetherPanel
