'use client'

import {
  Botao,
  Grade,
  Linha,
  Quando,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { ArrowRight, Blocks, Eye, Users } from 'lucide-react'
import { useEffect, useState } from 'react'

type CriacaoDaOficina = { id: string; title: string; updatedAt: string; canEdit: boolean }

/**
 * Os projetos feitos numa oficina ao vivo. Só aparece para quem tem algum: carregando, sem nenhum ou
 * com erro, não ocupa espaço. O projeto vencido abre só para ver e baixar uma cópia (o servidor
 * decide), e a Comunidade é o caminho para continuar.
 */
export function CriacoesDasOficinas({ comunidade }: { comunidade: string }) {
  const [criacoes, setCriacoes] = useState<readonly CriacaoDaOficina[]>([])
  useEffect(() => {
    const controle = new AbortController()
    liveRequest<{ workspaces: CriacaoDaOficina[] }>(
      '/api/live/workspaces',
      undefined,
      'GET',
      controle.signal,
    )
      .then((lidas) => setCriacoes(lidas.workspaces))
      .catch(() => {
        /* Sem a lista agora: a parte simplesmente não aparece nesta visita. */
      })
    return () => controle.abort()
  }, [])
  if (!criacoes.length) return null
  return (
    <section
      aria-labelledby="criacoes-das-oficinas"
      className="flex flex-col gap-[calc(var(--fx-vao)*0.7)]"
    >
      <TituloDaParte id="criacoes-das-oficinas" ouvir={null}>
        Criações das oficinas ao vivo
      </TituloDaParte>
      <Grade colunas={2} noTablet={1}>
        {criacoes.map(({ id, title, updatedAt, canEdit }) => (
          <Linha
            key={id}
            icone={Blocks}
            cor="azul"
            nome={title}
            frase={
              <Quando
                de={updatedAt}
                antes={canEdit ? 'Guardado na sua conta, ' : 'Só para ver, '}
                sem={canEdit ? 'Guardado na sua conta' : 'Só para ver'}
              />
            }
            className="h-full"
            lado={
              // `<a>`, e não `<Link>`: a página do projeto libera o quadro isolado do jogo pelos
              // cabeçalhos dela, e a navegação do Next manteria os desta página.
              <Botao
                como="a"
                papel="outro"
                icone={canEdit ? ArrowRight : Eye}
                href={`/criar/oficinas/${id}`}
                aria-label={canEdit ? `Continuar ${title}` : `Ver e baixar uma cópia de ${title}`}
              >
                <span className="max-sm:hidden">{canEdit ? 'Continuar' : 'Ver'}</span>
              </Botao>
            }
          />
        ))}
      </Grade>
      {criacoes.every(({ canEdit }) => canEdit) ? null : (
        <p className="kz-apoio flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="min-w-0 flex-[1_1_20rem]">
            O que está “só para ver” continua guardado do jeito que você deixou. Para continuar
            criando nele, peça para um adulto da sua casa conhecer a Comunidade dos Criadores.
          </span>
          <Botao como="a" papel="outro" icone={Users} href={comunidade}>
            Conhecer a Comunidade
          </Botao>
        </p>
      )}
    </section>
  )
}
