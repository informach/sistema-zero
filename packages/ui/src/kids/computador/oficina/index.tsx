'use client'

import {
  conferirOficina,
  dicaDaOficina,
  falaDaOficina,
  inicioDaOficina,
  lerEscolhas,
  praticaDaOficina,
  prontaParaConferir,
} from '@sistemazero/core/activity-games/oficina'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { type ComponentProps, useEffect, useState } from 'react'
import { Botao, BotaoComFigura } from '../../botao'
import { desde } from '../../regua'
import { Estrelas } from '../../selo'
import type { BalaoComVoz } from '../digitacao'
import { juntaALetra, noLugarDoPedido } from '../fala-da-digitacao'
import { Programa } from '../programa'
import { RodadaDaOficina, type ZappyDaBarraca } from './rodada'

export { RodadaDaOficina }

/** O nome da oficina de cada faixa. */
export const nomeDaOficina: Record<AgeBand, string> = {
  faisca: 'A feirinha do Zappy',
  explorador: 'Minha quitanda',
  construtor: 'Barraca de limonada',
  inventor: 'Laboratório de ideias',
  arquiteto: 'Fábrica de cadernos',
  visionario: 'Copo Circular',
  realizador: 'Proposta de serviço',
}

/** As três rodadas livres: em qual está, as escolhas de cada uma e as que já deram certo. */
type Partida = { rodada: number; escolhas: readonly string[][]; certas: readonly boolean[] }
const comeco = (faixa: AgeBand): Partida => ({
  rodada: 0,
  escolhas: [0, 1, 2].map((r) => [inicioDaOficina(faixa, r)]),
  certas: [false, false, false],
})
/** O que ficou guardado, se ainda for desta faixa. */
export function retomarPartida(faixa: AgeBand, guardado: string | null): Partida {
  const nova = comeco(faixa)
  try {
    const { rodada, escolhas, certas } = JSON.parse(guardado ?? '') as {
      rodada?: unknown
      escolhas?: unknown[]
      certas?: unknown[]
    }
    return {
      rodada: rodada === 1 || rodada === 2 ? rodada : 0,
      escolhas: nova.escolhas.map((inicio, r) => {
        const v = escolhas?.[r]
        return typeof v === 'string' && lerEscolhas(faixa, r, v) ? [v] : inicio
      }),
      certas: nova.certas.map((_, r) => certas?.[r] === true),
    }
  } catch {
    return nova
  }
}

/** A Oficina de Ideias do Meu Computador: as três rodadas, com o mesmo quadro da aula e da biblioteca. */
export function OficinaDoPc({
  janela,
  faixa,
  tarefa,
  storage,
  ativo,
  imagens,
  balao: Fala,
}: {
  janela: Omit<ComponentProps<typeof Programa>, 'children'>
  faixa: AgeBand
  /** Numa missão com outros programas, quem guarda e confere é ela. */
  tarefa?: {
    dia: number
    valor: string
    onEscolher: (valor: string) => void
    /** Fecha a Oficina e volta ao que a missão pediu. */
    voltar?: () => void
  }
  storage?: string
  ativo: boolean
  imagens: ZappyDaBarraca
  balao: BalaoComVoz
}) {
  const [partida, jogar] = useState<Partida>(() => comeco(faixa))
  const [pronta, carregar] = useState(false)
  const [conferida, conferir] = useState(false)
  const [dica, ajudar] = useState(false)
  useEffect(() => {
    if (storage)
      try {
        jogar(retomarPartida(faixa, localStorage.getItem(storage)))
      } catch {}
    carregar(true)
  }, [storage, faixa])
  useEffect(() => {
    if (!storage || !pronta) return
    try {
      const escolhas = partida.escolhas.map((e) => e.at(-1))
      localStorage.setItem(storage, JSON.stringify({ ...partida, escolhas }))
    } catch {}
  }, [partida, storage, pronta])

  const { rodada, escolhas, certas } = partida
  const dia = tarefa?.dia ?? rodada
  const historico = escolhas[rodada] ?? []
  const valor = tarefa?.valor ?? historico.at(-1) ?? ''
  const resposta = conferida ? conferirOficina(faixa, dia, valor) : null
  const resultado = resposta ? (resposta.certo ? 'certa' : 'quase') : undefined
  const guardar = (lista: string[]) => {
    conferir(false)
    ajudar(false)
    jogar((p) => ({ ...p, escolhas: p.escolhas.map((e, r) => (r === rodada ? lista : e)) }))
  }
  const ir = (r: number, nova: Partida = partida) => {
    conferir(false)
    ajudar(false)
    jogar({ ...nova, rodada: r })
  }
  const pedido = falaDaOficina(faixa, dia, valor)
  const pratica = praticaDaOficina(faixa, dia)
  const aDica = pratica ? [pratica.dica] : dicaDaOficina[faixa]
  const linhas = (dica ? aDica : (resposta?.fala ?? pedido)).filter((t) => t !== undefined)
  const acabou = resultado === 'certa' && rodada === 2 && certas.every(Boolean)
  return (
    <Programa
      {...janela}
      titulo={
        tarefa ? undefined : (
          <>
            <span>{janela.programa.nome}</span>
            <span className="kz-ofi-rodadas">
              {/* Quem ainda não lê conta pelas estrelas. */}
              <span className={desde(faixa, 'explorador') ? undefined : 'sr-only'}>
                Rodada {rodada + 1} de 3
              </span>
              <Estrelas
                acesas={certas.filter(Boolean).length}
                lado="calc(var(--fx-ladrilho) * 0.6)"
              />
            </span>
          </>
        )
      }
    >
      <Fala
        largo
        pose={resultado === 'certa' ? 'celebrating' : dica || resultado ? 'thinking' : 'speaking'}
        ouvir={dica ? [linhas.join(' '), pedido.join(' ')] : [linhas.join(' ')]}
        apoio={pedido[1] && juntaALetra(pedido[1])}
        resposta={
          dica
            ? { tipo: 'dica', texto: juntaALetra(linhas.join(' ')) }
            : resultado
              ? noLugarDoPedido(resultado, linhas)
              : null
        }
      >
        {juntaALetra(pedido[0])}
      </Fala>
      <RodadaDaOficina
        faixa={faixa}
        dia={dia}
        valor={valor}
        resultado={resultado}
        ajuda={dica}
        parada={!ativo || resultado === 'certa'}
        noPrograma
        imagens={imagens}
        onEscolher={(v) => {
          ajudar(false)
          if (tarefa) tarefa.onEscolher(v)
          else guardar([...historico.slice(-59), v])
        }}
      />
      <div className="kz-pe-no-programa">
        <BotaoComFigura
          acao="dica"
          emPeNoCelular
          disabled={resultado === 'certa'}
          aria-pressed={dica}
          onClick={() => ajudar(!dica)}
        />
        {tarefa ? (
          tarefa.voltar && (
            <Botao
              papel="seguir"
              icone={ArrowRight}
              iconeNoFim
              disabled={!prontaParaConferir(faixa, dia, valor)}
              onClick={tarefa.voltar}
            >
              Voltar ao desafio
            </Botao>
          )
        ) : (
          <>
            {resultado === 'certa' ? (
              <Botao
                papel="outro"
                icone={RotateCcw}
                emPeNoCelular
                onClick={() => guardar([inicioDaOficina(faixa, dia)])}
              >
                Fazer de novo
              </Botao>
            ) : (
              <BotaoComFigura
                acao="recomecar"
                emPeNoCelular
                onClick={() => guardar([inicioDaOficina(faixa, dia)])}
              />
            )}
            {desde(faixa, 'construtor') && resultado !== 'certa' ? (
              <BotaoComFigura
                acao="desfazer"
                emPeNoCelular
                disabled={historico.length < 2}
                onClick={() => guardar(historico.slice(0, -1))}
              />
            ) : null}
            {resultado === 'certa' ? (
              <Botao
                papel="seguir"
                icone={acabou ? RotateCcw : ArrowRight}
                onClick={() => {
                  if (acabou) return ir(0, comeco(faixa))
                  ir((rodada + 1) % 3)
                }}
              >
                {acabou ? 'Começar outra vez' : 'Próxima rodada'}
              </Botao>
            ) : resultado ? (
              <Botao papel="denovo" onClick={() => conferir(false)}>
                Tentar de novo
              </Botao>
            ) : (
              <Botao
                papel="terminar"
                disabled={!ativo || !prontaParaConferir(faixa, dia, valor)}
                onClick={() => {
                  ajudar(false)
                  conferir(true)
                  if (conferirOficina(faixa, dia, valor).certo)
                    jogar((p) => ({ ...p, certas: p.certas.map((c, r) => c || r === rodada) }))
                }}
              >
                Conferir
              </Botao>
            )}
          </>
        )}
      </div>
    </Programa>
  )
}
