'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { Flag } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { Espera } from '../../kids'
import type { FaixaDoSimulado } from './estado'
import { lerSimulado } from './modelo'
import type { AcaoDaProva } from './outra-prova'
import { ProvaNaoAbriu } from './prova/erros'
import { TelaDaProva, useTamanhoDaTela } from './prova/tela'
import { AberturaDaCrianca, PlayerDaCrianca } from './simulado-das-criancas'
import {
  AberturaDoArquiteto,
  PlayerDoArquiteto,
  type PropsDoArquiteto,
} from './simulado-do-arquiteto'
import { AberturaDoInventor, PlayerDoInventor } from './simulado-do-inventor'

export type { FaixaDoSimulado, SimuladoApi, TreinosDoSimulado } from './estado'
export type { MidiaDaExplicacao } from './midia-da-explicacao'
export type { PlanoDoSimulado } from './plano-do-simulado'

/**
 * O player de prova (o simulado) do fim das trilhas. O desenho é um só (`prova/`, com as peças do
 * design system); a faixa diz o que cada tela tem:
 * - `explorador` (7 e 8 anos, padrão, `simulado-das-criancas.tsx`): abertura, questão, pausa entre
 *   os trechos, as questões, resultado e correção; só questões de escolha, sem relógio na tela e sem
 *   teclado;
 * - `construtor` (9 e 10 anos, o mesmo arquivo): mais o plano da prova, a bandeirinha, o rabisco na
 *   figura e a questão de número;
 * - `inventor` (11 e 12 anos, `simulado-do-inventor.tsx`): "Conferi" e "Vou verificar", o relógio
 *   escondido com o ritmo e a 2ª fase em itens (a, b e c explicado);
 * - `arquiteto` (13 e 14 anos, `simulado-do-arquiteto.tsx`): o plano (estratégia e meta, pela prop
 *   `plano`), riscar, "Conferi por", as duas voltas, a correção com dois caminhos e o item c em três
 *   partes com a nota da criança;
 * - `visionario` (15 a 17 anos): o do Arquiteto com a folha de consulta, a estimativa, pular com
 *   motivo, o plano do dia, o que o adulto vê e o Investigue;
 * - `realizador` (18 anos ou mais): o Visionário com a calculadora, "Ler em partes", a meta
 *   opcional, "Onde isso aparece" e "Quem vê o seu resumo" (o link para quem acompanha).
 *
 * O estado e o servidor são os mesmos (`estado.tsx`): cada toque salva (`save`), entregar envia
 * (`submit`) cada questão e encerra (`complete`); o Zappy lê cada tela (botão Ouvir da barra); o
 * aparelho mede o tempo na questão e as leituras pedidas.
 */

type Props = PropsDoArquiteto &
  Readonly<{
    /** A casca da faixa (padrão: Explorador). */
    faixa?: FaixaDoSimulado
  }>

export function SimuladoDoExplorador({
  faixa = 'explorador',
  gravarFala,
  midia,
  plano,
  resumo,
  enderecoDoResumo,
  questaoAberta,
  origemDoLink,
  ...props
}: Props) {
  const simulado = useMemo(() => lerSimulado(props.initial.content), [props.initial.content])
  // A casca do Explorador só tem a questão de escolha; a explicada é só do Inventor, do Arquiteto
  // e do Visionário.
  if (
    !simulado ||
    (faixa === 'explorador' && simulado.questoes.some((q) => q.tipo !== 'escolha')) ||
    (faixa !== 'inventor' &&
      faixa !== 'arquiteto' &&
      faixa !== 'visionario' &&
      faixa !== 'realizador' &&
      simulado.questoes.some((q) => q.tipo === 'explicacao'))
  )
    return <ProvaNaoAbriu faixa={faixa} onSair={props.onSair} />
  if (faixa === 'inventor')
    return <PlayerDoInventor {...props} simulado={simulado} gravarFala={gravarFala} midia={midia} />
  if (faixa === 'arquiteto' || faixa === 'visionario' || faixa === 'realizador')
    return (
      <PlayerDoArquiteto
        {...props}
        simulado={simulado}
        gravarFala={gravarFala}
        midia={midia}
        plano={plano}
        faixa={faixa}
        {...(faixa === 'realizador'
          ? { resumo, enderecoDoResumo, questaoAberta, origemDoLink }
          : {})}
      />
    )
  return <PlayerDaCrianca {...props} faixa={faixa} simulado={simulado} />
}

// ── A abertura fora da tentativa (a ficha do Kids) ────────────────────────────────────────

/**
 * A ficha do simulado: a mesma abertura, com a ação de quem hospeda (Começar, Continuar ou Ver o
 * resultado). Sem tentativa ainda: as bolinhas vazias e nada guardado.
 */
export function AberturaDoSimulado({
  faixa = 'explorador',
  ...props
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  /** Com a prova entregue: "Fazer de novo" ou "Fazer outra prova", ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
  /** A casca da faixa (padrão: Explorador). */
  faixa?: FaixaDoSimulado
  /** Realizador: embaixo do Começar ("Não sabe por onde começar? Faça a sondagem"). */
  rodape?: ReactNode
}>) {
  const { rodape, ...resto } = props
  if (faixa === 'realizador')
    return <AberturaDoArquiteto {...resto} faixa="realizador" rodape={rodape} />
  if (faixa === 'inventor') return <AberturaDoInventor {...resto} />
  if (faixa === 'arquiteto') return <AberturaDoArquiteto {...resto} />
  if (faixa === 'visionario') return <AberturaDoArquiteto {...resto} faixa="visionario" />
  return <AberturaDaCrianca {...resto} faixa={faixa} />
}

/** Enquanto se cria a tentativa, a prova ainda não começou. Voltar cancela a abertura. */
export function EsperaDoSimulado({
  faixa,
  content,
  onSair,
}: {
  faixa: FaixaDoSimulado
  content: ActivityPlayerView['content']
  onSair: () => void
}) {
  const [refDaTela, tamanho] = useTamanhoDaTela()
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <ProvaNaoAbriu faixa={faixa} onSair={onSair} />
  const titulo = 'Abrindo o simulado'
  const aviso = 'O Voltar já funciona.'
  return (
    <TelaDaProva
      faixa={faixa}
      simulado={simulado}
      tela="ficha"
      tamanho={tamanho}
      refDaTela={refDaTela}
      onSair={onSair}
      leitura={{ textos: [`${titulo}.`, aviso], chave: 'abrindo' }}
    >
      <Espera className="kz-abrindo-prova" titulo={titulo} icone={Flag} ouvir={null}>
        {aviso}
      </Espera>
    </TelaDaProva>
  )
}
