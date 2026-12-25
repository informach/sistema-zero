'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  desde,
  Grade,
  Janela,
  Lembrete,
  Recado,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  type OwnCertificate,
  useOwnCertificates,
} from '@sistemazero/member-shell/lib/use-own-certificates'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { Award, ChevronDown, Clock, Download, Eye, Link2, Route } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { dataPorExtenso } from '@/lib/data-por-extenso'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'

/** O curso que vai dar o próximo certificado: o começado ou, sem nenhum, o seguinte da trilha. */
export interface ProximoCertificado {
  titulo: string
  capa: string | null
  faltam: number
  href: string
  comecado: boolean
}

const faltamAulas = (n: number) => (n === 1 ? 'Falta 1 aula.' : `Faltam ${n} aulas.`)

/**
 * Meus certificados, nas sete faixas: um cartão por curso, com moldura amarela, e o próximo que dá
 * para ganhar. "Mostrar" abre o certificado grande na tela, sem baixar arquivo. Na Faísca não há
 * Baixar: o papel fica com um adulto.
 */
export function MeusCertificados({
  capas,
  proximo,
}: {
  /** A capa de cada curso, pelo título: o certificado guarda só o título. */
  capas: Readonly<Record<string, string>>
  proximo: ProximoCertificado | null
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const lido = useOwnCertificates()
  const [aberto, setAberto] = useState<OwnCertificate | null>(null)
  const naFaisca = faixa === 'faisca'
  const { certificates, pendingReview, failed, sessionChanged } = lido
  if (!certificates)
    return failed || sessionChanged ? (
      <NaoAbriu
        titulo="Os certificados não vieram agora"
        frase="Eles estão guardados."
        tentarDeNovo={sessionChanged ? () => window.location.reload() : lido.reload}
      />
    ) : (
      <EsperaDaFaixa ferramenta="personagem" lugar="parte" frase="Buscando seus certificados" />
    )
  if (!certificates.length && !pendingReview)
    return <Nenhum faixa={faixa} curso={proximo?.href ?? '/trilhas'} />
  return (
    <>
      {pendingReview ? (
        <Lembrete icone={Clock} tom="mudou">
          A equipe está conferindo um certificado antigo seu.
          {certificates.length ? ' Os outros estão aqui.' : ''}
        </Lembrete>
      ) : null}
      {certificates.length ? (
        <Grade colunas={3}>
          {certificates.map((item) => (
            <Certificado
              key={item.id}
              item={item}
              capa={capas[item.courseTitle] ?? null}
              baixando={lido.downloading}
              onMostrar={() => setAberto(item)}
              onBaixar={() => lido.download(item.id)}
            />
          ))}
          {certificates.length === 1 && !lido.hasMore && !naFaisca ? (
            <li className="kz-certificado-vago">
              <Award strokeWidth={2} aria-hidden />
              <b className="kz-nome">O próximo entra aqui</b>
            </li>
          ) : null}
        </Grade>
      ) : null}
      {failed && !aberto ? (
        <AvisoDeFalha>Não deu certo agora. O certificado continua guardado.</AvisoDeFalha>
      ) : null}
      {lido.hasMore ? (
        <div className="kz-acoes">
          <Botao
            papel="outro"
            icone={ChevronDown}
            ocupado={lido.busy ? 'Buscando' : false}
            onClick={lido.loadMore}
          >
            Ver mais
          </Botao>
        </div>
      ) : null}
      {naFaisca ? (
        <Cartao como="section" aria-labelledby="no-papel" className="kz-certificado-proximo">
          <Familia arte="adulto" faixa={faixa} />
          <h2 id="no-papel" className="kz-secao">
            Quer no papel ou no celular da família?
          </h2>
          <ZappyOuvirButton textos={['Quer no papel ou no celular da família?']} compacto />
          <ChamarAdulto />
        </Cartao>
      ) : proximo ? (
        <Cartao como="section" aria-labelledby="o-proximo" className="kz-certificado-proximo">
          {proximo.capa ? <img src={proximo.capa} alt="" /> : null}
          <div>
            <h2 id="o-proximo" className="kz-nome">
              O próximo: {proximo.titulo}
            </h2>
            <p className="kz-apoio">{faltamAulas(proximo.faltam)}</p>
          </div>
          {crianca ? (
            <ZappyOuvirButton
              textos={[`O próximo: ${proximo.titulo}.`, faltamAulas(proximo.faltam)]}
              compacto
            />
          ) : null}
          <Botao como={Link} href={proximo.href} prefetch={false} papel="seguir">
            {proximo.comecado ? 'Continuar o curso' : 'Começar o curso'}
          </Botao>
        </Cartao>
      ) : null}
      {aberto ? (
        <CertificadoAberto
          item={aberto}
          faixa={faixa}
          baixando={lido.downloading === aberto.id}
          falhou={failed}
          onBaixar={() => lido.download(aberto.id)}
          onFechar={() => setAberto(null)}
        />
      ) : null}
    </>
  )
}

function Nenhum({ faixa, curso }: { faixa: AgeBand | null; curso: string }) {
  const naFaisca = faixa === 'faisca'
  const titulo = 'O primeiro vai aparecer aqui!'
  const frase = naFaisca
    ? 'Termine um curso para ganhar.'
    : 'Termine um curso para ganhar, com o seu nome.'
  return (
    <Recado
      titulo={titulo}
      figura={<Familia arte="premio" faixa={faixa} />}
      ouvir={[titulo, frase]}
      acoes={
        <Botao
          como={Link}
          href={naFaisca ? curso : '/trilhas'}
          prefetch={false}
          papel="seguir"
          icone={naFaisca ? undefined : Route}
        >
          {naFaisca ? 'Ver meu curso' : 'Ver as trilhas'}
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

function Certificado({
  item,
  capa,
  baixando,
  onMostrar,
  onBaixar,
}: {
  item: OwnCertificate
  capa: string | null
  baixando: string | null
  onMostrar: () => void
  onBaixar: () => void
}) {
  const faixa = useFaixa()
  const naFaisca = faixa === 'faisca'
  const quando = dataPorExtenso(item.issuedAt)
  return (
    <Cartao como="li" className="kz-certificado">
      <div className="kz-certificado__moldura">
        {naFaisca ? (
          <>
            <Award strokeWidth={2.2} aria-hidden />
            <b className="kz-nome">{item.studentName}</b>
            <span className="kz-apoio">{item.courseTitle}</span>
          </>
        ) : (
          <>
            {capa ? (
              <img src={capa} alt="" loading="lazy" />
            ) : (
              <span className="kz-certificado__sem-capa">
                <Award strokeWidth={2} aria-hidden />
              </span>
            )}
            <span className="kz-certificado__marca">
              <Award strokeWidth={2.4} aria-hidden />
              Certificado
            </span>
            <h2 className="kz-nome">{item.courseTitle}</h2>
            <p className="kz-apoio">
              {item.studentName}
              {quando ? `, ${quando}` : ''}
              {faixa && desde(faixa, 'construtor') ? <span>Nº {item.serial}</span> : null}
            </p>
          </>
        )}
      </div>
      {naFaisca ? (
        <div className="kz-linha">
          <h2 className="kz-nome min-w-0 flex-1">{item.courseTitle}</h2>
          <ZappyOuvirButton
            textos={['Certificado', item.courseTitle]}
            rotulo={`Ouvir: ${item.courseTitle}`}
            compacto
          />
        </div>
      ) : null}
      {item.available ? (
        <div className="kz-certificado__botoes">
          <Botao
            papel="outro"
            icone={Eye}
            cheio
            aria-label={`Mostrar o certificado de ${item.courseTitle}`}
            onClick={onMostrar}
          >
            Mostrar
          </Botao>
          {naFaisca ? null : (
            <Botao
              papel="outro"
              icone={Download}
              cheio
              aria-label={`Baixar o certificado de ${item.courseTitle}`}
              disabled={baixando !== null && baixando !== item.id}
              ocupado={baixando === item.id ? 'Baixando' : false}
              onClick={onBaixar}
            >
              Baixar
            </Botao>
          )}
        </div>
      ) : (
        <p role="status" className="kz-certificado__parado">
          <Clock strokeWidth={2.4} aria-hidden />
          Este não dá para baixar agora.
        </p>
      )}
    </Cartao>
  )
}

/** O certificado grande, para mostrar a alguém sem abrir um arquivo. */
function CertificadoAberto({
  item,
  faixa,
  baixando,
  falhou,
  onBaixar,
  onFechar,
}: {
  item: OwnCertificate
  faixa: AgeBand | null
  baixando: boolean
  falhou: boolean
  onBaixar: () => void
  onFechar: () => void
}) {
  async function copiar() {
    try {
      // A página pública de conferência. Nada é publicado sozinho: a pessoa escolhe para quem manda.
      await navigator.clipboard.writeText(
        `${window.location.origin}/validar/${encodeURIComponent(item.id)}`,
      )
      toast.success('Link copiado.')
    } catch {
      toast.error('O link não foi copiado. Tente de novo.')
    }
  }
  return (
    <Janela
      titulo="Meu certificado"
      largura="larga"
      ouvir={['Meu certificado', `Você terminou o curso ${item.courseTitle}.`]}
      onFechar={onFechar}
      acoes={
        faixa === 'faisca' ? null : (
          <>
            <Botao
              papel="seguir"
              icone={Download}
              ocupado={baixando ? 'Baixando' : false}
              onClick={onBaixar}
            >
              Baixar
            </Botao>
            {faixa && desde(faixa, 'arquiteto') ? (
              <Botao papel="outro" icone={Link2} onClick={() => void copiar()}>
                Copiar link
              </Botao>
            ) : null}
          </>
        )
      }
    >
      <div className="kz-diploma">
        {faixa === 'realizador' ? (
          <img
            src="/logo-sistema-zero-fundo-claro.svg"
            alt="Sistema Zero"
            width={1290}
            height={153}
            className="kz-diploma__logo"
          />
        ) : (
          <SystemLogo system="kids" surface="claro" className="kz-diploma__logo" />
        )}
        <span className="kz-certificado__marca">
          <Award strokeWidth={2.4} aria-hidden />
          Certificado
        </span>
        <p className="kz-diploma__nome">{item.studentName}</p>
        <p>terminou o curso</p>
        <p className="kz-secao">{item.courseTitle}</p>
        <div className="kz-diploma__pe">
          <p className="kz-apoio">
            {dataPorExtenso(item.issuedAt, { ano: true })}
            <span>Certificado nº {item.serial}</span>
          </p>
          <span className="kz-diploma__zappy">
            <Zappy pose="celebrating" />
          </span>
        </div>
      </div>
      {falhou ? (
        <AvisoDeFalha>Não deu para baixar agora. O certificado continua guardado.</AvisoDeFalha>
      ) : null}
    </Janela>
  )
}
