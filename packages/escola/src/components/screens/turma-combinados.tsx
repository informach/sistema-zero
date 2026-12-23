import { rankingMonthName } from '@sistemazero/core/age-bands'
import type { SchoolClassRankingStaffView, SchoolClassView } from '@sistemazero/core/institutions'
import type { SchoolClassGameRooms } from '@sistemazero/core/multiplayer/school-rooms'
import { plural } from '@/lib/escola-format'
import { Chip, ErrorCard, IconList, Tip } from '../escola-ui'
import { ClassRankingSwitch } from './turma-ranking-switch'
import { GameRoomsSwitch } from './turma-salas-de-jogo-actions'

/**
 * Trilhas por faixa (U3, prancha GE-Turma): a aba Combinados da turma. O ranking da turma nos
 * tablets: a chave (quem dá aula na turma e quem organiza a escola decidem), quantos alunos a
 * família tirou (sem dizer quem) e o ranking do mês com o apelido e o nome do cadastro. Ao lado, como
 * o ranking funciona na escola.
 */
/** "Dezembro" (o mês do ranking, com a inicial maiúscula); fora do formato, "Este mês". */
function monthTitle(monthKey: string): string {
  const month = rankingMonthName(monthKey)
  return month ? month.charAt(0).toUpperCase() + month.slice(1) : 'Este mês'
}

export function CombinadosTab({
  klass,
  ranking,
  gameRooms,
}: {
  klass: SchoolClassView
  /** `null` quando a leitura do ranking não deu certo agora. */
  ranking: SchoolClassRankingStaffView | null
  /**
   * Multiplayer na escola: as salas de jogo da turma (o combinado). Ausente para quem não cuida das
   * salas (a gestão); `null` quando a leitura não veio agora.
   */
  gameRooms?: SchoolClassGameRooms | null
}) {
  const on = ranking?.enabled === true
  return (
    <div className="escola-cols">
      <div className="escola-wide">
        <section className="escola-card" aria-labelledby="ranking-turma">
          <h2 id="ranking-turma">Ranking da turma</h2>
          <ClassRankingSwitch classId={klass.id} enabled={klass.rankingEnabled} />
          {klass.ageBand === 'faisca' ? (
            <Tip icon="info">
              Na faixa Faísca, o ranking começa desligado para cada aluno (o guia pede não fazer
              competição nessa idade). Só aparece quem a família ligar.
            </Tip>
          ) : null}
          {on && ranking.hiddenCount > 0 ? (
            <Tip icon="info">
              {`${plural(ranking.hiddenCount, 'aluno não aparece', 'alunos não aparecem')}: a família desligou o ranking ou a faixa começa sem ele. ${ranking.hiddenCount === 1 ? 'Ele continua' : 'Eles continuam'} ganhando XP normalmente, e ninguém da turma sabe quem ${ranking.hiddenCount === 1 ? 'é' : 'são'}.`}
            </Tip>
          ) : null}
        </section>
        {gameRooms === undefined ? null : (
          <section className="escola-card" aria-labelledby="salas-de-jogo-turma">
            <h2 id="salas-de-jogo-turma">Salas de jogo da turma</h2>
            {gameRooms === null ? (
              <p className="escola-sub">As salas de jogo da turma não carregaram agora.</p>
            ) : (
              <GameRoomsSwitch classId={klass.id} enabled={gameRooms.enabled} />
            )}
          </section>
        )}
        {klass.rankingEnabled && ranking === null ? (
          <ErrorCard title="O ranking da turma não abriu agora." />
        ) : null}
        {on ? (
          <section className="escola-card" aria-labelledby="ranking-mes">
            <div className="escola-spread">
              <h2 id="ranking-mes">{monthTitle(ranking.monthKey)}</h2>
              <Chip tone="mute">
                {plural(ranking.entries.length, 'aluno no ranking', 'alunos no ranking')}
              </Chip>
            </div>
            {ranking.entries.length === 0 ? (
              <p className="escola-sub">Ninguém da turma aparece no ranking agora.</p>
            ) : (
              <ol className="escola-ranking">
                {ranking.entries.map((entry) => (
                  <li key={entry.enrollmentId}>
                    <span className="escola-ranking-pos">{entry.position}</span>
                    <span className="escola-ranking-face" aria-hidden="true">
                      {entry.firstName.charAt(0).toUpperCase()}
                    </span>
                    <span className="escola-ranking-name">
                      <b>{entry.firstName}</b>
                      <span className="escola-sm">{entry.name}</span>
                    </span>
                    <b className="escola-ranking-xp">{`${entry.xp.toLocaleString('pt-BR')} XP`}</b>
                  </li>
                ))}
              </ol>
            )}
            <p className="escola-sm escola-sub">
              Você vê o nome de cada aluno. No tablet, os colegas veem só o primeiro nome e a
              inicial do sobrenome.
            </p>
          </section>
        ) : null}
      </div>
      <aside className="escola-narrow">
        <section className="escola-card" aria-labelledby="ranking-como">
          <h2 id="ranking-como">Como funciona na escola</h2>
          <IconList
            icon="check"
            items={[
              'A turma nova vem com o ranking desligado, a não ser que a escola ligue ao criar.',
              'Conta o XP do mês de tudo o que o aluno faz, na escola e em casa.',
              'A escolha da família vale aqui também: quem a família tirou do ranking não aparece.',
              'Na faixa Faísca, cada aluno começa fora do ranking (o padrão da faixa).',
            ]}
          />
        </section>
      </aside>
    </div>
  )
}
