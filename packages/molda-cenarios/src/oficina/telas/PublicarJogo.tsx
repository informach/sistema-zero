import { Button } from '@sistemazero/molda/ui'
import { useEffect, useRef, useState } from 'react'
import type { Jogos, VersaoJogo } from '../portas'

function resumo(v: VersaoJogo) {
  return 'R' + v.revisao + ' · ' + v.objetos + ' objetos · ' + v.marcadores + ' marcadores'
}
export function Jogo({ jogos, id, revisao }: { jogos: Jogos; id: string; revisao: number }) {
  const [lista, listar] = useState<Awaited<ReturnType<Jogos['listar']>>>()
  const [plano, ver] = useState<Awaited<ReturnType<Jogos['comparar']>>>()
  const [voltar, restaurar] = useState('')
  const [texto, dizer] = useState('')
  const [alvo, trocar] = useState('')
  const [ocupado, esperar] = useState(false)
  const ref = useRef<AbortController | null>(null)
  useEffect(() => () => ref.current?.abort(), [])
  async function executar(f: (s: AbortSignal) => Promise<void>) {
    if (ocupado) return
    esperar(true)
    restaurar('')
    dizer('')
    const ctrl = ref.current ?? new AbortController()
    ref.current = ctrl
    try {
      await f(ctrl.signal)
    } catch (e) {
      ver(undefined)
      dizer(
        (e as { status?: number }).status === 409
          ? 'O jogo mudou. Compare de novo antes de publicar.'
          : e instanceof Error
            ? e.message
            : 'Confira a conexão e tente de novo.',
      )
    } finally {
      esperar(false)
    }
  }
  return (
    <fieldset disabled={ocupado} className="mcn-grupo grid gap-2 text-sm">
      <legend>Publicar no Estúdio · JavaScript</legend>
      {!lista ? (
        <Button
          variant="ghost"
          onClick={() => void executar(async (s) => listar(await jogos.listar(s)))}
        >
          Escolher meu jogo
        </Button>
      ) : lista.length === 0 ? (
        <p>Nenhum jogo disponível na nuvem.</p>
      ) : (
        <>
          <select
            className="sz-tool-select"
            aria-label="Jogo de destino"
            value={alvo}
            onChange={(e) => {
              trocar(e.target.value)
              ver(undefined)
              dizer('')
            }}
          >
            <option value="">Escolha seu jogo</option>
            {lista.map((j) => (
              <option key={j.itemId} value={j.itemId}>
                {j.name} · R{j.revision}
              </option>
            ))}
          </select>
          {alvo && !plano && (
            <Button
              onClick={() =>
                void executar(async (s) => ver(await jogos.comparar(alvo, id, revisao, s)))
              }
            >
              Comparar versões
            </Button>
          )}
          {plano && (
            <>
              <p>
                Jogo R{plano.base} · {plano.atual ? resumo(plano.atual) : 'Primeira publicação'}
              </p>
              <p>Cenário novo · {resumo(plano.nova)}</p>
              <p>Seus scripts continuam iguais. Salve e feche o jogo antes de confirmar.</p>
              {plano.avisos.map((a) => (
                <p key={a}>{a}</p>
              ))}
              <select
                className="sz-tool-select"
                aria-label="Versão para publicar"
                id="mcn-versao-jogo"
                onChange={(e) => {
                  restaurar(e.target.value)
                }}
              >
                <option value="">Usar cenário novo</option>
                {plano.anteriores.map((a) => (
                  <option key={a.id} value={a.id}>
                    Restaurar {resumo(a)}
                  </option>
                ))}
              </select>
              <Button
                disabled={!voltar && plano.igual}
                onClick={() =>
                  void executar(async () => {
                    const revision = await plano.confirmar(voltar || undefined)
                    ver(undefined)
                    listar(lista.map((j) => (j.itemId === alvo ? { ...j, revision } : j)))
                    dizer('Jogo atualizado · R' + revision)
                  })
                }
              >
                {voltar
                  ? 'Restaurar cenário'
                  : plano.igual
                    ? 'Já atualizado'
                    : plano.atual
                      ? 'Atualizar meu jogo'
                      : 'Publicar no meu jogo'}
              </Button>
            </>
          )}
        </>
      )}
      <span role="status">{ocupado ? 'Aguarde…' : plano ? '' : texto}</span>
    </fieldset>
  )
}
