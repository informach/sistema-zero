'use client'

import { CloudOff } from 'lucide-react'
import { type ReactNode, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
import { Botao, Filtro, Lembrete, Recado, Voltar } from '../../kids'
import type { PropsDasGravacoes, PropsDoErro, TelasDaSala } from '../telas-da-sala'
import { Alto } from './alto'
import { Encerrado, Marcado, Porta, Recepcao } from './antes'
import { Controles } from './controles'
import { Fim } from './fim'
import { Painel } from './painel'
import { Palco } from './palco'
import { PrepararOficina } from './preparar'
import { RevisaoDaOficina, useRevisaoDaOficina } from './revisao'

export { useRevisaoDaOficina }

function Moldura({
  alto,
  children,
  revisao,
}: {
  alto: ReactNode
  children: ReactNode
  revisao?: 'fim' | 'gravacao'
}) {
  // Só quem chega com o encontro encerrado começa no resumo. Preserva o editor
  // de quem já estava criando quando a professora terminou a chamada.
  const [abriu, setAbriu] = useState(!revisao)
  const resumo = abriu ? undefined : revisao
  const corpo = useRef<HTMLDivElement>(null)
  const abrirProjeto = useCallback(() => {
    setAbriu(true)
    requestAnimationFrame(() => {
      const aula = corpo.current?.querySelector<HTMLElement>('.sz-lesson-sections')
      aula
        ?.querySelector<HTMLElement>('.sz-lesson-section-head [tabindex]')
        ?.focus({ preventScroll: true })
      aula?.scrollIntoView({ block: 'start' })
    })
  }, [])
  // O estado da sala é atualizado em intervalos curtos. A aula só precisa
  // reler o contexto quando o aluno abrir o projeto ou a gravação chegar.
  const valor = useMemo(() => ({ resumo, abrirProjeto }), [resumo, abrirProjeto])
  useLayoutEffect(() => {
    const sala = corpo.current
    const barra = sala?.previousElementSibling
    if (!alto || !sala || !barra || typeof ResizeObserver === 'undefined') return
    // O nome da oficina pode ocupar duas linhas e o tamanho da barra varia por faixa.
    const medir = () => {
      const altura = Math.ceil(sala.getBoundingClientRect().top + window.scrollY)
      sala.style.setProperty('--kz-sala-alto', `${altura}px`)
    }
    medir()
    const tamanho = new ResizeObserver(medir)
    tamanho.observe(barra)
    window.addEventListener('resize', medir)
    return () => {
      tamanho.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [alto])
  return (
    <div className="flex w-full flex-col gap-(--fx-vao)">
      {alto}
      <div
        ref={corpo}
        data-revisao={resumo}
        className="kz-sala__corpo mx-auto flex w-full max-w-400 flex-col gap-(--fx-vao)"
      >
        <RevisaoDaOficina.Provider value={valor}>{children}</RevisaoDaOficina.Provider>
      </div>
    </div>
  )
}

/** No celular a sala não tem o menu: o Voltar é a saída. Navegação completa, pela câmera. */
const VoltarDaSala = () => (
  <Voltar href="/oficinas" rotulo="Voltar para Oficinas" className="self-start" />
)

function Abrindo() {
  return (
    <div className="flex flex-col gap-(--fx-vao)">
      <VoltarDaSala />
      <EsperaDaFaixa ferramenta="oficina" />
    </div>
  )
}

function NaoAbriu({ erro, acao, onAcao }: { erro: string; acao: string; onAcao(): void }) {
  return (
    <div className="flex flex-col items-start gap-(--fx-vao)">
      <VoltarDaSala />
      <Recado
        daPagina
        falha
        titulo="A sala não abriu agora"
        ouvir={['A sala não abriu agora.']}
        acoes={
          <Botao papel="denovo" onClick={onAcao}>
            {acao}
          </Botao>
        }
      >
        {erro}
      </Recado>
    </div>
  )
}

/** Dentro da sala, quem conta que a internet oscilou é o lugar da transmissão. */
function Erro({ erro, conexao, naTransmissao, onEntendi }: PropsDoErro) {
  const texto = erro ?? (naTransmissao ? null : conexao)
  if (!texto) return null
  return (
    <Lembrete
      icone={CloudOff}
      urgente
      acoes={
        erro ? (
          <Botao papel="outro" onClick={onEntendi}>
            Entendi
          </Botao>
        ) : null
      }
    >
      {texto}
    </Lembrete>
  )
}

function Gravacoes({ escolhida, opcoes, onEscolher }: PropsDasGravacoes) {
  const revisao = useRevisaoDaOficina()
  // O primeiro item é a transmissão mais recente. Com um só vídeo já
  // selecionado no resumo, não há outra gravação para escolher.
  if (revisao?.resumo === 'gravacao' && opcoes.length === 2 && escolhida === opcoes[1]?.id)
    return null
  return (
    <Filtro
      emLista
      rotulo="Assistir"
      opcoes={opcoes}
      aberta={escolhida}
      onAbrir={onEscolher}
      className="self-start"
    />
  )
}

/** A sala no Kids, nas peças do design system, igual nas sete faixas. */
export const TELAS_DO_KIDS: TelasDaSala = {
  Moldura,
  Abrindo,
  NaoAbriu,
  Alto,
  Erro,
  Marcado,
  Porta,
  Preparar: PrepararOficina,
  Recepcao,
  Encerrado,
  Fim,
  gravacaoPrimeiro: true,
  Gravacoes,
  Palco,
  Controles,
  Painel,
}
