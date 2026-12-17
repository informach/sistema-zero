import { Check, Gamepad2, Lock } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageBody } from '@/components/community/page'
import { CabecalhoComunidade } from '@/components/familia/comunidade-tabs'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import { SairDoRanking } from '@/components/familia/learn/sair-do-ranking'
import { AVISO_RANKING_EQUIPE } from '@/lib/adult-scoreboard'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { packageLockHref } from '@/lib/package-lock'
import {
  type JogoDoTema,
  jogosAteAgora,
  linhaDoJogoDoTema,
  MURAL_DO_TEMA_HREF,
  PASSOS_DO_TEMA,
  type PrateleiraDoTema,
  sobretituloDoTema,
  type TemaDados,
  type TemaDoMesRead,
} from '@/lib/tema-do-mes'

const CONVITE =
  'Participar não é obrigatório: é um convite para quem quiser criar com um ponto de partida.'

/** O cartão de um jogo da prateleira: a capa (ou o ladrilho), o título e "autor · jogadas". */
function JogoDaPrateleira({ jogo }: { jogo: JogoDoTema }) {
  const linha = linhaDoJogoDoTema(jogo)
  const corpo = (
    <>
      <span
        aria-hidden
        className="grid aspect-[4/3] place-items-center overflow-hidden bg-(--parte-suave) text-(--parte)"
      >
        {jogo.capa ? (
          <img src={jogo.capa} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Gamepad2 className="size-10" />
        )}
      </span>
      <span className="flex flex-col gap-1.5 p-3.5">
        <b className="[overflow-wrap:anywhere]">{jogo.titulo}</b>
        {linha ? <span className="text-[0.85rem] text-muted-foreground">{linha}</span> : null}
      </span>
    </>
  )
  const classe =
    'flex h-full flex-col overflow-hidden rounded-[18px] border border-border bg-card text-foreground no-underline transition-shadow hover:shadow-md'
  return jogo.href ? (
    <Link href={jogo.href} prefetch={false} className={classe}>
      {corpo}
    </Link>
  ) : (
    <div className={classe}>{corpo}</div>
  )
}

/** A prateleira do tema: "N jogos até agora", três cartões e "Ver todos" (o Mural com o tema). */
function Prateleira({ prateleira }: { prateleira: PrateleiraDoTema }) {
  if (prateleira.state === 'fechado') return null
  const total = prateleira.state === 'ok' ? prateleira.value.total : null
  return (
    <section aria-labelledby="prateleira-do-tema" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="prateleira-do-tema" className="sz-h2">
          Prateleira do tema
        </h2>
        <span className="flex flex-wrap items-center gap-x-4">
          {total !== null ? (
            <span className="text-[0.9rem] text-muted-foreground">{jogosAteAgora(total)}</span>
          ) : null}
          {prateleira.state === 'ok' && prateleira.value.jogos.length ? (
            <Link
              href={MURAL_DO_TEMA_HREF}
              prefetch={false}
              className="sz-link -my-3 inline-block py-3 text-[0.9rem]"
            >
              Ver todos
            </Link>
          ) : null}
        </span>
      </div>
      {prateleira.state !== 'ok' ? (
        <div className="sz-card p-5">
          <NaoDeuParaLer>Os jogos do tema continuam no Mural.</NaoDeuParaLer>
        </div>
      ) : prateleira.value.jogos.length === 0 ? (
        <Vazio
          cartao
          nivel="p"
          icone={Gamepad2}
          titulo="Ainda não há jogos no tema deste mês."
          texto="Quando alguém publicar, ele aparece aqui."
        />
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-3">
          {prateleira.value.jogos.map((jogo) => (
            <li key={jogo.id} className="min-w-0">
              <JogoDaPrateleira jogo={jogo} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** "Ranking e liga · Opcional": a chave desligada de saída e o ranking só para ver. */
function RankingOpcional({ viewerId, readOnly }: { viewerId: string; readOnly: boolean }) {
  return (
    <section
      id="ranking"
      aria-labelledby="ranking-e-liga"
      className="sz-card flex flex-col gap-3 p-5 max-md:p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="ranking-e-liga" className="sz-h3">
          Ranking e liga
        </h3>
        <span className="sz-tag sz-tag-marinho">Opcional</span>
      </div>
      <p className="m-0 text-[0.85rem] text-muted-foreground">
        O ranking soma a experiência do mês e a liga recomeça toda semana. Só aparece quem escolhe
        entrar.
      </p>
      <SairDoRanking viewerId={viewerId} variante="linha" readOnly={readOnly} />
      <Link
        href={FAMILIA_ROUTES.ranking}
        prefetch={false}
        className="sz-link -my-3 inline-block self-start py-3 text-(--parte) text-[0.9rem]"
      >
        Ver o ranking sem participar
      </Link>
    </section>
  )
}

/** "Como participar": o estado do mês, os três passos reais e as duas portas. */
function ComoParticipar({ dados }: { dados: TemaDados }) {
  return (
    <section aria-labelledby="como-participar" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id="como-participar" className="sz-h2">
          Como participar
        </h2>
        {dados.participou ? (
          <span className="sz-tag sz-tag-ok">
            <Check aria-hidden />
            Participou neste mês
          </span>
        ) : (
          <span className="sz-tag sz-tag-marinho">Ainda não participou neste mês</span>
        )}
      </div>
      <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
        {PASSOS_DO_TEMA.map((passo, index) => (
          <li key={passo.titulo} className="sz-card flex flex-col gap-2.5 p-5 max-md:p-4">
            <span
              aria-hidden
              className="grid size-10 place-items-center rounded-[10px] bg-(--parte) font-black text-[1.1rem] text-white"
            >
              {index + 1}
            </span>
            <h3 className="sz-h3">{passo.titulo}</h3>
            <p className="m-0 text-[0.85rem] text-muted-foreground">{passo.texto}</p>
          </li>
        ))}
      </ol>
      {dados.fechado ? (
        <div className="sz-card flex flex-col items-start gap-3 p-5">
          <p className="m-0 flex items-start gap-2.5">
            <Lock aria-hidden className="mt-1 size-5 shrink-0 text-muted-foreground" />
            <span>
              <b>O Tema do mês faz parte da assinatura do Sistema Zero Família.</b> A compra de um
              curso avulso não inclui a Comunidade.
            </span>
          </p>
          <Link
            href={packageLockHref({ kind: 'community' })}
            prefetch={false}
            className="sz-btn min-h-11"
          >
            Ver o pacote da família
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <Link href={FAMILIA_ROUTES.estudio} prefetch={false} className="sz-btn min-h-11">
            Abrir o Estúdio
          </Link>
          <Link
            href={dados.trilha?.href ?? FAMILIA_ROUTES.aprender}
            prefetch={false}
            className="sz-btn-outline min-h-11"
          >
            Aprender a criar jogos
          </Link>
        </div>
      )}
    </section>
  )
}

function Moldura({
  kicker,
  title,
  lead,
  children,
}: {
  kicker: string
  title: string
  lead: string
  children: ReactNode
}) {
  return (
    <>
      <CabecalhoComunidade atual="tema" kicker={kicker} title={title} lead={lead} />
      <PageBody className="sz-parte-comunidade gap-6 pt-7">{children}</PageBody>
    </>
  )
}

/**
 * O Tema do mês (Mesa da família, lote 5, prancha TemaDoMes), em `/comunidade/tema-do-mes`: o tema
 * no cabeçalho da Comunidade, "Como participar" com o estado do mês, a prateleira do tema e, ao
 * lado, o ranking e a liga como escolha (desligados de saída). Sem o tema, a página diz que não deu
 * para ler; sem a assinatura, mostra o tema e o pacote no lugar das portas.
 */
export function TemaDoMesView({
  tema,
  viewerId,
  readOnly = false,
  equipe = false,
}: {
  tema: TemaDoMesRead
  viewerId: string
  readOnly?: boolean
  equipe?: boolean
}) {
  if (tema.kind === 'falhou')
    return (
      <Moldura kicker="Tema do mês" title="Tema do mês" lead={CONVITE}>
        <div className="sz-card p-5">
          <NaoDeuParaLer>O tema deste mês continua valendo no Estúdio.</NaoDeuParaLer>
        </div>
      </Moldura>
    )
  const { dados } = tema
  return (
    <Moldura
      kicker={sobretituloDoTema(dados.chave)}
      title={dados.titulo}
      lead={`${dados.descricao} ${CONVITE}`}
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <ComoParticipar dados={dados} />
          <Prateleira prateleira={dados.prateleira} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {equipe ? (
            <p id="ranking" className="sz-card m-0 p-5">
              {AVISO_RANKING_EQUIPE}
            </p>
          ) : (
            <RankingOpcional viewerId={viewerId} readOnly={readOnly} />
          )}
        </div>
      </div>
    </Moldura>
  )
}
