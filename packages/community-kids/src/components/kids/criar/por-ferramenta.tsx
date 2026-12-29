'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Foto,
  Grade,
  Ladrilho,
  Linha,
  Progresso,
} from '@sistemazero/member-shell/components/kids'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ArrowRight, ListChecks } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { FERRAMENTAS_DO_ACERVO, PaginaDoAcervo } from '@/lib/acervo-explorador'
import {
  type CriacoesPorFerramenta,
  criacoesDaPagina,
  type ParteDaFerramenta,
  somarCriacoes,
} from '@/lib/criacoes-por-ferramenta'
import { ToolArt } from '../tool-art'
import { FERRAMENTA } from './ferramentas'
import { VerMais } from './minhas-criacoes'

const PARAMETRO: Record<CreativeToolId, string> = {
  'estudio-completo': 'projeto',
  pinta: 'desenho',
  molda: 'criacao',
  pensa: 'quadro',
}

/** O alto do cartão: a ferramenta, o que há nele e a porta da galeria (no celular, só a seta). */
function Alto({
  id,
  icone = FERRAMENTA[id].icone,
  nome,
  porta,
}: {
  id: CreativeToolId
  icone?: (typeof FERRAMENTA)[CreativeToolId]['icone']
  nome: string
  porta?: { nome: string; href: string } | null
}) {
  return (
    <div className="kz-linha">
      <Ladrilho icone={icone} cor={FERRAMENTA[id].cor} />
      <h3 className="kz-nome min-w-0 flex-1">{nome}</h3>
      {porta ? (
        <Botao
          como={Link}
          papel="outro"
          icone={ArrowRight}
          href={porta.href}
          prefetch={false}
          aria-label={porta.nome}
          className="shrink-0"
        >
          <span className="max-sm:hidden">{porta.nome}</span>
        </Botao>
      ) : null}
    </div>
  )
}

function Parte({ parte, viewerId }: { parte: ParteDaFerramenta; viewerId: string }) {
  const { id, abre } = parte
  const { criacoes, galeria, href } = FERRAMENTA[id]
  const [itens, setItens] = useState(parte.itens ?? [])
  const [cursor, setCursor] = useState(parte.cursor)
  const [quantas, setQuantas] = useState(4)
  const [ocupado, setOcupado] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const rota = FERRAMENTAS_DO_ACERVO.find((item) => item.id === id)?.rota

  async function verMais() {
    if (quantas < itens.length) return setQuantas((atual) => atual + 8)
    if (!cursor) return
    setOcupado(true)
    setFalhou(false)
    try {
      const resposta = await sessionFetch(
        `/api/plataforma/acervo/${rota}?cursor=${encodeURIComponent(cursor)}`,
        { headers: { 'x-sz-viewer': viewerId } },
      )
      if (!resposta.ok) throw new Error('acervo')
      const pagina = PaginaDoAcervo.parse(await resposta.json())
      setItens((atuais) => somarCriacoes(atuais, criacoesDaPagina(pagina), pagina.restarted))
      setCursor(pagina.nextCursor ?? null)
      setQuantas((atual) => atual + 8)
    } catch {
      setFalhou(true)
    } finally {
      setOcupado(false)
    }
  }

  const abrir = (item: string, dentro: ReactNode) =>
    abre ? (
      <Link
        href={`${href}?${PARAMETRO[id]}=${encodeURIComponent(item)}`}
        prefetch={false}
        className="flex flex-col gap-1.5 text-inherit no-underline"
      >
        {dentro}
      </Link>
    ) : (
      <span className="flex flex-col gap-1.5">{dentro}</span>
    )
  return (
    <Cartao className="flex h-full flex-col gap-[calc(var(--fx-vao)*0.55)]">
      <Alto id={id} nome={criacoes} porta={abre ? { nome: galeria, href } : null} />
      {parte.itens === null ? (
        <AvisoDeFalha>
          {id === 'pensa'
            ? 'Suas ideias não vieram agora. Elas continuam guardadas.'
            : 'Estas criações não vieram agora. Elas continuam guardadas.'}
        </AvisoDeFalha>
      ) : itens.length ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-[calc(var(--fx-vao)*0.4)] p-0 sm:grid-cols-4">
          {itens.slice(0, quantas).map((item) => (
            <li key={item.id} className="min-w-0">
              {abrir(
                item.id,
                <>
                  <Foto src={item.capa} figura={<ToolArt tool={id} className="w-2/5" />} />
                  <b className="break-words leading-tight">{item.nome}</b>
                </>,
              )}
            </li>
          ))}
        </ul>
      ) : cursor ? null : (
        <p className="kz-apoio">Ainda não há criações guardadas na conta nesta ferramenta.</p>
      )}
      {falhou ? (
        <AvisoDeFalha>Não veio mais nada agora. O que já apareceu continua aqui.</AvisoDeFalha>
      ) : null}
      {quantas < itens.length || cursor ? (
        <VerMais ocupado={ocupado && 'Buscando'} onClick={() => void verMais()} />
      ) : null}
      {abre ? null : (
        <p className="kz-apoio">
          Suas criações continuam guardadas. A edição depende do acesso à ferramenta.
        </p>
      )}
    </Cartao>
  )
}

/**
 * Minhas criações, um cartão por ferramenta: as mais novas, a porta da galeria (onde se muda o nome,
 * se copia e se tira) e os planos do Pensa.
 */
export function PorFerramenta({ viewerId, partes, planos }: CriacoesPorFerramenta) {
  return (
    <Grade colunas={2} noTablet={1}>
      {partes.map((parte) => (
        <li key={`${viewerId}:${parte.id}`}>
          <Parte parte={parte} viewerId={viewerId} />
        </li>
      ))}
      {planos === undefined ? null : (
        <li className="lg:col-span-2">
          <Cartao className="flex flex-col gap-[calc(var(--fx-vao)*0.55)]">
            <Alto
              id="pensa"
              icone={ListChecks}
              nome="Planos do Pensa"
              porta={{ nome: 'Abrir meus planos', href: '/pensa?modo=planos' }}
            />
            {planos === null ? (
              <AvisoDeFalha>Seus planos não vieram agora. Eles continuam guardados.</AvisoDeFalha>
            ) : planos.length ? (
              <Grade colunas={2} noTablet={1}>
                {planos.map(({ id, nome, feitas, total }) => (
                  <Linha
                    key={id}
                    como={Link}
                    href={`/pensa?plano=${encodeURIComponent(id)}`}
                    prefetch={false}
                    className="h-full bg-(--sz-ground) shadow-none"
                    nome={nome}
                    frase={`${feitas} de ${total} missões`}
                    lado={
                      <Progresso
                        feito={feitas}
                        total={total}
                        rotulo={`Missões de ${nome}`}
                        cor="laranja"
                        className="w-28 max-sm:hidden"
                      />
                    }
                  />
                ))}
              </Grade>
            ) : (
              <p className="kz-apoio">Sua próxima ideia pode começar com um plano.</p>
            )}
          </Cartao>
        </li>
      )}
    </Grade>
  )
}
