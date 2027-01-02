import { Button } from '@sistemazero/molda/ui'
import { useState } from 'react'
import type { abrirBase } from '../ilhas'

type Publicacao = NonNullable<Awaited<ReturnType<typeof abrirBase>>['publicacao']>
export function PublicarIlhas({ servico, revisao }: { servico: Publicacao; revisao: number }) {
  const [plano, abrir] = useState<Awaited<ReturnType<Publicacao['conferir']>>>()
  const [voltar, destino] = useState('')
  const [estado, dizer] = useState('')
  const [pendente, aguardar] = useState(false)
  const anterior = plano?.painel.anteriores.find((v) => String(v.revisao) === voltar)
  const candidata = anterior?.conteudo ?? plano?.conteudo
  const ativa = plano?.painel.ativa
  const digest = anterior?.digest ?? plano?.hash
  const pos = (lista: typeof candidata, id: string) => {
    const p = lista?.pecas.find((p) => p.id === id)
    return p ? [p.x, p.z].join(', ') : 'original'
  }
  const alteradas = [
    ...new Set([...(ativa?.conteudo.pecas ?? []), ...(candidata?.pecas ?? [])].map((p) => p.id)),
  ].filter((id) => pos(ativa?.conteudo, id) !== pos(candidata, id))
  async function executar(publicar: boolean) {
    if (pendente) return
    aguardar(true)
    dizer('Conferindo…')
    try {
      if (publicar && plano) {
        const r = await plano.executar(anterior?.revisao)
        dizer('Revisão ' + r.revisao + ' confirmada em staging. Novas partidas usam esta versão.')
        abrir(undefined)
      } else {
        abrir(await servico.conferir())
        destino('')
        dizer('')
      }
    } catch (e) {
      abrir(undefined)
      dizer(
        e instanceof Error ? e.message : 'Não foi possível confirmar a versão. Compare novamente.',
      )
    } finally {
      aguardar(false)
    }
  }
  return (
    <fieldset className="grid gap-2" disabled={pendente}>
      <legend>Publicação administrativa · staging</legend>
      {!plano ? (
        <Button variant="ghost" onClick={() => void executar(false)}>
          Comparar com staging
        </Button>
      ) : (
        <>
          <label>
            Versão para a próxima sessão{' '}
            <select
              className="sz-tool-select"
              value={voltar}
              onChange={(e) => destino(e.target.value)}
            >
              <option value="">Rascunho R{revisao}</option>
              {plano.painel.anteriores.map((v) => (
                <option key={v.revisao} value={v.revisao}>
                  Restaurar {v.revisao ? 'R' + v.revisao : 'original'} · {v.digest.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <p>
            Faísca e Bosque · ativa R{ativa?.revisao} · candidata{' '}
            <code title={digest}>{digest?.slice(0, 12)}</code>
          </p>
          <p>Somente decoração. A ilha de ensaio e os salvamentos ficam de fora.</p>
          <ul>
            {alteradas.map((id) => (
              <li key={id}>
                {id} · {pos(ativa?.conteudo, id)} → {pos(candidata, id)} m
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => abrir(undefined)}>
              Cancelar
            </Button>
            <Button
              disabled={ativa?.digest === digest || (!anterior && !revisao)}
              onClick={() => void executar(true)}
            >
              {ativa?.digest === digest
                ? 'Sem mudanças'
                : anterior
                  ? 'Restaurar em staging'
                  : 'Publicar em staging'}
            </Button>
          </div>
        </>
      )}
      <span role="status">{estado}</span>
    </fieldset>
  )
}
