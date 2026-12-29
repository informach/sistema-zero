import { MessageCircleQuestion, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { PageBody } from '@/components/community/page'
import { ChildAvatar } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  type AbertoNaAjuda,
  type AjudaLeitura,
  colecoesEmDestaque,
  contagemDaColecao,
  corDaColecao,
  fraseDaVisita,
  ROTULO_DO_SUPORTE,
  type SuporteDaCrianca,
} from '@/lib/ajuda'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { AjudaBusca } from './ajuda-busca'
import { FalarComAEquipe } from './falar-com-a-equipe'

const TAG_DO_SUPORTE: Record<SuporteDaCrianca['estado'], string> = {
  ligado: 'sz-tag-ok',
  desligado: '',
  'sem-permissao': '',
  falhou: 'sz-tag-erro',
}

/**
 * Ajuda (Mesa da família, lote 6, prancha `Ajuda.dc.html`): o topo marinho com a busca, os passo a
 * passo em destaque por coleção, a dúvida de aula, "Falar com a equipe" com os chamados e, ao lado,
 * o que a equipe pode e não pode fazer. Sem nada de servidor: a página e a prova montam o mesmo.
 */
export function AjudaView({
  leitura,
  aberto = null,
}: {
  leitura: AjudaLeitura
  aberto?: AbertoNaAjuda
}) {
  const agora = new Date(leitura.lidoEm)
  const tutoriais = leitura.tutoriais.state === 'ok' ? leitura.tutoriais.value : []
  const colecoes = leitura.colecoes.state === 'ok' ? leitura.colecoes.value : []
  const destaque = colecoesEmDestaque(colecoes)
  return (
    <PageBody className="gap-8 pt-7">
      <section
        aria-labelledby="ajuda-titulo"
        className="sz-palco flex flex-col gap-4.5 rounded-[22px] px-6 py-7 md:px-8.5 md:py-8"
      >
        <div className="flex flex-col gap-1.5">
          <span className="sz-kicker">Ajuda</span>
          <h1 id="ajuda-titulo" className="sz-h1">
            Em que a gente pode ajudar
          </h1>
          <p className="m-0 text-(--texto-claro-2)">
            Procure pelo que você quer fazer. Os resultados aparecem enquanto você escreve.
          </p>
        </div>
        <AjudaBusca tutoriais={tutoriais} colecoes={colecoes} />
        {leitura.tutoriais.state !== 'ok' ? (
          <NaoDeuParaLer>O Como fazer não veio agora; a busca volta quando ele vier.</NaoDeuParaLer>
        ) : null}
      </section>

      {leitura.colecoes.state !== 'ok' ? (
        <section aria-labelledby="ajuda-destaque" className="flex flex-col gap-3.5">
          <h2 id="ajuda-destaque" className="sz-h2">
            Passo a passo em destaque
          </h2>
          <NaoDeuParaLer />
        </section>
      ) : destaque.length ? (
        <section aria-labelledby="ajuda-destaque" className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="ajuda-destaque" className="sz-h2">
              Passo a passo em destaque
            </h2>
            <Link
              href="/como-fazer"
              prefetch={false}
              className="-my-3 inline-block py-3 font-bold text-(--link) underline-offset-4 hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-3.5 p-0 lg:grid-cols-4">
            {destaque.map((colecao) => (
              <li key={colecao.id} className="flex">
                <Link
                  href={`/como-fazer/colecao/${encodeURIComponent(colecao.slug)}`}
                  prefetch={false}
                  className="sz-card-sm flex w-full flex-col gap-2 p-4 text-foreground no-underline hover:border-(--pen-tinta-suave)"
                >
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ background: corDaColecao(colecao) }}
                  />
                  <b className="break-words">{colecao.title}</b>
                  <span className="text-[0.85rem] text-muted-foreground">
                    {contagemDaColecao(colecao)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {leitura.criancas.state === 'ok' && !leitura.criancas.value.length ? (
        <details className="sz-card px-5 py-3">
          <summary className="cursor-pointer py-2 font-bold">
            Onde encontro os cursos que comprei?
          </summary>
          <p className="mt-2">
            Entre com o e-mail da compra e abra{' '}
            <Link className="sz-link" href={FAMILIA_ROUTES.aprender}>
              Aprender
            </Link>
            . Para encontrar um curso, digite parte do nome em <strong>Buscar curso</strong>. Você
            pode estudar sem cadastrar uma criança.
          </p>
          <p className="mt-2">
            Se o curso não aparecer, confira o pagamento em{' '}
            <Link className="sz-link" href={FAMILIA_ROUTES.compras}>
              Compras e assinatura
            </Link>
            . Se o pagamento estiver confirmado e o acesso ainda estiver no prazo, fale com a equipe
            abaixo.
          </p>
        </details>
      ) : (
        <details className="sz-card px-5 py-3">
          <summary className="cursor-pointer py-2 font-bold">
            Como recuperar uma criação da criança?
          </summary>
          <p className="mt-2">
            Em Minha família, abra o perfil da criança e escolha <strong>Criações</strong>. Procure
            entre os itens retirados o jogo do Estúdio, o desenho do Pinta, o modelo do Molda ou a
            ideia do Pensa. Clique em <strong>Trazer de volta</strong>.
          </p>
          <p className="mt-2">
            Quem pode tomar decisões pelo perfil tem 30 dias a partir de “Tirar daqui” para
            recuperar um item salvo na conta. Trabalhos salvos só no aparelho não aparecem aqui.
          </p>
        </details>
      )}

      <div className="sz-flat sz-parte-aprender flex items-start gap-3.5 bg-(--parte-aprender-suave) px-5 py-4.5">
        <span className="sz-ico sz-ico-forte">
          <MessageCircleQuestion aria-hidden />
        </span>
        <p className="m-0 flex-1">
          <strong>Dúvida sobre uma aula?</strong> Use <strong>Preciso de ajuda</strong>, no pé da
          própria aula. A equipe responde nos{' '}
          <Link
            href={FAMILIA_ROUTES.recados}
            prefetch={false}
            className="font-bold text-(--link) underline underline-offset-4"
          >
            Recados
          </Link>
          , com a aula e a parte já identificadas.
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <FalarComAEquipe chamados={leitura.chamados} inicial={aberto} />
        <aside aria-label="O que a equipe pode fazer" className="flex flex-col gap-4">
          <section
            aria-labelledby="ajuda-nada-muda"
            className="sz-parte-conta flex flex-col gap-2.5 rounded-[20px] bg-(--parte-conta-suave) p-5"
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck aria-hidden className="size-5 flex-none text-(--parte-conta)" />
              <h3 id="ajuda-nada-muda" className="sz-h3 text-(--parte-conta)">
                Nada muda na sua conta sem você
              </h3>
            </span>
            <p className="m-0 text-[0.9rem]">
              A equipe olha e explica. Mudar um limite, um aparelho ou a assinatura continua sendo
              decisão sua.
            </p>
          </section>
          <TelaDasCriancas leitura={leitura} agora={agora} />
        </aside>
      </div>
    </PageBody>
  )
}

function TelaDasCriancas({ leitura, agora }: { leitura: AjudaLeitura; agora: Date }) {
  if (leitura.criancas.state === 'ok' && leitura.criancas.value.length === 0) return null
  return (
    <section aria-labelledby="ajuda-tela" className="sz-card flex flex-col gap-3 p-5">
      <h3 id="ajuda-tela" className="sz-h3">
        A equipe pode ver a tela das crianças?
      </h3>
      <p className="m-0 text-[0.9rem] text-muted-foreground">
        Só se você ligar, criança por criança. A equipe só olha, por até 30 minutos a cada vez, e
        cada entrada fica registrada.
      </p>
      {leitura.criancas.state !== 'ok' ? (
        <NaoDeuParaLer>As crianças da família não vieram agora.</NaoDeuParaLer>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {leitura.criancas.value.map(({ crianca, estado, ultimaVisita }) => (
            <li key={crianca.id} className="flex flex-col gap-1 border-border border-t py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <ChildAvatar name={crianca.name} band={crianca.band} size="sm" />
                  <b className="break-words">{crianca.name}</b>
                </span>
                <span className={cn('sz-tag', TAG_DO_SUPORTE[estado])}>
                  {ROTULO_DO_SUPORTE[estado]}
                </span>
              </div>
              {estado === 'ligado' ? (
                <p className="m-0 text-[0.85rem] text-muted-foreground">
                  Só olha, no máximo 30 minutos, com registro.
                </p>
              ) : null}
              {estado === 'sem-permissao' ? (
                <p className="m-0 text-[0.85rem] text-muted-foreground">
                  Só quem cuida das autorizações de {crianca.name} muda isso.
                </p>
              ) : null}
              {ultimaVisita ? (
                <p className="m-0 text-[0.85rem] text-muted-foreground">
                  {fraseDaVisita(ultimaVisita, agora)}
                </p>
              ) : null}
              {estado !== 'sem-permissao' ? (
                <Link
                  href={childHref(crianca.id, 'autorizacoes')}
                  prefetch={false}
                  className="-my-2 inline-block self-start py-2.5 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
                >
                  Mudar em Autorizações<span className="sr-only"> de {crianca.name}</span>
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
