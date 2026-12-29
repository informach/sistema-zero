'use client'
import { BookOpenCheck, CheckCircle2, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { BibliotecaFinanceira } from '../server/bibliotecas-financeiras'

export function PraticaFinanceira({
  bibliotecas,
  viewer,
}: {
  bibliotecas: BibliotecaFinanceira[]
  viewer: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [nivel, setNivel] = useState(0)
  const [index, setIndex] = useState<number | null>(null)
  const [respostas, escrever] = useState<Record<string, string>>({})
  const [comparar, mostrar] = useState(false)
  const [marcas, marcar] = useState<string[]>([])
  const [concluidos, salvar] = useState<string[]>([])
  const [local, setLocal] = useState(true)
  const chave = 'sz:pratica:financeira:v1:' + viewer + ':' + bibliotecas[0]?.id
  useEffect(() => {
    try {
      const anterior: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]')
      if (Array.isArray(anterior))
        salvar(
          bibliotecas.flatMap((b) =>
            b.casos.filter((c) => anterior.includes(c.id)).map((c) => c.id),
          ),
        )
    } catch {
      setLocal(false)
    }
  }, [chave, bibliotecas])
  const lib = bibliotecas[nivel]!
  const caso = index === null ? null : lib.casos[index]
  const resposta = caso ? (respostas[caso.id] ?? '') : ''
  const abrir = (i: number | null) => {
    setIndex(i)
    mostrar(false)
    marcar([])
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
    if (dialog.current) dialog.current.scrollTop = 0
    requestAnimationFrame(() => dialog.current?.querySelector('h3')?.focus())
  }
  const concluir = () => {
    if (!caso || marcas.length !== caso.criterios.length) return
    const feitos = Array.from(new Set([...concluidos, caso.id]))
    salvar(feitos)
    try {
      localStorage.setItem(chave, JSON.stringify(feitos))
    } catch {
      setLocal(false)
    }
    abrir(null)
  }
  const status = (b: BibliotecaFinanceira) =>
    b.casos.filter((c) => concluidos.includes(c.id)).length
  return (
    <section className="fin-pratica" aria-label="Bibliotecas de Educação financeira">
      <h2>
        <BookOpenCheck aria-hidden="true" />
        Prática de Educação financeira
      </h2>
      <p>
        Escolha um caso, registre sua decisão e compare com uma resposta comentada. Esta prática é
        opcional.
      </p>
      <div className="fin-niveis">
        {bibliotecas.map((b, i) => (
          <button
            type="button"
            key={b.id}
            onClick={() => {
              setNivel(i)
              abrir(null)
            }}
          >
            <span>
              {b.nome}
              <ChevronRight aria-hidden="true" />
            </span>
            <small>
              {status(b)} de {b.casos.length} casos revistos
            </small>
            <progress value={status(b)} max={b.casos.length} aria-label={'Progresso · ' + b.nome} />
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="fin-titulo">
        <div className="fin-bar">
          <strong>Educação financeira · {lib.nome}</strong>
          <button type="button" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </div>
        <h3 id="fin-titulo" tabIndex={-1}>
          {caso?.titulo ?? 'Escolha uma situação'}
        </h3>
        {!caso ? (
          <>
            <p role="status">
              {status(lib)} de {lib.casos.length} casos revistos.{' '}
              {local
                ? 'As marcações ficam neste navegador.'
                : 'As marcações ficam só nesta página.'}
            </p>
            <div className="fin-lista">
              {lib.casos.map((c, i) => (
                <button key={c.id} type="button" onClick={() => abrir(i)}>
                  {i + 1}. {c.titulo}{' '}
                  {concluidos.includes(c.id) && <CheckCircle2 aria-label="Revisto" />}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p>{caso.pergunta}</p>
            <label>
              <strong>Sua decisão e o motivo</strong>
              <textarea
                rows={4}
                value={resposta}
                maxLength={4000}
                readOnly={comparar}
                placeholder="Explique como você agiria, sem usar nomes ou dados pessoais."
                onChange={(e) => escrever({ ...respostas, [caso.id]: e.target.value })}
              />
            </label>
            <small>
              O texto fica só nesta página. Não será enviado nem avaliado automaticamente.
            </small>
            {comparar ? (
              <div className="fin-retorno">
                <h4>Uma resposta possível</h4>
                <p>{caso.exemplo}</p>
                {caso.comentario !== caso.exemplo && <p>{caso.comentario}</p>}
                <fieldset>
                  <legend>Confira cada critério na sua resposta</legend>
                  {caso.criterios.map((c) => (
                    <label key={c}>
                      <input
                        type="checkbox"
                        checked={marcas.includes(c)}
                        onChange={(e) =>
                          marcar(e.target.checked ? [...marcas, c] : marcas.filter((x) => x !== c))
                        }
                      />
                      {c}
                    </label>
                  ))}
                </fieldset>
              </div>
            ) : null}
            <div className="fin-acoes">
              <button type="button" onClick={() => abrir(null)}>
                Todos os casos
              </button>
              {comparar ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      mostrar(false)
                      marcar([])
                    }}
                  >
                    Revisar texto
                  </button>
                  <button
                    type="button"
                    disabled={marcas.length !== caso.criterios.length}
                    onClick={concluir}
                  >
                    Marcar como revisto
                  </button>
                </>
              ) : (
                <button type="button" disabled={!resposta.trim()} onClick={() => mostrar(true)}>
                  Comparar resposta
                </button>
              )}
            </div>
          </>
        )}
      </dialog>
    </section>
  )
}
