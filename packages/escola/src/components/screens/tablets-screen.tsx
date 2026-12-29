import type { SchoolDeviceView } from '@sistemazero/core/institutions'
import { daysSince, formatShortDay, formatWhen, plural } from '@/lib/escola-format'
import { Chip, type ChipTone, EmptyCard, ErrorCard, PageHead } from '../escola-ui'
import { DeviceCodeForm, RevokeDeviceButton } from './tablets-actions'

/**
 * G11 Tablets da escola (gestão e coordenação): os tablets com a situação em texto, preparar um
 * tablet com o código de 10 minutos e desligar o perdido ou trocado.
 */
export interface DevicesData {
  now: string
  devices: SchoolDeviceView[] | null
}

export function deviceSituation(
  device: SchoolDeviceView,
  now: Date,
): { tone: ChipTone; text: string } {
  switch (device.status) {
    case 'pronto':
      return { tone: 'ok', text: 'Pronto' }
    case 'sem_uso':
      return {
        tone: 'wait',
        text: `Sem uso há ${plural(daysSince(device.lastEntryAt ?? device.createdAt, now), 'dia', 'dias')}`,
      }
    case 'vencido':
      return { tone: 'wait', text: device.statusLabel || 'Precisa preparar de novo' }
    default:
      return {
        tone: 'bad',
        text: device.revokedAt ? `Desligado em ${formatShortDay(device.revokedAt)}` : 'Desligado',
      }
  }
}

export function TabletsView({ data }: { data: DevicesData }) {
  const now = new Date(data.now)
  const devices = data.devices
  const ready = devices?.filter((d) => d.status === 'pronto').length ?? 0
  return (
    <>
      <PageHead
        title="Tablets da escola"
        subtitle={
          devices
            ? `O crachá só funciona nos tablets preparados aqui. ${plural(devices.length, 'tablet', 'tablets')} · ${plural(ready, 'pronto', 'prontos')}.`
            : 'O crachá só funciona nos tablets preparados aqui.'
        }
        actions={
          <a className="escola-btn2" href="/alunos/impressos">
            Bilhetes e crachás
          </a>
        }
      />
      <div className="escola-cols">
        <div className="escola-wide">
          {devices === null ? (
            <ErrorCard title="A lista dos tablets não carregou agora." />
          ) : devices.length === 0 ? (
            <EmptyCard
              title="Nenhum tablet preparado ainda"
              text="Cada tablet leva 2 minutos, com o tablet na mão. Gere o código ao lado e digite no tablet."
            />
          ) : (
            <section className="escola-card" aria-label="Tablets">
              <div className="escola-scroll">
                <table className="escola-table">
                  <thead>
                    <tr>
                      <th scope="col">Tablet</th>
                      <th scope="col">Onde fica</th>
                      <th scope="col">Última entrada</th>
                      <th scope="col">Situação</th>
                      <th scope="col">
                        <span className="escola-sr">O que fazer</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices.map((device) => {
                      const situation = deviceSituation(device, now)
                      return (
                        <tr key={device.id}>
                          <td className="escola-b">{device.label}</td>
                          <td>{device.location ?? 'Sem lugar'}</td>
                          <td>
                            {device.lastEntryAt
                              ? `${formatWhen(device.lastEntryAt, now)}${device.lastClassName ? ` · ${device.lastClassName}` : ''}`
                              : 'Ninguém entrou ainda'}
                          </td>
                          <td>
                            <Chip tone={situation.tone}>{situation.text}</Chip>
                          </td>
                          <td>
                            {device.status === 'desligado' ? null : (
                              <RevokeDeviceButton deviceId={device.id} label={device.label} />
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <section className="escola-card" aria-labelledby="tablets-como">
            <h2 id="tablets-como">Como o tablet da escola funciona</h2>
            <div className="escola-g2">
              <div className="escola-soft">
                <p className="escola-b">Só alunos desta escola</p>
                <p className="escola-sm escola-sub">
                  Entra quem tem crachá desta escola. Não tem área dos pais nem compra.
                </p>
              </div>
              <div className="escola-soft">
                <p className="escola-b">Sair é seguro</p>
                <p className="escola-sm escola-sub">
                  Ao sair, o tablet confere que tudo foi salvo e só então limpa. Parado por 10
                  minutos, sai sozinho.
                </p>
              </div>
              <div className="escola-soft">
                <p className="escola-b">Um aluno por vez</p>
                <p className="escola-sm escola-sub">
                  Cada tablet tem um aluno de cada vez, e cada aluno entra em um tablet só. O
                  próximo aluno não vê nada do anterior.
                </p>
              </div>
              <div className="escola-soft">
                <p className="escola-b">Tentativas</p>
                <p className="escola-sm escola-sub">
                  Até 10 tentativas de crachá a cada 10 minutos em cada tablet. A sala inteira usa a
                  mesma internet, então o limite é por tablet.
                </p>
              </div>
            </div>
          </section>
        </div>
        <div className="escola-narrow">
          <DeviceCodeForm />
          <section className="escola-card">
            <h3>Tablet perdido ou trocado</h3>
            <p className="escola-sm escola-sub">
              Toque em &quot;Desligar&quot; na lista. O tablet sai na hora e não aceita mais
              crachás. O que os alunos já salvaram não se perde.
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
