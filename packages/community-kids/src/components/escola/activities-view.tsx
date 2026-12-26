import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { Botao, Cabecalho, Cartao, Recado, Selo } from '@sistemazero/member-shell/components/kids'
import { Mail, Play } from 'lucide-react'
import Link from 'next/link'
import { schoolActivityMeta, schoolActivityTitle } from '@/lib/school-tablet'
import { Parte } from '../kids/moldura/parte'

function SchoolCard({ activity }: { activity: SchoolStudentActivityView }) {
  const titulo = schoolActivityTitle(activity.content)
  const novos = activity.unreadMessages
  return (
    <Cartao
      como="li"
      className="flex flex-col gap-[calc(var(--fx-vao)*0.6)] sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <h3 className="kz-nome">{titulo}</h3>
        <p className="kz-apoio">{schoolActivityMeta(activity)}</p>
        <p>A professora vê só este trabalho.</p>
        {novos > 0 ? (
          <Selo tipo="novo" icone={Mail}>
            {novos === 1 ? '1 recado novo da professora' : `${novos} recados novos da professora`}
          </Selo>
        ) : null}
      </div>
      <Botao
        como={Link}
        papel="seguir"
        icone={Play}
        href={`/escola/atividades/${activity.id}`}
        prefetch={false}
      >
        Continuar
        <span className="sr-only">{` ${titulo}`}</span>
      </Botao>
    </Cartao>
  )
}

/**
 * Lote K (K7): Atividades no tablet da escola, só o "Da escola". Em casa, a mesma lista mora em
 * "Para fazer" (`kids/para-fazer/tela.tsx`), com o que a família pediu.
 */
export function ActivitiesView({
  activities,
  institutionName = null,
}: {
  /** `null` quando a leitura falhou: a tela diz em texto, nunca mostra a lista vazia. */
  activities: readonly SchoolStudentActivityView[] | null
  institutionName?: string | null
}) {
  return (
    <>
      <Cabecalho titulo="Atividades" frase="O que a sua professora pediu para você." ouvir={null} />
      {activities === null ? (
        <Recado titulo="As atividades da escola não carregaram agora." ouvir={null}>
          Tente de novo daqui a pouco ou chame a professora.
        </Recado>
      ) : activities.length === 0 ? (
        <Recado titulo="Nada para fazer agora" pose="happy" ouvir={null}>
          Quando a professora pedir uma atividade, ela aparece aqui.
        </Recado>
      ) : (
        <Parte
          id="k7-da-escola"
          titulo="Da escola"
          lado={institutionName ? <Selo>{institutionName}</Selo> : null}
        >
          <ul className="kz-lista">
            {activities.map((activity) => (
              <SchoolCard key={activity.id} activity={activity} />
            ))}
          </ul>
        </Parte>
      )}
    </>
  )
}
