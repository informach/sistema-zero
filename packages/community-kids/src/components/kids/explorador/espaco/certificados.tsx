'use client'

import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  OwnCertificates,
  type OwnCertificatesView,
} from '@sistemazero/member-shell/components/own-certificates'
import { Award, ChevronDown, Download, Play, RefreshCw, Route } from 'lucide-react'
import { FaiscaBotao } from '../../faisca/faisca-parts'
import { ExploradorRecado, Ladrilho, OuvirRedondo } from '../pagina'
import { dataPorExtenso, FiguraDoRecado } from './pecas'

export interface ProximoCertificado {
  titulo: string
  faltam: number
  href: string
}

const faltamAulas = (n: number) =>
  n === 1 ? 'Falta terminar 1 aula.' : `Falta terminar ${n} aulas.`

/**
 * Meus certificados (pranchas Certificados e CertificadosVazio): cada um com a cara de certificado,
 * a capa do curso e a data; o próximo que dá para ganhar no fim. A leitura, a paginação e o baixar
 * são os de sempre (`OwnCertificates`); aqui muda só o desenho.
 */
export function Certificados({
  capas,
  proximo,
}: {
  /** A capa de cada curso, pelo título (o certificado guarda só o título). */
  capas: Readonly<Record<string, string>>
  proximo: ProximoCertificado | null
}) {
  return (
    <OwnCertificates
      skin="kids"
      render={(estado) => <Lista estado={estado} capas={capas} proximo={proximo} />}
    />
  )
}

function Lista({
  estado,
  capas,
  proximo,
}: {
  estado: OwnCertificatesView
  capas: Readonly<Record<string, string>>
  proximo: ProximoCertificado | null
}) {
  const { certificates, pendingReview, busy, failed, sessionChanged, hasMore } = estado
  if (!certificates)
    return failed || sessionChanged ? (
      <ExploradorRecado
        id="certificados-falharam"
        pose="thinking"
        titulo="Seus certificados não vieram agora."
        texto="Eles continuam guardados."
      >
        <BotaoDoExplorador
          cor="amarelo"
          icone={RefreshCw}
          onClick={() => (sessionChanged ? window.location.reload() : estado.reload())}
        >
          Tentar de novo
        </BotaoDoExplorador>
      </ExploradorRecado>
    ) : (
      <EsperaDaFaixa ferramenta="personagem" lugar="parte" frase="Buscando seus certificados" />
    )
  if (!certificates.length && !pendingReview)
    return (
      <ExploradorRecado
        id="certificados-vazio"
        icone={<FiguraDoRecado icone={Award} cor="ajuda" />}
        titulo="Seu primeiro certificado está perto."
        texto="Termine um curso e ele aparece aqui, com o seu nome."
      >
        {proximo ? (
          <FaiscaBotao
            href={proximo.href}
            amarelo
            className="fx-botao--ex"
            icone={<Play className="size-6" strokeWidth={2.6} aria-hidden />}
          >
            Continuar o curso
          </FaiscaBotao>
        ) : null}
        <FaiscaBotao
          href="/trilhas"
          branco
          className="fx-botao--ex text-(--sz-ink)"
          icone={<Route className="size-6" strokeWidth={2.6} aria-hidden />}
        >
          Ver as trilhas
        </FaiscaBotao>
      </ExploradorRecado>
    )
  return (
    <>
      <ul
        aria-label="Meus certificados"
        className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 md:gap-6 xl:grid-cols-3"
      >
        {certificates.map((item) => {
          const capa = capas[item.courseTitle]
          const quando = dataPorExtenso(item.issuedAt)
          return (
            <li key={item.id} className="fx-carta flex min-w-0 flex-col p-3">
              <div className="flex flex-1 flex-col items-center gap-2.5 rounded-[1.25rem] border-(--sz-yellow) border-[6px] bg-[#fffdf5] p-3.5 text-center">
                {capa ? (
                  <img src={capa} alt="" className="aspect-[2/1] w-full rounded-xl object-cover" />
                ) : (
                  <span className="grid aspect-[2/1] w-full place-items-center rounded-xl bg-[#fff3c4]">
                    <Award className="size-16 text-[#8a5a00]" strokeWidth={2} aria-hidden />
                  </span>
                )}
                <span className="sz-display text-[#5b3a00]">Certificado</span>
                <h2 className="sz-display m-0 text-2xl leading-tight [overflow-wrap:anywhere]">
                  {item.courseTitle}
                </h2>
                <p className="m-0 mt-auto font-extrabold text-(--sz-ink-muted)">
                  {item.studentName}
                  {quando ? ` · ${quando}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2.5 px-1 pt-3.5 pb-1">
                {item.available ? (
                  <BotaoDoExplorador
                    cor="verde"
                    icone={Download}
                    className="min-w-0 flex-1"
                    aria-label={`Baixar o certificado de ${item.courseTitle}`}
                    disabled={estado.downloading !== null || sessionChanged}
                    onClick={() => estado.download(item.id)}
                  >
                    {estado.downloading === item.id ? 'Baixando' : 'Baixar'}
                  </BotaoDoExplorador>
                ) : (
                  <p role="status" className="m-0 min-w-0 flex-1 font-extrabold">
                    Este não dá para baixar agora.
                  </p>
                )}
                <OuvirRedondo
                  textos={['Certificado', item.courseTitle]}
                  rotulo={`Ouvir: ${item.courseTitle}`}
                />
              </div>
            </li>
          )
        })}
      </ul>
      {pendingReview ? (
        <p role="status" className="fx-carta m-0 p-5 font-extrabold text-lg">
          A equipe está conferindo um certificado antigo seu.
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="m-0 font-extrabold text-lg">
          Não deu certo agora. Tente de novo.
        </p>
      ) : null}
      {hasMore ? (
        <div className="flex justify-center">
          <BotaoDoExplorador icone={ChevronDown} disabled={busy} onClick={estado.loadMore}>
            Ver mais
          </BotaoDoExplorador>
        </div>
      ) : null}
      {proximo ? (
        <section
          aria-labelledby="proximo-certificado"
          className="fx-carta flex flex-wrap items-center gap-x-5.5 gap-y-4 bg-(--sz-surface-2) px-5 py-5.5 md:px-6.5"
        >
          <Ladrilho icone={Award} cor="#6b7890" className="size-15.5" />
          <div className="min-w-0 flex-1 basis-52">
            <h2
              id="proximo-certificado"
              className="sz-display m-0 text-[1.625rem] leading-tight [overflow-wrap:anywhere]"
            >
              O próximo: {proximo.titulo}
            </h2>
            <p className="m-0 font-extrabold text-(--sz-ink-muted) text-[1.1875rem]">
              {faltamAulas(proximo.faltam)}
            </p>
          </div>
          <FaiscaBotao
            href={proximo.href}
            amarelo
            className="fx-botao--ex max-sm:w-full"
            icone={<Play className="size-6" strokeWidth={2.6} aria-hidden />}
          >
            Continuar o curso
          </FaiscaBotao>
        </section>
      ) : null}
    </>
  )
}
