import { Botao } from '@sistemazero/ui/kids'
import { CopyPlus, Layers, Music } from 'lucide-react'
import { useEffect, useState } from 'react'
import { iniciais, listaDeSons, nomeLivre } from './efeitos'
import { Decisao, trocarNaParte } from './escolha'
import { id } from './musica'

const letra = (i) => 'ABCDEFGH'[i]
const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

// Uma alteração de som e a troca das ocorrências pertencem ao mesmo passo de desfazer.
export function useVinculo({ p, fx, part, selecionar, alterar, cancelar }) {
  const sons = listaDeSons(p),
    som = sons[fx]
  const partes = p.partes.flatMap((b, i) =>
    b.notes.some((n) => n.track === 2 && n.pitch === fx) ? [i] : [],
  )
  const atual = partes.includes(part)
  const compartilhado = partes.length > 1 && fx >= iniciais
  const escopo = [p.id, som?.uid, fx, part, ...partes].join(':')
  const [autorizado, autorizar] = useState('')
  const [pedido, pedir] = useState(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a autorização só vale para o efeito e as partes que a pessoa confirmou.
  useEffect(() => {
    autorizar('')
    pedir(null)
  }, [escopo])
  const todas = autorizado === escopo
  const onde = lista.format(partes.map(letra))
  function salvar(next) {
    alterar({ ...p, laboratorio: sons.with(fx, next) })
  }
  function editar(next) {
    if (compartilhado && !todas) pedir(next)
    else salvar(next)
  }
  function copiar(i, next) {
    const b = p.partes[i]
    const base = `${next.nome.slice(0, 17).trim()} · ${letra(i)}`
    const nome = sons.some((s) => s?.nome === base) ? nomeLivre(sons, base) : base
    const novo = { ...structuredClone(next), uid: id(), dono: p.id, nome, local: false }
    alterar({
      ...p,
      laboratorio: [...sons, novo],
      partes: p.partes.with(i, {
        ...b,
        notes: trocarNaParte(b.notes, fx, sons.length),
      }),
    })
    selecionar(sons.length)
    pedir(null)
  }
  const aviso =
    fx < iniciais || !partes.length ? null : !compartilhado ? (
      <div className="ondeSom" role="status">
        <Music size={16} />
        Usado na parte {onde}
      </div>
    ) : (
      <div className="vinculo">
        <div>
          <b>Usado nas partes {onde}</b>
          <p>
            {todas
              ? 'Você está editando todas essas partes.'
              : atual
                ? `Você está na parte ${letra(part)}. A cópia mantém as outras partes iguais.`
                : `Este som não toca na parte ${letra(part)}.`}
          </p>
        </div>
        {atual && (
          <Botao papel="outro" icone={CopyPlus} onClick={() => copiar(part, som)}>
            Criar cópia só para esta parte
          </Botao>
        )}
        {pedido && (
          <Decisao
            titulo="Onde mudar o som?"
            fechar={() => {
              pedir(null)
              cancelar?.()
            }}
          >
            <p>
              <b>{som.nome}</b> toca nas partes {onde}. Você pode guardar a mudança em uma cópia e
              manter as outras partes iguais.
            </p>
            {(atual ? [part] : partes).map((i) => (
              <Botao key={i} papel="projeto" icone={CopyPlus} onClick={() => copiar(i, pedido)}>
                Criar cópia só para a parte {letra(i)}
              </Botao>
            ))}
            <Botao
              papel="outro"
              icone={Layers}
              onClick={() => {
                autorizar(escopo)
                salvar(pedido)
                pedir(null)
              }}
            >
              Alterar nas partes {onde}
            </Botao>
          </Decisao>
        )}
      </div>
    )
  return { aviso, editar }
}
