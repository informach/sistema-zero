import type { SchoolClassGameRooms } from '@sistemazero/core/multiplayer/school-rooms'
import { logDetail, logTitle, roomDetail, roomTitle } from '@/lib/school-game-rooms'
import { ErrorCard } from '../escola-ui'
import { GameRoomCloseButton, GameRoomRemoveButton } from './turma-salas-de-jogo-actions'

/**
 * Multiplayer na escola (prancha Escola-Turma-Salas): a aba "Salas de jogo · N" da turma (P2), só
 * com o combinado ligado. As salas abertas agora, quem está em cada uma (quem abriu a sala não sai
 * por "tirar": a sala dele se encerra), o registro de hoje (encerrar e tirar, com quem fez e o
 * motivo) e como funciona. O professor vê só as turmas dele; a coordenação vê todas; a gestão não
 * vê esta aba (ela vê a Visão da unidade).
 */
export function GameRoomsTab({
  classId,
  rooms,
}: {
  classId: string
  /** `null` quando a leitura não veio agora. */
  rooms: SchoolClassGameRooms | null
}) {
  return (
    <div className="escola-cols">
      <div className="escola-wide">
        {rooms === null ? (
          <ErrorCard title="As salas de jogo da turma não carregaram agora." />
        ) : (
          <>
            <section className="escola-card" aria-labelledby="salas-abertas">
              <h2 id="salas-abertas">{`Salas abertas agora (${rooms.rooms.length})`}</h2>
              {rooms.rooms.length === 0 ? (
                <p className="escola-sub">Nenhuma sala aberta nesta turma agora.</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
                  {rooms.rooms.map((room) => (
                    <li key={room.roomId} className="escola-soft" data-sala={room.roomId}>
                      <div className="escola-row" style={{ borderTop: 0 }}>
                        <div className="escola-grow">
                          <p className="escola-b">{roomTitle(room)}</p>
                          <p className="escola-sm escola-sub">{roomDetail(room)}</p>
                        </div>
                        <GameRoomCloseButton classId={classId} room={room} />
                      </div>
                      <ul style={{ listStyle: 'none', margin: '0 0 0 16px', padding: 0 }}>
                        {room.players.map((player) => (
                          <li key={player.profileId} className="escola-row">
                            <div className="escola-grow">
                              <p>
                                <b>{player.label ?? 'Colega'}</b>
                                {player.author ? (
                                  <span className="escola-sub"> abriu a sala</span>
                                ) : null}
                              </p>
                            </div>
                            {player.author ? null : (
                              <GameRoomRemoveButton
                                classId={classId}
                                room={room}
                                profileId={player.profileId}
                                label={player.label ?? 'o aluno'}
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="escola-card" aria-labelledby="salas-hoje">
              <h2 id="salas-hoje">Hoje</h2>
              {rooms.today.length === 0 ? (
                <p className="escola-sub">Nenhuma sala encerrada pela escola hoje.</p>
              ) : (
                rooms.today.map((entry) => (
                  <div className="escola-row" key={entry.id}>
                    <div className="escola-grow">
                      <p className="escola-b">{logTitle(entry)}</p>
                      <p className="escola-sm escola-sub">{logDetail(entry)}</p>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>
      <aside className="escola-narrow">
        <section className="escola-card" aria-labelledby="salas-como">
          <h2 id="salas-como">Como funciona</h2>
          <p>
            Os alunos jogam só com colegas desta turma, cada um no próprio tablet. Cada aluno abre
            até 3 salas, e cada sala tem até 4 pessoas.
          </p>
          <p>
            A conversa é só com as reações prontas. Quando um aluno denuncia, a equipe do Sistema
            Zero analisa.
          </p>
          <p>
            A sala fecha sozinha 2 minutos depois que todo mundo sai, e quando acaba o tempo do
            tablet.
          </p>
          <p className="escola-sm escola-sub">
            Para desligar as salas desta turma, use{' '}
            <a href={`/turmas/${classId}?parte=combinados`}>Combinados</a>.
          </p>
        </section>
      </aside>
    </div>
  )
}
