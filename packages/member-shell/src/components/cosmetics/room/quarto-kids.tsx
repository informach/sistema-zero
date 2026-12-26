'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { type KeyboardEventHandler, type ReactNode, useEffect, useRef, useState } from 'react'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../../estados/estados-da-faixa'
import { Botao } from '../../kids'
import { type EstadoDaMesa, MesaDoKids, MesaFechada } from '../kids/mesa'
import type { MoradaRoomControls } from './morada-room-controls'
import { EmBaixoDoQuarto, EmCimaDoQuarto } from './quarto-kids-em-volta'
import { FotoDoQuarto, JanelasDoQuarto } from './quarto-kids-janelas'
import { type LugarDoPainel, PainelDoQuarto } from './quarto-kids-painel'
import { MexerNaPeca, PeDaPeca } from './quarto-kids-peca'
import { fraseDoQuarto } from './quarto-textos'

const TITULO = 'Meu quarto'
/** Quanto um recado fica por cima do quarto. */
const RECADO_MS = 6000

/** O recado do momento, por cima do quarto: o gesto que não deu, a peça comprada, a foto que falhou. */
function useRecado(c: MoradaRoomControls) {
  const [recado, setRecado] = useState<string | null>(null)
  const limpar = useRef(c.limparRecado)
  limpar.current = c.limparRecado
  // O que a janela do "não guardou" já diz não se repete.
  useEffect(() => {
    if (!c.recado || c.guardar === 'error') return
    setRecado(fraseDoQuarto(c.recado))
    limpar.current()
  }, [c.recado, c.guardar])
  useEffect(() => {
    if (c.naoCoube) setRecado(fraseDoQuarto(c.naoCoube))
  }, [c.naoCoube])
  useEffect(() => {
    if (!recado) return
    const timer = setTimeout(() => setRecado(null), RECADO_MS)
    return () => clearTimeout(timer)
  }, [recado])
  return [recado, setRecado] as const
}

/** Sair guarda o que falta e só então vai. Com falha, a janela aparece e a pessoa decide. */
function useSaida(c: MoradaRoomControls) {
  const [naoGuardou, setNaoGuardou] = useState(false)
  const [saida, setSaida] = useState<(() => void) | null>(null)
  // A gravação falhou: a janela abre uma vez por falha (o selo a reabre).
  const antes = useRef(c.guardar)
  useEffect(() => {
    if (c.guardar === 'error' && antes.current !== 'error') setNaoGuardou(true)
    if (c.guardar === 'saved') setNaoGuardou(false)
    if (c.guardar !== 'saving') antes.current = c.guardar
  }, [c.guardar])
  useEffect(() => {
    if (!saida) return
    if (!c.porGravar) {
      setSaida(null)
      saida()
    } else if (c.guardar === 'error') setSaida(null)
  }, [saida, c.porGravar, c.guardar])
  const sair = (ir: () => void) => {
    if (!c.porGravar) return ir()
    if (c.guardar === 'error') return setNaoGuardou(true)
    setSaida(() => ir)
    c.guardarAgora()
  }
  return { naoGuardou, setNaoGuardou, saindo: saida !== null, sair }
}

/**
 * O "Meu quarto" do Kids, o mesmo nas sete faixas: o quarto 3D e, ao lado, as peças. Tocar numa peça
 * do quarto troca o painel pelo dela, e "Pronto!" volta. As regras da casa ficam no
 * `use-morada-room`: aqui só há desenho e o que está aberto.
 */
export function QuartoDoKids({
  c,
  faixa,
  cena,
  voltar,
  onSair,
  onAula,
  onKeyDown,
}: {
  c: MoradaRoomControls
  faixa: AgeBand
  /** O quarto em 3D. */
  cena: ReactNode
  /** "Voltar para Meu espaço". */
  voltar: string
  onSair: () => void
  /** Vai para as aulas. Sem ele (dentro do jogo), a falta de moedas só se fecha. */
  onAula?: () => void
  onKeyDown?: KeyboardEventHandler
}) {
  const [lugar, setLugar] = useState<LugarDoPainel>('decorar')
  /** A peça que o "Achar" acendeu no quarto, sem abrir o painel dela. */
  const [acesa, setAcesa] = useState<string | null>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const [recado, setRecado] = useRecado(c)
  const { naoGuardou, setNaoGuardou, saindo, sair } = useSaida(c)
  const mexendo = c.peca && c.peca.id !== acesa ? c.peca : null

  if (c.carga !== 'ready')
    return (
      <MesaFechada
        montando="quarto"
        titulo={TITULO}
        voltar={voltar}
        onVoltar={onSair}
        onKeyDown={onKeyDown}
      >
        {c.carga === 'loading' ? (
          <EsperaDaFaixa ferramenta="quarto" />
        ) : (
          <NaoAbriuDaFaixa
            titulo="O quarto não abriu"
            detalhe="Ele está guardado, com tudo no lugar."
            tentarDeNovo={c.abrirDeNovo}
            padrao={
              <Botao papel="denovo" onClick={c.abrirDeNovo}>
                Tentar de novo
              </Botao>
            }
          />
        )}
      </MesaFechada>
    )

  const tirarFoto = async () => {
    c.soltar()
    // A linha em volta da peça escolhida sai da cena antes da foto.
    await new Promise((resolve) => setTimeout(resolve, 120))
    const blob = await c.tirarFoto()
    if (blob) setFoto(URL.createObjectURL(blob))
    else setRecado('A foto não saiu. Tente de novo.')
  }
  const estado: EstadoDaMesa =
    c.guardar === 'error' ? 'falhou' : c.porGravar || saindo ? 'guardando' : 'guardado'
  return (
    <MesaDoKids
      montando="quarto"
      onKeyDown={onKeyDown}
      faixa={faixa}
      titulo={TITULO}
      ouvir={['Meu quarto.', 'Escolha uma peça e ponha no lugar.']}
      voltar={voltar}
      onVoltar={() => sair(onSair)}
      estado={estado}
      onTentar={() => setNaoGuardou(true)}
      saldo={c.saldo?.moedas ?? null}
      semLimite={c.saldo?.semLimite ?? false}
      desfazer={{ pode: c.desfazer !== null, fazer: () => c.desfazer?.() }}
      refazer={
        faixa === 'faisca' || faixa === 'explorador'
          ? undefined
          : { pode: c.refazer !== null, fazer: () => c.refazer?.() }
      }
      saindo={saindo}
      onPronto={() => {
        // Com uma peça na mão ou aberta, "Pronto!" termina de mexer nela; depois, sai do quarto.
        if (c.naMao) c.largar()
        else if (mexendo) c.soltar()
        else sair(onSair)
      }}
      rotulo="O seu quarto"
      cena={cena}
      emCima={<EmCimaDoQuarto c={c} faixa={faixa} />}
      emBaixo={
        <EmBaixoDoQuarto
          c={c}
          faixa={faixa}
          recado={recado}
          onFoto={faixa === 'explorador' ? () => void tirarFoto() : undefined}
        />
      }
      rotuloDoPainel={mexendo ? 'A peça escolhida' : 'Peças do quarto'}
      painel={
        mexendo ? (
          <MexerNaPeca key={mexendo.id} c={c} peca={mexendo} faixa={faixa} />
        ) : (
          <PainelDoQuarto
            c={c}
            faixa={faixa}
            lugar={lugar}
            onLugar={(novo) => {
              setLugar(novo)
              setAcesa(null)
              c.largar()
            }}
            acesa={c.peca ? acesa : null}
            onAchar={(id) => {
              setAcesa(id)
              c.escolher(id)
            }}
            onMexer={(id) => {
              setAcesa(null)
              c.escolher(id)
            }}
          />
        )
      }
      pe={mexendo && faixa !== 'faisca' ? <PeDaPeca c={c} peca={mexendo} /> : undefined}
    >
      <JanelasDoQuarto
        c={c}
        faixa={faixa}
        naoGuardou={naoGuardou}
        onContinuar={() => setNaoGuardou(false)}
        onAula={onAula && (() => sair(onAula))}
      />
      {foto ? <FotoDoQuarto src={foto} onFechar={() => setFoto(null)} /> : null}
    </MesaDoKids>
  )
}
