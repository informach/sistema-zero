import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import type { ImpersonationMode } from '@sistemazero/member-shell/lib/types'
import { ateQuando, frasesDaFaixaDaEquipe } from '@/lib/estados'

/**
 * "Equipe olhando a sua área" (prancha `Estados`, padrão 7): a faixa da sessão de suporte no topo
 * de toda tela do Família, com as frases para QUEM ESTÁ OLHANDO (a equipe; decisão da dona,
 * 17/12/2026). O tom de atenção para olhar e o de erro para editar, como a prancha. "até 15:42" só
 * com o fim da sessão (`fim`): hoje o `act` da sessão não traz o fim, e o horário não aparece.
 */
export function FaixaDaEquipe({
  primeiroNome,
  studentName,
  actorName,
  mode,
  fim,
}: {
  /** O primeiro nome da pessoa da conta ("Mariana"); sem ele, "desta pessoa". */
  primeiroNome: string | null
  studentName: string
  actorName: string
  mode: ImpersonationMode
  fim?: string | null
}) {
  const frases = frasesDaFaixaDaEquipe(primeiroNome)
  return (
    <ImpersonationBanner
      skin="mesa"
      studentName={studentName}
      actorName={actorName}
      mode={mode}
      until={ateQuando(fim) ?? undefined}
      readonlyText={
        <>
          <strong className="font-extrabold">{frases.olhar.forte}</strong> {frases.olhar.resto}
        </>
      }
      writeText={
        <>
          <strong className="font-extrabold">{frases.mudar.forte}</strong>
          {frases.mudar.resto}
        </>
      }
    />
  )
}
