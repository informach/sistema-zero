import type { Semente } from '@sistemazero/arquipelago-contracts'
import { MORADA_CATALOG, type MoradaInstance } from '@sistemazero/avatar-quarto/morada/catalog'
import { useEffect, useState } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { casaMoradaStore } from '../estado/morada'
import { climaEfetivo, regarComSede } from '../sistemas/clima'
import { gestoDePlantar, pedirGesto } from '../sistemas/gestos'
import { estagio, falaDeQuandoColhe, geladeiraEm, plantar, regar } from '../sistemas/horta'
import { ITENS, remover } from '../sistemas/itens'
import { plantingId } from '../sistemas/morada'
import { moradaRestModes } from '../sistemas/morada-descanso'
import { colherNaIlha } from '../sistemas/primeiro-pedido'

/** A casa nativa cobre a cena antiga, com seu próprio avatar e física. Os painéis continuam sendo os do jogo. */
export function SeatActions({
  instance,
  readonly,
}: {
  instance: MoradaInstance
  readonly: boolean
}) {
  const { loja, plataforma } = useJogo()
  const casa = casaMoradaStore(loja, plataforma)
  const resting = useEstado((s) => s.descanso)
  const piece = MORADA_CATALOG.pieces[instance.pieceId]
  const modes = piece ? moradaRestModes(piece) : []
  const seat = modes.includes('sentar')
  const bed = modes.includes('deitar')
  if (readonly) return <p>Aqui você só olha.</p>
  return (
    <>
      {resting ? (
        <>
          <p>
            {resting === 'deitar'
              ? 'Descansando. A energia volta mais depressa.'
              : 'Descansando. A energia volta devagar.'}
          </p>
          <button type="button" className="arq-botao" onClick={() => casa.getState().stopRest()}>
            Levantar
          </button>
        </>
      ) : null}
      {seat ? (
        <button
          type="button"
          className="arq-botao"
          onClick={() => casa.getState().rest(instance.id, 'sentar')}
        >
          Descansar sentado
        </button>
      ) : null}
      {bed ? (
        <button
          type="button"
          className="arq-botao"
          onClick={() => casa.getState().rest(instance.id, 'deitar')}
        >
          Deitar e recuperar energia
        </button>
      ) : null}
    </>
  )
}

export function PlotAction({
  instance,
  readonly,
}: {
  instance: MoradaInstance
  readonly: boolean
}) {
  const { loja, movimento } = useJogo()
  const garden = useEstado((s) => s.salvamento.horta)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const index = garden.findIndex((c) => c.id === plantingId(instance.id))
  const plot = garden[index]
  if (!plot) return <p>Guarde a casa para preparar este canteiro.</p>
  const phase = estagio(plot, now, geladeiraEm(loja.getState().salvamento))
  function act() {
    const antes = loja.getState().salvamento.horta[index]
    loja.getState().mudar((save) => {
      const c = save.horta[index]
      if (!c) return save
      const now = new Date()
      const phase = estagio(c, now.getTime(), geladeiraEm(save))
      const horta = [...save.horta]
      if (phase === 'vazio') {
        const seed = (['alface', 'tomate', 'milho'] as Semente[]).find(
          (s) => (save.inventario[`semente-${s}`] ?? 0) > 0,
        )
        const inv = seed && remover(save.inventario, `semente-${seed}`)
        const next = seed && plantar(c, seed, now)
        if (next && inv) {
          horta[index] = next
          return { ...save, horta, inventario: inv }
        }
      }
      if (phase === 'semente') {
        const next = regar(c, now)
        if (next) {
          horta[index] = next
          return { ...save, horta }
        }
      }
      if (phase === 'maduro') {
        const r = colherNaIlha(save, index, now, loja.getState().jornada)
        if (r.ok) return r.salvamento
        loja.getState().dizer('A mochila está cheia. A colheita continua no canteiro.')
      }
      const next = regarComSede(
        c,
        now,
        climaEfetivo(loja.getState(), now.getTime()),
        geladeiraEm(save),
      )
      if (next) {
        horta[index] = next
        return { ...save, horta }
      }
      return save
    })
    // O gesto do que mudou no canteiro: plantou (na terra baixa ou na alta), regou com o regador,
    // ou colheu (pega do chão).
    const depois = loja.getState().salvamento.horta[index]
    if (!antes || !depois || antes === depois) return
    if (!antes.semente && depois.semente) {
      // A altura da terra: o ponto `plantar` da arte (pontos de jogo) ou, sem ele, o topo da peça.
      const peca = MORADA_CATALOG.pieces[instance.pieceId]
      const ponto = Object.entries(peca?.points ?? {}).find(([nome]) => nome.startsWith('plantar'))
      const terra = ponto?.[1].position[1] ?? peca?.max[1] ?? 0
      pedirGesto(movimento, gestoDePlantar(terra))
    } else if (antes.semente && !depois.semente) pedirGesto(movimento, 'PegarDoChao')
    else if (depois.regadoEm !== antes.regadoEm) pedirGesto(movimento, 'Regar', 'mao_regador')
  }
  return (
    <>
      <p>{plot.semente ? ITENS[plot.semente]?.nome : 'Canteiro vazio'}</p>
      <p>{falaDeQuandoColhe(plot, now, geladeiraEm(loja.getState().salvamento))}</p>
      <button type="button" className="arq-botao" disabled={readonly} onClick={act}>
        {phase === 'vazio' ? 'Plantar' : phase === 'maduro' ? 'Colher' : 'Regar'}
      </button>
    </>
  )
}
