import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Cartao,
  Recolhivel,
  TituloDaParte,
  VerMais,
} from '@sistemazero/member-shell/components/kids'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { ExtensaoDoPerfil } from '@/server/meus-blocos'
import { ToolArt } from '../tool-art'

const blocos = (n: number) => (n === 1 ? '1 bloco' : `${n} blocos`)

interface Props {
  faixa: AgeBand
  grupos: readonly ExtensaoDoPerfil[]
  abreOEstudio: boolean
}

function resumo(grupos: readonly ExtensaoDoPerfil[]) {
  const extensoes = grupos.filter((g) => g.id !== 'nucleo')
  const total = blocos(grupos.reduce((soma, grupo) => soma + grupo.total, 0))
  // O núcleo do Estúdio não é uma extensão.
  if (extensoes.length !== grupos.length) return total
  return `${total} em ${extensoes.length === 1 ? '1 extensão' : `${extensoes.length} extensões`}`
}

/** Consulta sem demonstração. O bloco é informativo e não recebe foco nem inicia uma ação. */
export function MeusBlocos({ faixa, grupos, abreOEstudio }: Props) {
  if (!grupos.length) return null
  const contar = faixa !== 'faisca'
  const ouvir = faixa === 'faisca' || faixa === 'explorador'
  return (
    <Cartao como="section" aria-labelledby="meus-blocos" className="kz-ferramentas">
      <div className="kz-ferramentas__alto">
        <ToolArt tool="estudio-completo" />
        <div>
          {ouvir ? (
            <TituloDaParte
              id="meus-blocos"
              ouvir={['Meus blocos', 'Aqui estão os blocos que você já pode usar no Estúdio.']}
            >
              Meus blocos
            </TituloDaParte>
          ) : (
            <h2 id="meus-blocos" className="kz-secao">
              Meus blocos
            </h2>
          )}
          {contar ? <p className="kz-apoio">{resumo(grupos)}</p> : null}
        </div>
        {abreOEstudio ? (
          <VerMais como={Link} href="/estudio" prefetch={false}>
            Abrir o Estúdio
          </VerMais>
        ) : null}
      </div>
      <ul className="kz-extensoes">
        {grupos.map((grupo, i) => (
          <li key={grupo.id}>
            <Recolhivel
              titulo={grupo.nome}
              emLinha
              conta={contar ? blocos(grupo.total) : null}
              aberto={i === 0}
            >
              {grupo.gavetas.map((gaveta) => (
                <div
                  key={gaveta.nome}
                  className="kz-gaveta"
                  style={{ '--cor-bloco': gaveta.cor } as CSSProperties}
                >
                  <h3>{gaveta.nome}</h3>
                  <ul>
                    {gaveta.blocos.map(({ type, nome, figura, icone: Icone }) => (
                      <li key={type}>
                        {figura ? (
                          <span aria-hidden="true">
                            <img src={figura} alt="" width={34} height={34} loading="lazy" />
                          </span>
                        ) : Icone ? (
                          <span aria-hidden="true">
                            <Icone strokeWidth={2.5} />
                          </span>
                        ) : null}
                        <b>{nome}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Recolhivel>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}
