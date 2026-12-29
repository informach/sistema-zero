import { CERTIFICATE_ISSUER, formatWorkloadHours } from '@sistemazero/core/course/certificate'
import { Ladrilho } from '@sistemazero/member-shell/components/kids'
import type { CertificateValidationView } from '@sistemazero/member-shell/lib/types'
import { BadgeCheck, RefreshCw, ShieldAlert } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PortaDoKids, RecadoDaPorta } from '@/components/kids/entrada/porta'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Validar certificado do Sistema Zero',
  description: 'Confirme a autenticidade de um certificado emitido pelo Sistema Zero.',
  // Página alcançável anonimamente (link/QR). NÃO indexar (plataforma infantil).
  robots: { index: false, follow: false },
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

const NOT_VALID: CertificateValidationView = {
  valid: false,
  revoked: false,
  studentName: null,
  courseTitle: null,
  issuedAt: null,
  revokedAt: null,
  serial: null,
}

// Fuso FIXO de São Paulo — casa com a data IMPRESSA no PDF (certificate-pdf.ts) e com a
// convenção do app (gamificação). Em UTC, uma emissão à noite no BR exibiria aqui um dia
// diferente do que está no diploma.
const DATE_FMT = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function formatDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return DATE_FMT.format(d)
}

/**
 * Página PÚBLICA (sem login) de validação de certificado — aberta pelo QR. Fica FORA
 * do grupo `(app)` (sem sidebar/gate). Mostra só dados não-sensíveis (nome de exibição
 * + curso + data + série). Busca no servidor pelo client público do members.
 */
export default async function ValidarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) notFound()

  const { status, body } = await shell.members.validateCertificate(id)
  // 5xx (inclui o 503 fail-soft do `publicGet` quando o gateway/members soluça) NÃO é
  // um veredito: cair no ramo "inválido" aqui acusaria um certificado REAL de ser falso
  // a quem escaneou o QR. Só status 200 com `valid` é uma resposta autoritativa.
  const serviceError = status >= 500
  const v: CertificateValidationView =
    !serviceError && body && typeof body === 'object' && 'valid' in body
      ? (body as CertificateValidationView)
      : NOT_VALID
  const revoked = !v.valid && v.revoked

  // Quem confere costuma ser um adulto (escola, responsável, empresa): o veredito vai no desenho, no
  // título e nos dados, sem o Zappy e sem o Ouvir.
  const veredito = serviceError
    ? {
        figura: <Ladrilho icone={RefreshCw} cor="cinza" />,
        titulo: 'Não foi possível validar agora',
        texto: (
          <p className="kz-texto">
            Algo falhou ao conferir este certificado. Recarregue a página em alguns instantes.
          </p>
        ),
      }
    : v.valid
      ? {
          figura: <Ladrilho icone={BadgeCheck} cor="verde" />,
          titulo: 'Certificado válido!',
          texto: (
            <>
              <QuemConcluiu v={v} />
              <p className="kz-apoio">Emitido em {formatDate(v.issuedAt)}</p>
              <CertificateFacts v={v} />
              <Serial v={v} />
            </>
          ),
        }
      : revoked
        ? {
            figura: <Ladrilho icone={ShieldAlert} cor="vermelho" />,
            titulo: 'Certificado revogado',
            texto: (
              <>
                <QuemConcluiu v={v} />
                <p className="kz-texto">Este certificado foi revogado e não é mais válido.</p>
                {v.revokedAt ? (
                  <p className="kz-apoio">Revogado em {formatDate(v.revokedAt)}</p>
                ) : null}
                <Serial v={v} />
              </>
            ),
          }
        : {
            figura: <Ladrilho icone={ShieldAlert} cor="vermelho" />,
            titulo: 'Certificado não encontrado',
            texto: (
              <p className="kz-texto">
                Este certificado não existe ou não é mais válido. Confira o código do QR.
              </p>
            ),
          }

  return (
    <PortaDoKids inicio="/">
      <RecadoDaPorta titulo={veredito.titulo} figura={veredito.figura} ouvir={null}>
        {veredito.texto}
      </RecadoDaPorta>
    </PortaDoKids>
  )
}

function QuemConcluiu({ v }: { v: CertificateValidationView }) {
  return (
    <p className="kz-texto">
      {v.studentName ? (
        <>
          <strong>{v.studentName}</strong> concluiu
        </>
      ) : (
        'Este certificado foi emitido'
      )}
      {v.courseTitle ? <strong className="kz-nome block">{v.courseTitle}</strong> : null}
    </p>
  )
}

function Serial({ v }: { v: CertificateValidationView }) {
  return v.serial ? <p className="kz-apoio">Nº {v.serial}</p> : null
}

/**
 * Carga horária, quem ministrou e quem emitiu (30/11/2026): o que faculdades e empresas conferem
 * para abater as horas. Sem os campos (members anterior), a linha some.
 */
function CertificateFacts({ v }: { v: CertificateValidationView }) {
  const workload = formatWorkloadHours(v.workloadHours)
  const instructor = v.instructor
  return (
    <dl className="kz-apoio m-0 grid gap-1">
      {workload ? (
        <div>
          <dt className="inline">Carga horária: </dt>
          <dd className="m-0 inline font-black text-(--sz-ink)">{workload}</dd>
        </div>
      ) : null}
      {instructor ? (
        <div>
          <dt className="inline">Ministrado por: </dt>
          <dd className="m-0 inline font-black text-(--sz-ink)">
            {[instructor.name, ...instructor.credentials].join(' · ')}
          </dd>
        </div>
      ) : null}
      <div>
        <dt className="inline">Emitido por: </dt>
        <dd className="m-0 inline font-black text-(--sz-ink)">
          {CERTIFICATE_ISSUER.legalName} · CNPJ {CERTIFICATE_ISSUER.cnpj}
        </dd>
      </div>
    </dl>
  )
}
