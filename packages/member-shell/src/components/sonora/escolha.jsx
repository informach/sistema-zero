import { Botao } from '@sistemazero/ui/kids'
import { ArrowLeftRight, Check, Layers, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
export function Decisao({ titulo, children, fechar }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={titulo} className="decisao kz-carta" onCancel={fechar}>
      <div className="topDec">
        <h2>{titulo}</h2>
        <button type="button" aria-label="Cancelar" onClick={fechar}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function EscolherSom({ pedido, fechar }) {
  if (!pedido) return null
  const { onde, antes, novo, aplicar } = pedido
  return (
    <Decisao titulo="Trocar ou combinar?" fechar={fechar}>
      <p>
        Já tem <b>{antes.map((a) => a.nome).join(' e ')}</b> {onde}. O que você quer fazer com{' '}
        <b>{novo}</b>?
      </p>
      {antes.map((a) => (
        <Botao
          key={a.id}
          icone={ArrowLeftRight}
          papel="projeto"
          onClick={() => {
            fechar()
            aplicar(a.id)
          }}
        >
          Trocar {a.nome} aqui
        </Botao>
      ))}
      <Botao
        icone={Layers}
        papel="outro"
        onClick={() => {
          fechar()
          aplicar(null)
        }}
      >
        {antes.length === 1 ? 'Tocar os dois juntos' : 'Tocar todos juntos'}
      </Botao>
    </Decisao>
  )
}

import { Music } from 'lucide-react'
import { useState } from 'react'
import { iniciais, nomes } from './efeitos'
export function trocarNaParte(notes, antes, fx) {
  const ocupados = new Set(notes.filter((n) => n.track === 2 && n.pitch === fx).map((n) => n.start))
  return notes.flatMap((n) =>
    n.track !== 2 || n.pitch !== antes ? [n] : ocupados.has(n.start) ? [] : [{ ...n, pitch: fx }],
  )
}
export function AplicarNaParte({ p, fx, sons, change, go, fechar }) {
  const [pedido, escolher] = useState(null)
  const base = sons[fx]?.origem
  const fonte = sons[fx]?.fonteUid
  if (fx < iniciais) return null
  const alvos = p.partes.map((b) => {
    const usados = new Map()
    for (const n of b.notes) {
      const j = n.pitch
      if (n.track !== 2 || j === fx) continue
      if (
        (base >= 0 && (j === base || sons[j]?.origem === base)) ||
        (fonte && sons[j]?.uid === fonte)
      )
        usados.set(j, (usados.get(j) || 0) + 1)
    }
    return [...usados]
  })
  const modelos = new Set(alvos.flatMap((a) => a.map(([j]) => j)))
  if (!modelos.size) return null
  const nome = (j) => sons[j]?.nome ?? nomes[j]
  const destino = pedido?.i,
    antes = pedido?.j
  const quant = alvos[destino]?.find(([j]) => j === antes)?.[1]
  const letra = 'ABCDEFGH'[destino]
  return (
    <div className="trocarParte">
      <b>
        {modelos.size === 1
          ? `Substituir ${nome([...modelos][0])} em uma parte`
          : 'Substituir um som em uma parte'}
      </b>
      <div className="line">
        {alvos.map(
          (opcoes, i) =>
            opcoes.length > 0 && (
              <Botao
                key={'ABCDEFGH'[i]}
                papel="outro"
                icone={Music}
                onClick={() => escolher({ i, j: opcoes.length === 1 ? opcoes[0][0] : null })}
              >
                Usar na parte {'ABCDEFGH'[i]}
              </Botao>
            ),
        )}
      </div>
      {pedido && (
        <Decisao titulo={`Trocar na parte ${letra}?`} fechar={() => escolher(null)}>
          {antes === null ? (
            <>
              <p>
                Qual som você quer substituir por <b>{nome(fx)}</b>?
              </p>
              {alvos[destino].map(([j]) => (
                <Botao papel="outro" key={j} onClick={() => escolher({ i: destino, j })}>
                  {nome(j)}
                </Botao>
              ))}
            </>
          ) : (
            <>
              <p>
                Na parte <b>{letra}</b>, <b>{nome(fx)}</b> vai substituir{' '}
                {quant === 1 ? '1 ocorrência' : `${quant} ocorrências`} de {nome(antes)}. As outras
                partes ficam iguais.
              </p>
              <Botao
                papel="projeto"
                icone={Check}
                onClick={() => {
                  const b = p.partes[destino]
                  change({
                    ...p,
                    partes: p.partes.with(destino, {
                      ...b,
                      notes: trocarNaParte(b.notes, antes, fx),
                    }),
                  })
                  go(destino)
                  fechar()
                }}
              >
                Confirmar troca
              </Botao>
            </>
          )}
        </Decisao>
      )}
    </div>
  )
}
