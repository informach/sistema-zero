'use client'

import {
  combinadoDaOficina,
  conferirOficina,
  frutaDaDica,
  inicioDaOficina,
  lerEscolhas,
  praticaDaOficina,
} from '@sistemazero/core/activity-games/oficina'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { Quitanda } from './feira'
import { CopoCircular, Limonada } from './negocios'
import type { PropsDoQuadro } from './pecas'
import { Pratica } from './pratica'
import { Fabrica, Laboratorio, Proposta } from './projetos'

/** O Zappy que atende na barraca. */
export type ZappyDaBarraca = Readonly<{ happy: string; celebrating: string }>

/**
 * Uma rodada da Oficina de Ideias: só o quadro em que se escolhe. É o mesmo na aula, na biblioteca e
 * no Meu Computador; o balão, a Dica e o Conferir são de quem está em volta. Depois de Conferir, tudo
 * continua na tela, com o sinal em cada linha do combinado.
 */
export function RodadaDaOficina({
  faixa,
  dia,
  valor,
  resultado,
  ajuda = false,
  parada = false,
  noPrograma = false,
  imagens,
  onEscolher,
}: {
  faixa: AgeBand
  /** A rodada e a situação, como em `diaDaOficina`. */
  dia: number
  /** As escolhas de agora, como em `escreverEscolhas`. */
  valor: string
  resultado?: 'certa' | 'quase'
  /** A Dica está aberta. */
  ajuda?: boolean
  /** Nada se mexe: já está certa ou é só para ver. */
  parada?: boolean
  /** Na janela do computador sobra menos altura. */
  noPrograma?: boolean
  imagens: ZappyDaBarraca
  onEscolher: (valor: string) => void
}) {
  const imagem = resultado === 'certa' ? imagens.celebrating : imagens.happy
  const tarefa = praticaDaOficina(faixa, dia)
  if (tarefa)
    return (
      <div className="kz-ofi" data-faixa={faixa} data-no-programa={noPrograma || undefined}>
        <Pratica
          key={dia}
          t={tarefa}
          faixa={faixa}
          imagem={imagem}
          valor={valor}
          ajuda={ajuda}
          parada={parada}
          resultado={resultado}
          onEscolher={onEscolher}
        />
      </div>
    )
  const lidas = lerEscolhas(faixa, dia, valor)
  const usadas = lidas ? valor : inicioDaOficina(faixa, dia)
  const escolhas = lidas ?? lerEscolhas(faixa, dia, usadas)
  const rever = resultado === 'quase' ? conferirOficina(faixa, dia, usadas).rever : null
  const quadro: PropsDoQuadro = {
    dia,
    onEscolher,
    resultado,
    combinado: combinadoDaOficina(faixa, dia, usadas),
    parada,
  }
  let tela = null
  if (escolhas?.tipo === 'cesta')
    tela = (
      <Quitanda
        {...quadro}
        faixa={faixa === 'faisca' ? 'faisca' : 'explorador'}
        cesta={escolhas.cesta}
        luz={ajuda ? frutaDaDica(faixa, dia, usadas) : null}
        rever={typeof rever === 'number' ? rever : null}
        imagem={imagem}
      />
    )
  if (escolhas?.tipo === 'plano') {
    const negocio = {
      ...quadro,
      plano: escolhas.plano,
      rever: typeof rever === 'string' ? rever : null,
    }
    tela =
      faixa === 'construtor' ? (
        <Limonada {...negocio} imagem={imagem} />
      ) : (
        <CopoCircular {...negocio} />
      )
  }
  if (escolhas?.tipo === 'partes') {
    const Projeto = faixa === 'inventor' ? Laboratorio : faixa === 'arquiteto' ? Fabrica : Proposta
    tela = (
      <Projeto
        {...quadro}
        partes={escolhas.partes}
        rever={rever === 0 || rever === 1 ? rever : null}
      />
    )
  }
  return (
    <div className="kz-ofi" data-faixa={faixa} data-no-programa={noPrograma || undefined}>
      {tela}
    </div>
  )
}
