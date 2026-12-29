import { ArrowLeft, MessagesSquare } from 'lucide-react'
import Link from 'next/link'
import { assuntos, type ConviteComunidade } from '@/lib/convite-comunidade'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { packageLockHref } from '@/lib/package-lock'
import { CartaoDaAjuda } from './combinados'

export function VoltarAoConvite({ convite }: { convite: ConviteComunidade }) {
  return (
    <Link
      href={convite.href}
      prefetch={false}
      className="sz-link inline-flex min-h-11 items-center gap-2 text-[0.9rem]"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {convite.voltar}
    </Link>
  )
}

export function ComunidadeFechada({ convite }: { convite: ConviteComunidade | null }) {
  return (
    <>
      <section
        aria-labelledby="comunidade-fechada"
        className="sz-card flex flex-col gap-5 p-5 md:p-7"
      >
        <div className="flex flex-col gap-2">
          <span className="sz-kicker flex items-center gap-2 text-(--parte-comunidade)">
            <MessagesSquare className="size-5" aria-hidden />
            Conversas da assinatura
          </span>
          <h2 id="comunidade-fechada" className="sz-h2">
            E depois da aula, como foi na prática?
          </h2>
          <p className="max-w-[55rem]">
            Uma ideia pode funcionar de um jeito em cada casa. Na Comunidade, pais, responsáveis e
            cuidadores contam o que tentaram, o que mudou e o que ainda é difícil.
          </p>
        </div>
        <div>
          <h3 className="sz-h3 mb-3">Exemplos de perguntas para levar à Comunidade</h3>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
            {Object.entries(assuntos)
              .sort(([a], [b]) => Number(b === convite?.canal) - Number(a === convite?.canal))
              .map(([slug, assunto]) => (
                <li key={slug} className="sz-flat flex flex-col gap-2 p-4">
                  <img
                    className="h-32 w-full object-contain max-md:hidden"
                    alt=""
                    src={assunto.imagem}
                  />
                  <b className="text-[0.9rem] text-(--parte-comunidade)">
                    {convite?.canal === slug ? convite.titulo : assunto.nome}
                  </b>
                  <p>{convite?.canal === slug ? convite.pergunta : assunto.pergunta}</p>
                </li>
              ))}
          </ul>
        </div>
        <div className="sz-cartao-parte sz-parte-comunidade flex flex-wrap items-center gap-4 p-5">
          <div className="flex flex-1 basis-[22rem] flex-col gap-1">
            <h3 className="sz-h3">Participe no seu ritmo</h3>
            <p className="text-[0.9375rem]">
              As conversas não estão incluídas no seu acesso atual. Com a assinatura, você pode
              começar só lendo e usar seu apelido quando quiser participar. Não é preciso cadastrar
              uma criança no Kids.
            </p>
          </div>
          <Link
            href={packageLockHref({ kind: 'community' })}
            prefetch={false}
            className="sz-btn min-h-11 max-sm:w-full"
          >
            Conhecer a assinatura
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          {convite ? (
            <VoltarAoConvite convite={convite} />
          ) : (
            <Link
              href={FAMILIA_ROUTES.aprender}
              prefetch={false}
              className="sz-link inline-flex min-h-11 items-center"
            >
              Voltar a Aprender
            </Link>
          )}
          <Link
            href={FAMILIA_ROUTES.compras}
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
          >
            Conferir meus acessos
          </Link>
        </div>
      </section>
      <CartaoDaAjuda />
    </>
  )
}
