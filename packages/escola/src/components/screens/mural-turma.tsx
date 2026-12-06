import {
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolWallReviewItemView,
  type SchoolWallReviewView,
} from '@sistemazero/core/institutions'
import { wallItemDetail, wallPendingNotes } from '@/lib/school-wall'
import { Chip, type ChipTone, ErrorCard, IconList } from '../escola-ui'
import { WallPostActions } from './mural-actions'

/**
 * C4 (Sistema Zero Escola, S03), P2 aba "Mural da turma": os jogos que os alunos mandaram pela aula
 * esperando a decisão e os que estão no mural da escola. Só a turma da página, só quem a pessoa
 * alcança (o professor, as turmas dele). Sem comentários, reações, anexos nem avisos.
 */
const STATE: Record<SchoolWallReviewItemView['state'], { tone: ChipTone; label: string }> = {
  esperando: { tone: 'wait', label: 'Esperando você' },
  no_mural: { tone: 'ok', label: 'No mural' },
  mudou: { tone: 'bad', label: 'Mudou depois do envio' },
  recusado: { tone: 'mute', label: 'Não aprovado' },
  retirado: { tone: 'mute', label: 'Saiu do mural' },
}

const WALL_RULES = [
  'Os jogos chegam pela aula, com "Mandar para o mural da escola".',
  'Colegas e mural só veem o apelido do crachá.',
  'Sem comentários, reações nem anexos no mural.',
]

function WallItem({ item, list }: { item: SchoolWallReviewItemView; list: 'pending' | 'onWall' }) {
  const state = STATE[item.state]
  return (
    <div className="escola-row" style={{ alignItems: 'flex-start' }}>
      <div className="escola-grow" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="escola-spread">
          <p className="escola-b">{item.title}</p>
          <Chip tone={state.tone}>{state.label}</Chip>
        </div>
        <p className="escola-sm escola-sub">{wallItemDetail(item)}</p>
        {item.state === 'mudou' ? (
          <p className="escola-sm escola-sub">{SCHOOL_WALL_STAFF_TEXTS.changed}</p>
        ) : null}
        <WallPostActions item={item} list={list} />
      </div>
    </div>
  )
}

export function WallTab({ wall }: { wall: SchoolWallReviewView | null }) {
  return (
    <div className="escola-cols">
      <div className="escola-wide">
        {wall === null ? (
          <ErrorCard title={SCHOOL_WALL_STAFF_TEXTS.unavailable} />
        ) : (
          <>
            <section className="escola-card" aria-labelledby="p2-mural-esperando">
              <h2 id="p2-mural-esperando">{SCHOOL_WALL_STAFF_TEXTS.pendingTitle}</h2>
              {wallPendingNotes(wall).map((note) => (
                <p key={note} className="escola-sm escola-sub">
                  {note}
                </p>
              ))}
              {wall.pending.length === 0 ? (
                <p className="escola-sub">{SCHOOL_WALL_STAFF_TEXTS.noPending}</p>
              ) : (
                wall.pending.map((item) => <WallItem key={item.id} item={item} list="pending" />)
              )}
            </section>
            <section className="escola-card" aria-labelledby="p2-mural-no-mural">
              <h2 id="p2-mural-no-mural">{SCHOOL_WALL_STAFF_TEXTS.onWallTitle}</h2>
              {wall.onWall.length === 0 ? (
                <p className="escola-sub">{SCHOOL_WALL_STAFF_TEXTS.noOnWall}</p>
              ) : (
                wall.onWall.map((item) => <WallItem key={item.id} item={item} list="onWall" />)
              )}
            </section>
          </>
        )}
      </div>
      <div className="escola-narrow">
        <section className="escola-card" aria-labelledby="p2-mural-regras">
          <h3 id="p2-mural-regras">Como funciona o mural</h3>
          <p className="escola-sm escola-sub">{SCHOOL_WALL_STAFF_TEXTS.rules}</p>
          <IconList items={WALL_RULES} icon="check" tone="ok" />
        </section>
      </div>
    </div>
  )
}
