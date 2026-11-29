import {
  type InstitutionCodePublicView,
  institutionCodeStateMessage,
} from '@sistemazero/core/institutions'
import { buttonVariants } from '@sistemazero/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@sistemazero/ui/card'
import Link from 'next/link'
import { AUTH_CARD, AUTH_TITLE } from '@/components/kids/auth-card'
import { CodigoRetryField } from '@/components/kids/codigo-retry-field'
import { InstitutionSeal } from '@/components/kids/institution-seal'
import {
  CODE_EXAMPLE,
  codeHeadline,
  codeIntro,
  codeStepTitle,
  parentLoginForCode,
  stepTitles,
} from '@/lib/codigo-inscricao'
import { CodigoConta } from './codigo-conta'

/** O que a página pública do código mostra (decidido pela página no servidor). */
export type CodigoPublicoView =
  | { kind: 'student'; code: string | null }
  | { kind: 'not-found' }
  | { kind: 'rate-limited' }
  | { kind: 'unavailable' }
  | { kind: 'code'; code: InstitutionCodePublicView }

/**
 * A apresentação da conta da inscrição pelo código (lote 14, seção 7.4), sem leitura nenhuma: a
 * página decide o estado e passa aqui. Na sessão de criança, só o recado para chamar um adulto,
 * sem preço, oferta nem nome de instituição.
 */
export function CodigoPublico({ view }: { view: CodigoPublicoView }) {
  if (view.kind === 'student')
    return (
      <Card className={AUTH_CARD}>
        <CardContent className="flex flex-col gap-4 pt-6">
          <p className="m-0 text-base">
            Esta página é para os responsáveis. Peça a um adulto da sua família para abrir este
            link.
          </p>
          <Link
            href={view.code ? parentLoginForCode(view.code) : '/login/responsavel'}
            className={buttonVariants({ variant: 'outline', className: 'h-11' })}
          >
            Sou o responsável
          </Link>
        </CardContent>
      </Card>
    )
  if (view.kind === 'not-found')
    return (
      <Card className={AUTH_CARD}>
        <CardHeader>
          <CardTitle className={AUTH_TITLE}>Não encontramos este código</CardTitle>
          <p className="m-0 text-muted-foreground text-sm">
            Confira o código com quem passou para você. Ele tem letras, números e hífen, como{' '}
            {CODE_EXAMPLE}.
          </p>
        </CardHeader>
        <CardContent>
          <CodigoRetryField basePath="/codigo" />
        </CardContent>
      </Card>
    )
  if (view.kind !== 'code')
    return (
      <Card className={AUTH_CARD}>
        <CardContent className="pt-6">
          <p role="alert" className="m-0 text-base">
            {view.kind === 'rate-limited'
              ? 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
              : 'Não conseguimos conferir o código agora. Tente de novo em instantes.'}
          </p>
        </CardContent>
      </Card>
    )
  const code = view.code
  if (code.state !== 'disponivel')
    return (
      <div className="flex flex-col gap-5">
        <InstitutionSeal name={code.institutionName} />
        <Card className={AUTH_CARD}>
          <CardContent className="pt-6">
            <p role="status" className="m-0 text-base">
              {institutionCodeStateMessage(code.state, code.institutionName)}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  return (
    <div className="flex flex-col gap-5">
      <InstitutionSeal name={code.institutionName} />
      <div className="flex flex-col gap-2">
        <h1 className="sz-display m-0 text-[1.75rem] leading-tight">
          {codeHeadline(code.institutionKind, code.institutionName)}
        </h1>
        <p className="m-0 text-muted-foreground">
          {codeIntro(code.institutionKind, code.institutionName)}
        </p>
      </div>
      {code.institutionKind === 'escola' ? null : (
        <section aria-labelledby="codigo-passo-1" className="flex flex-col gap-1">
          <h2 id="codigo-passo-1" className="m-0 font-extrabold text-base">
            {codeStepTitle(code.institutionKind)}
          </h2>
          <p className="m-0 text-sm">
            {code.institutionKind === 'clinica'
              ? 'Código que a clínica passou: '
              : 'Código que o projeto passou: '}
            <strong>{code.code}</strong>
          </p>
          <p className="m-0 text-sm">Tudo certo: {code.institutionName}.</p>
        </section>
      )}
      <Card className={AUTH_CARD}>
        <CardHeader>
          <CardTitle className={AUTH_TITLE}>{stepTitles(code.institutionKind).account}</CardTitle>
          <p className="m-0 text-muted-foreground text-sm">
            Entre com a sua conta do Sistema Zero ou crie uma agora. É a mesma conta da área dos
            pais.
          </p>
        </CardHeader>
        <CardContent>
          <CodigoConta code={code.code} />
        </CardContent>
      </Card>
    </div>
  )
}
