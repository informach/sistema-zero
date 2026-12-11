import { Bell, Check, ChevronRight, Newspaper, Star, Users } from 'lucide-react'
import Link from 'next/link'

const PORTAS = [
  {
    href: '/comunidade/turma',
    titulo: 'Nossa turma',
    texto: 'Os colegas da sua oficina ao vivo.',
    Icone: Users,
    cor: '#0e7c86',
  },
  {
    href: '/mural-dos-criadores',
    titulo: 'Mural dos Criadores',
    texto: 'Projetos da faixa, com decisões e créditos.',
    Icone: Newspaper,
    cor: '#c8246f',
  },
  {
    href: '/clube-dos-criadores',
    titulo: 'Clube dos Criadores',
    texto: 'Desafios do mês e conversas da comunidade.',
    Icone: Star,
    cor: '#6d3bf5',
  },
  {
    href: '/recados',
    titulo: 'Recados da equipe',
    texto: 'Novidades e respostas para você.',
    Icone: Bell,
    cor: '#1b5cf3',
  },
] as const

const DICAS = [
  'Comente uma decisão do projeto, não a pessoa.',
  'Diga o que testou e o que aconteceu.',
  'Sugira um caso que pode quebrar a regra.',
  'Dê crédito quando usar a ideia de alguém.',
]

/**
 * A Comunidade no Arquiteto (proposta visual de 11/12/2026, prancha P10): as quatro portas
 * (Nossa turma, Mural, Clube e Recados) e as dicas de comentário da faixa com um exemplo.
 */
export function ArquitetoComunidade({ recados }: { recados: string | null }) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <span className="aq-rotulo text-(--sz-action)">Criar fica melhor em companhia</span>
        <h1 className="sz-display text-[2.375rem] leading-tight">Comunidade</h1>
        <p className="max-w-3xl font-bold text-(--sz-ink-muted) text-[1.0625rem]">
          Apresente decisões e critérios do projeto. Compare soluções com respeito e dê crédito às
          referências.
        </p>
      </header>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {PORTAS.map(({ href, titulo, texto, Icone, cor }) => (
          <li key={href}>
            <Link href={href} prefetch={false} className="aq-carta flex items-center gap-4 p-5">
              <span
                aria-hidden
                className="grid size-12 shrink-0 place-items-center rounded-[0.875rem] text-white"
                style={{ background: cor }}
              >
                <Icone className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="sz-display block text-[1.3125rem]">{titulo}</b>
                <span className="font-bold text-(--sz-ink-muted) text-sm">
                  {href === '/recados' && recados ? recados : texto}
                </span>
              </span>
              <ChevronRight className="size-6 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <section
        aria-labelledby="aq-bom-comentario"
        className="aq-carta flex flex-col gap-5 p-6 lg:flex-row"
      >
        <div className="min-w-0 flex-1">
          <h2 id="aq-bom-comentario" className="sz-display text-[1.375rem]">
            Um bom comentário ajuda a criar
          </h2>
          <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
            {DICAS.map((dica) => (
              <li key={dica} className="flex items-start gap-2.5 font-bold">
                <Check
                  className="mt-0.5 size-5 shrink-0 text-[#0b7a3e]"
                  strokeWidth={3}
                  aria-hidden
                />
                {dica}
              </li>
            ))}
          </ul>
        </div>
        <figure className="m-0 flex flex-col gap-2 rounded-2xl bg-(--chao-alt) p-4 lg:w-[23rem]">
          <figcaption className="aq-rotulo text-(--sz-ink-muted)">Exemplo</figcaption>
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0e7c86] font-black text-white"
            >
              L
            </span>
            <p className="rounded-xl bg-(--card) px-3.5 py-2.5 font-bold text-sm">
              Testei a fase 2 e o pulo por tempo deixa subir em parede. Você testou encostando no
              canto?
            </p>
          </div>
        </figure>
      </section>
    </div>
  )
}
