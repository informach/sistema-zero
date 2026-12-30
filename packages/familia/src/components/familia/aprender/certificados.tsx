'use client'

import { apiGet } from '@sistemazero/member-shell/lib/api'
import {
  CertificateDownloadError,
  downloadCertificateFile,
} from '@sistemazero/member-shell/lib/certificate-download'
import {
  type PublicOwnCertificateList,
  PublicOwnCertificateListSchema,
} from '@sistemazero/member-shell/lib/certificate-state'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { Download, Link2, Star } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import {
  type CertificadoDaLista,
  type CertificadosDados,
  certificadoDaPrevia,
  linhaDaPrevia,
  linhaDoCertificado,
  validarHref,
} from '@/lib/aprender-certificados'
import { type CursoEmAndamento, percentual } from '@/lib/aprender-percurso'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'

/**
 * Meus certificados em Aprender (Mesa da família, lote 4, prancha Certificados): a lista dos
 * concluídos com "Baixar PDF" e "Copiar link de validação" (o endereço público `/validar/<id>`), os
 * cursos que ainda vão gerar certificado, o aviso de que o certificado confirma a conclusão e a
 * prévia com os dados reais da pessoa. A primeira página chega lida do servidor; as seguintes, o
 * download e a cópia são daqui, com a mesma régua do `OwnCertificates` do member-shell (a troca de
 * sessão fecha a lista).
 */
export function Certificados({ dados }: { dados: CertificadosDados }) {
  const [lista, setLista] = useState<Read<PublicOwnCertificateList>>(dados.lista)
  const [busy, setBusy] = useState(false)
  const [baixando, setBaixando] = useState<string | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [indisponiveis, setIndisponiveis] = useState<ReadonlySet<string>>(new Set())
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [sessaoMudou, setSessaoMudou] = useState(false)
  const pendente = useRef(false)
  const capture = useLearningRequestInstance('own-certificates', () => {
    pendente.current = false
    setBusy(false)
    setBaixando(null)
    setSessaoMudou(true)
    setLista({ state: 'falhou' })
  })

  async function ler(continuar: boolean) {
    if (pendente.current || sessaoMudou) return
    const anterior = lista.state === 'ok' ? lista.value : null
    const cursor = continuar ? anterior?.nextCursor : null
    if (continuar && !cursor) return
    const isCurrent = capture()
    pendente.current = true
    setBusy(true)
    setErro(null)
    try {
      const query = cursor
        ? `?${new URLSearchParams({ afterIssuedAt: cursor.issuedAt, afterId: cursor.id })}`
        : ''
      const proxima = PublicOwnCertificateListSchema.parse(
        await apiGet<unknown>(`/api/certificates${query}`),
      )
      if (!isCurrent()) return
      if (
        continuar &&
        proxima.certificates.some((item) =>
          anterior?.certificates.some((velho) => velho.id === item.id),
        )
      )
        throw new Error('Página de certificados inconsistente.')
      setLista({
        state: 'ok',
        value: {
          ...proxima,
          certificates:
            continuar && anterior
              ? [...anterior.certificates, ...proxima.certificates]
              : proxima.certificates,
          legacyState:
            proxima.legacyState === 'classification_pending' ||
            (continuar && anterior?.legacyState === 'classification_pending')
              ? 'classification_pending'
              : 'known',
        },
      })
    } catch {
      if (!isCurrent()) return
      if (continuar) setErro('Não deu para ler mais certificados agora. Tente de novo.')
      else setLista({ state: 'falhou' })
    } finally {
      if (isCurrent()) {
        pendente.current = false
        setBusy(false)
      }
    }
  }

  async function baixar(id: string) {
    if (baixando || sessaoMudou) return
    const isCurrent = capture()
    setBaixando(id)
    setErro(null)
    try {
      await downloadCertificateFile(
        `/api/certificates/${encodeURIComponent(id)}/download`,
        'GET',
        isCurrent,
      )
    } catch (failure) {
      if (!isCurrent()) return
      if (
        failure instanceof CertificateDownloadError &&
        ['CERTIFICATE_REVOKED', 'CERTIFICATE_NOT_FOUND'].includes(failure.code)
      ) {
        setIndisponiveis((atual) => new Set([...atual, id]))
        setErro(
          'Este certificado não está disponível para baixar. Atualize a página para conferir.',
        )
      } else setErro('Não deu para baixar o certificado agora. Tente de novo.')
    } finally {
      if (isCurrent()) setBaixando(null)
    }
  }

  async function copiar(id: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${validarHref(id)}`)
      setCopiado(id)
    } catch {
      setCopiado(null)
      setErro(
        'Não deu para copiar o link. Ele é o endereço /validar seguido do número do certificado.',
      )
    }
  }

  const certificados = lista.state === 'ok' ? lista.value.certificates : []
  const previa = certificadoDaPrevia(certificados, escolhido)
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,31rem)]">
      <section
        aria-labelledby="certificados-lista"
        className="sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
      >
        <h2 id="certificados-lista" className="sz-h3">
          Concluídos
        </h2>
        {lista.state !== 'ok' ? (
          sessaoMudou ? (
            <p role="alert">A sessão mudou. Atualize a página para consultar seus certificados.</p>
          ) : (
            <NaoDeuParaLer onRetry={() => void ler(false)} retrying={busy}>
              Os certificados emitidos continuam valendo.
            </NaoDeuParaLer>
          )
        ) : (
          <>
            {lista.value.legacyState === 'classification_pending' ? (
              <p role="status" className="sz-flat p-3 text-[0.9rem]">
                Alguns certificados antigos precisam ser conferidos pela equipe. Os confirmados
                aparecem abaixo.
              </p>
            ) : null}
            {certificados.length === 0 ? (
              <Vazio
                nivel="p"
                icone={Star}
                titulo="Nenhum certificado ainda."
                texto="Na página de cada curso, confira se ele oferece certificado. Quando o seu for emitido, você poderá baixar o PDF aqui."
                acao={{ rotulo: 'Ver os cursos', href: FAMILIA_ROUTES.aprender }}
              />
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {certificados.map((certificado) => (
                  <Certificado
                    key={certificado.id}
                    certificado={certificado}
                    naPrevia={previa?.id === certificado.id}
                    podeEscolher={certificados.length > 1}
                    onEscolher={() => setEscolhido(certificado.id)}
                    indisponivel={
                      Boolean(certificado.revokedAt) || indisponiveis.has(certificado.id)
                    }
                    baixando={baixando}
                    bloqueado={sessaoMudou}
                    copiado={copiado === certificado.id}
                    onBaixar={() => void baixar(certificado.id)}
                    onCopiar={() => void copiar(certificado.id)}
                  />
                ))}
              </ul>
            )}
            {lista.value.nextCursor && !sessaoMudou ? (
              <button
                type="button"
                className="sz-btn-outline min-h-11 self-start"
                disabled={busy}
                onClick={() => void ler(true)}
              >
                {busy ? 'Lendo…' : 'Ver mais certificados'}
              </button>
            ) : null}
          </>
        )}
        {erro ? (
          <p role="alert" className="text-[0.9rem] text-destructive">
            {erro}
          </p>
        ) : null}
        {dados.emAndamento ? <EmAndamento cursos={dados.emAndamento} /> : null}
        <p className="text-[0.85rem] text-muted-foreground">
          O certificado confirma que você concluiu o curso. Ele não mede capacidade nem substitui
          formação profissional.
        </p>
      </section>
      {previa ? <Previa certificado={previa} /> : null}
    </div>
  )
}

function Certificado({
  certificado,
  naPrevia,
  podeEscolher,
  onEscolher,
  indisponivel,
  baixando,
  bloqueado,
  copiado,
  onBaixar,
  onCopiar,
}: {
  certificado: CertificadoDaLista
  naPrevia: boolean
  podeEscolher: boolean
  onEscolher(): void
  indisponivel: boolean
  baixando: string | null
  bloqueado: boolean
  copiado: boolean
  onBaixar(): void
  onCopiar(): void
}) {
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-[14px] p-4',
        naPrevia ? 'bg-(--parte-aprender-suave)' : 'border border-border',
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">{certificado.courseTitle}</b>
        <span className="text-[0.85rem] text-muted-foreground [overflow-wrap:anywhere]">
          {linhaDoCertificado(certificado)} · série{' '}
          <span className="whitespace-nowrap font-mono">{certificado.serial}</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {indisponivel ? (
          <p role="status" className="text-[0.9rem]">
            Certificado indisponível para baixar.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
              disabled={baixando !== null || bloqueado}
              aria-busy={baixando === certificado.id || undefined}
              aria-label={`Baixar PDF: ${certificado.courseTitle}`}
              onClick={onBaixar}
            >
              <Download aria-hidden />
              {baixando === certificado.id ? 'Baixando…' : 'Baixar PDF'}
            </button>
            <button
              type="button"
              className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
              aria-label={`Copiar link de validação: ${certificado.courseTitle}`}
              onClick={onCopiar}
            >
              <Link2 aria-hidden />
              Copiar link de validação
            </button>
          </>
        )}
        {podeEscolher && !naPrevia && !indisponivel ? (
          <button
            type="button"
            className="sz-btn-quiet sz-btn-sm min-h-11 text-[0.85rem]"
            aria-label={`Ver a prévia: ${certificado.courseTitle}`}
            onClick={onEscolher}
          >
            Ver a prévia
          </button>
        ) : null}
        <span role="status" className="text-[0.85rem]">
          {copiado ? 'Link copiado.' : ''}
        </span>
      </div>
    </li>
  )
}

function EmAndamento({ cursos }: { cursos: Read<readonly CursoEmAndamento[]> }) {
  if (cursos.state === 'ok' && cursos.value.length === 0) return null
  return (
    <div className="sz-flat flex flex-col gap-2 p-4">
      <b>Em andamento</b>
      {cursos.state !== 'ok' ? (
        <NaoDeuParaLer />
      ) : (
        <>
          {cursos.value.map((curso) => (
            <div
              key={curso.slug}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem]"
            >
              <span className="min-w-0 flex-1 basis-[12rem] [overflow-wrap:anywhere]">
                {curso.titulo}
              </span>
              <span
                role="progressbar"
                aria-label={`${curso.titulo}: ${curso.feitas} de ${curso.total} aulas`}
                aria-valuemin={0}
                aria-valuemax={Math.max(curso.total, 1)}
                aria-valuenow={Math.min(curso.feitas, Math.max(curso.total, 1))}
                className="sz-barra sz-parte-aprender w-[6.7rem] shrink-0 bg-(--card)"
              >
                <i style={{ width: `${percentual(curso.feitas, curso.total)}%` }} />
              </span>
              <span className="shrink-0 text-muted-foreground">
                {curso.feitas} de {curso.total}
              </span>
            </div>
          ))}
          <p className="text-[0.85rem] text-muted-foreground">
            O certificado aparece aqui quando você concluir todas as aulas.
          </p>
        </>
      )}
    </div>
  )
}

/** A prévia do PDF, com os dados reais do certificado (o nome completo vai no certificado). */
function Previa({ certificado }: { certificado: CertificadoDaLista }) {
  return (
    <figure className="m-0 flex min-w-0 flex-col">
      <div className="relative flex aspect-[1.414/1] flex-col justify-between overflow-hidden rounded-[18px] border border-border bg-(--card) py-6 pr-6 pl-10 shadow-(--sombra-cartao) max-sm:aspect-auto max-sm:gap-5 max-sm:pl-8">
        <span aria-hidden className="absolute inset-y-0 left-0 w-3.5 bg-(--parte-conta)" />
        <div className="flex items-center justify-between gap-3">
          <SystemLogo system="familia" surface="claro" label="" className="h-[18px] w-auto" />
          <Star aria-hidden className="size-7 fill-(--estrela) text-(--estrela)" />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="sz-kicker">Certificado de conclusão</span>
          <span className="font-black text-[1.45rem] leading-tight [overflow-wrap:anywhere]">
            {certificado.studentName}
          </span>
          <span className="text-[0.85rem]">concluiu o curso</span>
          <b className="[overflow-wrap:anywhere]">{certificado.courseTitle}</b>
          <span className="text-[0.85rem] text-muted-foreground">{linhaDaPrevia(certificado)}</span>
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[0.85rem] text-muted-foreground">
          <span>Série {certificado.serial}</span>
          <span className="[overflow-wrap:anywhere]">Confira em {validarHref(certificado.id)}</span>
        </div>
      </div>
      <figcaption className="px-1 pt-2 text-[0.85rem] text-muted-foreground">
        O certificado usa seu nome completo. Na Comunidade, você usa seu apelido.{' '}
        <Link
          href="/conta#dados"
          prefetch={false}
          className="sz-link inline-flex items-center min-h-11"
        >
          Conferir meus dados
        </Link>
      </figcaption>
    </figure>
  )
}
