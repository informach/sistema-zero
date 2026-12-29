import {
  BookOpen,
  CalendarDays,
  LockKeyhole,
  MessageCircle,
  Palette,
  ShieldCheck,
  TabletSmartphone,
} from 'lucide-react'
import Link from 'next/link'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { conviteHref } from '@/lib/convite-comunidade'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { linhaDaVaga, type VagaDaFamilia } from '@/lib/minha-familia'

const passos = [
  {
    icone: ShieldCheck,
    titulo: 'Um perfil para cada criança',
    texto:
      'A data de nascimento define a faixa do Kids. As atividades e as ferramentas acompanham a idade de quem está aprendendo.',
  },
  {
    icone: TabletSmartphone,
    titulo: 'Você escolhe como ela entra',
    texto:
      'Autorize outro aparelho com um código ou abra o Kids neste dispositivo. Você decide os limites de tempo e o que pode ser compartilhado.',
  },
  {
    icone: CalendarDays,
    titulo: 'Descubra como ela pensa',
    texto:
      'Veja o que ela praticou na semana e explore as criações dela. Pergunte “O que você tentou primeiro?” e deixe que ela mostre o caminho.',
  },
]

export function PrimeirosPassos({ vaga }: { vaga: VagaDaFamilia }) {
  const linha = linhaDaVaga(vaga)
  const semAcesso = vaga.kind === 'plano' && vaga.allowance.kind === 'none'
  const escolher = vaga.kind === 'cadastro'
  const cheia = !semAcesso && !linha.falhou && !linha.temVaga && !escolher
  return (
    <div className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <header className="sz-band-tone sz-parte-familia grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_30%]">
        <div className="flex flex-col items-start gap-3">
          <span className="sz-kicker">Acompanhamento do Kids</span>
          <h1 className="sz-h1">Minha família</h1>
          <p className="sz-lead">
            {semAcesso
              ? 'Você pode estudar no Família sem cadastrar uma criança. Se quiser conhecer o Kids, veja como acompanhar o que ela aprende e cria.'
              : 'Quando for a hora de começar no Kids, crie um perfil para a criança. Enquanto isso, você pode seguir aprendendo por aqui.'}
          </p>
          {linha.falhou ? (
            <FalhaParcial texto={linha.texto} />
          ) : (
            <>
              <p className="flex items-start gap-2 font-bold text-[0.95rem]">
                {semAcesso ? <LockKeyhole aria-hidden className="mt-1 size-4 shrink-0" /> : null}
                {linha.texto}
              </p>
              <div className="flex flex-wrap gap-2">
                {semAcesso ? (
                  <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className="sz-btn min-h-11">
                    Continuar em Aprender
                  </Link>
                ) : null}
                <Link
                  href={
                    semAcesso
                      ? FAMILIA_ROUTES.pacote
                      : cheia
                        ? FAMILIA_ROUTES.compras
                        : FAMILIA_ROUTES.novaCrianca
                  }
                  prefetch={false}
                  className={semAcesso ? 'sz-btn-outline min-h-11' : 'sz-btn min-h-11'}
                >
                  {semAcesso
                    ? 'Conhecer a assinatura'
                    : cheia
                      ? 'Conferir vagas e compras'
                      : escolher
                        ? 'Conferir vagas no cadastro'
                        : 'Adicionar uma criança'}
                </Link>
                {!semAcesso ? (
                  <Link
                    href={FAMILIA_ROUTES.aprender}
                    prefetch={false}
                    className="sz-btn-quiet min-h-11"
                  >
                    Continuar em Aprender
                  </Link>
                ) : null}
              </div>
            </>
          )}
        </div>
        <img
          src="/entrada/71001c507c76fc2c.svg"
          alt=""
          className="max-h-56 w-full object-contain max-md:max-h-32"
        />
      </header>
      <section aria-labelledby="como-acompanhar" className="flex flex-col gap-4">
        <h2 id="como-acompanhar" className="sz-h2">
          Como você acompanha a criança
        </h2>
        <ul className="grid list-none gap-4 p-0 md:grid-cols-3">
          {passos.map(({ icone: Icone, titulo, texto }) => (
            <li
              key={titulo}
              className="sz-card sz-parte-familia flex flex-col items-start gap-2 p-5"
            >
              <span className="sz-ico">
                <Icone aria-hidden />
              </span>
              <h3 className="sz-h3">{titulo}</h3>
              <p className="text-[0.92rem] text-muted-foreground">{texto}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="sz-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex-1 basis-72">
          <h2 className="sz-h3">Uma ideia para experimentar hoje</h2>
          <p className="mt-1 text-[0.92rem]">
            Desenhe três momentos da manhã e troque a ordem das cenas. Que história dá para
            inventar? Vale usar papel e lápis.
          </p>
        </div>
        <Link href="/criar?ideia=rotina" prefetch={false} className="sz-btn-outline min-h-11">
          <Palette aria-hidden />
          Ver a ideia em Criar
        </Link>
      </section>
      <div className="flex flex-wrap gap-x-6">
        <Link
          href="/comunidade?canal=dia-a-dia-em-casa"
          prefetch={false}
          className="sz-link inline-flex min-h-11 items-center gap-2 text-[0.9rem]"
        >
          <MessageCircle className="size-5" aria-hidden />
          Conhecer a Comunidade
        </Link>
        {semAcesso || cheia ? (
          <Link
            href={FAMILIA_ROUTES.novaCrianca}
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center gap-2 text-[0.9rem]"
          >
            <BookOpen className="size-5" aria-hidden />
            Consultar um cadastro em andamento
          </Link>
        ) : null}
      </div>
    </div>
  )
}

export function IdeiaEmFamilia() {
  return (
    <section
      aria-labelledby="mapa-familia"
      className="sz-cartao-parte sz-parte-criar flex flex-wrap items-center justify-between gap-4 p-5 md:p-6"
    >
      <div className="flex flex-1 basis-[25rem] flex-col gap-2">
        <span className="sz-kicker text-(--parte)">Para fazer em família</span>
        <h2 className="sz-h2" id="mapa-familia">
          Quem vai esconder o tesouro?
        </h2>
        <p>
          Uma pessoa desenha o mapa, a outra procura o tesouro. Depois, troquem de papel. Que pista
          fez a diferença?
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href="/criar?ideia=juntos" prefetch={false} className="sz-btn-outline min-h-11">
            Ver a ideia em Criar
          </Link>
          <Link
            href={conviteHref('criar-juntos')}
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
          >
            Explorar o assunto na Comunidade
          </Link>
        </div>
      </div>
      <img
        src="/entrada/71001c507c76fc2c.svg"
        alt=""
        className="max-h-40 w-full object-contain max-md:hidden md:w-[26%]"
      />
    </section>
  )
}
