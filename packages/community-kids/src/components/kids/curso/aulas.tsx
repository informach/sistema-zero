'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Abas,
  AvisoCurto,
  Botao,
  desde,
  Grade,
  Lista,
  Recolhivel,
} from '@sistemazero/member-shell/components/kids'
import { Check, ChevronDown, Layers, List, Route } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { type AulaDoCurso, contaDeAulas, type ModuloDoCurso, quantosAparecem } from '@/lib/curso'
import type { ParteDaAula } from '@/lib/partes-da-aula'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { Parte } from '../moldura/parte'
import { AulaEmCartao, AulaEmLinha } from './aula'
import { CaminhoDasAulas } from './caminho'

export interface DadosDasAulas {
  readonly faixa: AgeBand
  /** `/cursos/<curso>/aulas`. */
  readonly raiz: string
  readonly modulos: readonly ModuloDoCurso[]
  readonly partes: readonly ParteDaAula[]
  readonly capa: string | null
  readonly area?: string | null
  readonly comecou: boolean
  readonly viewerId: string
  readonly vista?: 'path' | 'list'
  readonly readOnly: boolean
}

/** Quantas aulas e quantos módulos aparecem antes do "Ver mais". */
const AULAS_DE_UMA_VEZ = 6
const MODULOS_DE_UMA_VEZ = 4

/**
 * As aulas do curso: cartões até o Explorador, linhas do Construtor em diante e, do Arquiteto em
 * diante, também em Caminho. Com mais de um módulo, só o de agora fica aberto; a Faísca vê as aulas
 * em sequência.
 */
export function AsAulas(dados: DadosDasAulas) {
  const { faixa, modulos, viewerId, readOnly, area } = dados
  const crianca = !desde(faixa, 'construtor')
  const jovem = desde(faixa, 'arquiteto')
  const [vista, setVista] = useState(jovem ? (dados.vista ?? 'list') : 'list')
  const [falhou, setFalhou] = useState(false)
  const [tudo, setTudo] = useState(false)
  async function escolher(nova: 'path' | 'list') {
    setVista(nova)
    setFalhou(false)
    if (readOnly) return
    try {
      await savePlatformPreference(viewerId, { trackView: nova })
    } catch {
      setFalhou(true)
    }
  }
  const todas = modulos.flatMap((modulo) => modulo.aulas)
  if (faixa === 'faisca') {
    const quantas = tudo
      ? todas.length
      : quantosAparecem(
          todas.length,
          AULAS_DE_UMA_VEZ,
          todas.findIndex((a) => a.estado === 'agora'),
        )
    return (
      <section className="flex flex-col gap-(--fx-vao)" aria-label="As aulas">
        <Aulas {...dados} vista="list" aulas={todas.slice(0, quantas)} />
        {quantas < todas.length ? (
          <VerMaisAqui onClick={() => setTudo(true)}>Ver mais</VerMaisAqui>
        ) : null}
      </section>
    )
  }
  const [unico] = modulos
  let conteudo: ReactNode
  if (unico && modulos.length === 1) {
    const deAgora = unico.aulas.findIndex((aula) => aula.estado === 'agora')
    const quantas =
      tudo || !crianca
        ? unico.aulas.length
        : quantosAparecem(unico.aulas.length, AULAS_DE_UMA_VEZ, deAgora)
    conteudo = (
      <>
        <Aulas {...dados} vista={vista} aulas={unico.aulas.slice(0, quantas)} modulo={unico} />
        {quantas < unico.aulas.length ? (
          <VerMaisAqui onClick={() => setTudo(true)}>Ver mais aulas</VerMaisAqui>
        ) : null}
      </>
    )
  } else {
    const quantos = tudo
      ? modulos.length
      : quantosAparecem(
          modulos.length,
          MODULOS_DE_UMA_VEZ,
          modulos.findIndex((modulo) => modulo.deAgora),
        )
    const faltam = modulos.length - quantos
    conteudo = (
      <>
        {modulos.slice(0, quantos).map((modulo) => {
          const aulas = <Aulas {...dados} vista={vista} aulas={modulo.aulas} modulo={modulo} />
          const conta = contaDeAulas(modulo.feitas, modulo.aulas.length)
          if (modulo.deAgora)
            return (
              <section
                key={modulo.id}
                aria-labelledby={`modulo-${modulo.id}`}
                className="flex flex-col gap-[calc(var(--fx-vao)*0.5)]"
              >
                <div className="flex items-end gap-4">
                  <h3 id={`modulo-${modulo.id}`} className="kz-nome min-w-0 flex-1">
                    <span className="kz-apoio block">
                      Módulo {modulo.numero}
                      {area !== 'matematica' ? ` de ${modulos.length}` : null}
                    </span>
                    {modulo.titulo}
                  </h3>
                  <span className="kz-apoio shrink-0">{conta}</span>
                </div>
                {modulo.resumo ? <p className="kz-apoio m-0">{modulo.resumo}</p> : null}
                {aulas}
              </section>
            )
          const pronto = modulo.feitas === modulo.aulas.length
          return (
            <Recolhivel
              key={modulo.id}
              icone={pronto ? Check : Layers}
              cor={pronto ? 'amarelo' : 'cinza'}
              titulo={
                <>
                  {modulo.titulo}
                  <span className="kz-apoio block">
                    Módulo {modulo.numero} · {conta}
                  </span>
                </>
              }
            >
              {aulas}
            </Recolhivel>
          )
        })}
        {faltam > 0 ? (
          <VerMaisAqui onClick={() => setTudo(true)}>
            {faixa === 'explorador'
              ? 'Ver mais módulos'
              : faltam === 1
                ? 'Ver mais 1 módulo'
                : `Ver mais ${faltam} módulos`}
          </VerMaisAqui>
        ) : null}
      </>
    )
  }
  return (
    <Parte
      id="as-aulas"
      titulo="As aulas"
      ouvir={crianca ? ['As aulas.', ...todas.map((a) => `Aula ${a.numero}: ${a.titulo}.`)] : null}
      lado={
        jovem ? (
          <Abas
            rotulo="Visualização das aulas"
            className="kz-abas--naturais"
            abas={[
              { id: 'path', nome: 'Caminho', icone: Route },
              { id: 'list', nome: 'Lista', icone: List },
            ]}
            aberta={vista}
            onAbrir={escolher}
          />
        ) : null
      }
      className="kz-troca-com-desenho"
    >
      {falhou ? (
        <AvisoCurto>A tela mudou, mas não deu para guardar a escolha agora.</AvisoCurto>
      ) : null}
      {conteudo}
    </Parte>
  )
}

function VerMaisAqui({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <div className="flex justify-center">
      <Botao papel="outro" icone={ChevronDown} iconeNoFim onClick={onClick}>
        {children}
      </Botao>
    </div>
  )
}

function Aulas({
  faixa,
  raiz,
  partes,
  capa,
  area,
  comecou,
  vista,
  aulas,
  modulo,
}: DadosDasAulas & { aulas: readonly AulaDoCurso[]; modulo?: ModuloDoCurso }) {
  if (vista === 'path' && modulo)
    return (
      <CaminhoDasAulas modulo={modulo} raiz={raiz} chamada={comecou ? 'Continuar' : 'Começar'} />
    )
  if (desde(faixa, 'construtor'))
    return (
      <Lista>
        {aulas.map((aula) => (
          <AulaEmLinha key={aula.id} aula={aula} raiz={raiz} />
        ))}
      </Lista>
    )
  return (
    <Grade
      colunas={faixa === 'explorador' && (aulas.length === 2 || aulas.length === 4) ? 2 : 3}
      noTablet={2}
    >
      {aulas.map((aula) => (
        <AulaEmCartao
          key={aula.id}
          aula={aula}
          raiz={raiz}
          capa={capa}
          area={area ?? null}
          partes={aula.estado === 'agora' ? partes : []}
          comEstrelas={faixa === 'faisca'}
        />
      ))}
    </Grade>
  )
}
