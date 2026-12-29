import { rankingMonthName } from '@sistemazero/core/age-bands'
import type { SchoolClassRankingStudentView } from '@sistemazero/core/institutions'
import { Botao, Cabecalho, Cartao, Nota, Recado } from '@sistemazero/member-shell/components/kids'
import { ListChecks, Zap } from 'lucide-react'
import Link from 'next/link'
import { Lugar } from '../kids/espaco/lugar'

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o ranking da turma no tablet da escola. O XP do mês de
 * cada colega pelo apelido do crachá, a linha do próprio aluno em destaque ("você") e como ganhar
 * mais XP. Desligado (ou o aluno fora do ranking), a tela diz isso sem mostrar ninguém.
 */
export function SchoolClassRankingView({
  ranking,
}: {
  /** `null` quando a leitura não veio agora. */
  ranking: SchoolClassRankingStudentView | null
}) {
  const on = ranking?.enabled === true ? ranking : null
  const me = on?.entries.find((entry) => entry.isMe) ?? null
  const month = on ? rankingMonthName(on.monthKey) : null
  const subtitle = on
    ? `${on.className} · o XP de ${month ?? 'este mês'}.${me ? ` Você está em ${me.position}º!` : ''}`
    : null
  return (
    <>
      <Cabecalho titulo="Ranking da turma" frase={subtitle} ouvir={null} />
      {ranking === null ? (
        <Recado titulo="O ranking da turma não abriu agora." ouvir={null}>
          Tente de novo daqui a pouco.
        </Recado>
      ) : !on ? (
        <Recado titulo="O ranking da turma não está aparecendo para você agora." ouvir={null} />
      ) : on.entries.length === 0 ? (
        <Recado titulo="Ninguém da turma ganhou XP neste mês ainda." pose="happy" ouvir={null}>
          Que tal começar?
        </Recado>
      ) : (
        <Cartao
          como="section"
          aria-label={`Ranking da turma ${on.className}`}
          className="kz-placar"
        >
          <ol>
            {on.entries.map((entry, index) => (
              // O tablet não recebe id de ninguém (só o apelido e `isMe`), e a lista não muda de
              // ordem depois de pronta: a posição na lista é a chave estável.
              // biome-ignore lint/suspicious/noArrayIndexKey: sem id por desenho (privacidade)
              <Lugar key={index} pessoa={entry} xp={entry.xp} />
            ))}
          </ol>
        </Cartao>
      )}
      <Nota icone={Zap} cor="amarelo">
        <b className="kz-nome block">Como ganhar mais XP</b>
        Termine as atividades da professora, complete trilhas e tente os desafios. Desafio vale em
        dobro!
      </Nota>
      <Botao
        como={Link}
        papel="seguir"
        icone={ListChecks}
        className="self-start"
        href="/escola/atividades"
        prefetch={false}
      >
        Ver atividades
      </Botao>
    </>
  )
}
