import { ShieldCheck } from 'lucide-react'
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

import { FalarComAEquipe } from './falar-com-a-equipe'

const TAG_DO_SUPORTE: Record<SuporteDaCrianca['estado'], string> = {
  ligado: 'sz-tag-ok',
  desligado: '',
  'sem-permissao': '',
  falhou: 'sz-tag-erro',
}

/** A Ajuda mantém o conteúdo dos guias no servidor e o atendimento na mesma página. */
export function AjudaView({
  leitura,
  aberto = null,
}: {
  leitura: AjudaLeitura
  aberto?: AbertoNaAjuda
}) {
  const agora = new Date(leitura.lidoEm)
  const colecoes = leitura.colecoes.state === 'ok' ? leitura.colecoes.value : []
  const destaque = colecoesEmDestaque(colecoes)
  return (
    <PageBody className="gap-8 pt-7">
      <FalarComAEquipe
        chamados={leitura.chamados}
        inicial={aberto}
        busca={{
          tutoriais: leitura.tutoriais,
          colecoes,
          comCriancas: leitura.criancas.state === 'ok' && leitura.criancas.value.length > 0,
        }}
        seguranca={
          <aside aria-label="Privacidade e suporte" className="flex flex-col gap-4">
            <section className="flex flex-col gap-2 rounded-[20px] bg-(--parte-conta-suave) p-5">
              <h2 className="sz-h3 flex gap-2 items-center text-(--parte-conta)">
                <ShieldCheck aria-hidden className="size-5 flex-none" />O que incluir na mensagem?
              </h2>
              <p>
                Conte onde estava, o que tentou fazer e qual aviso apareceu. Se for sobre um curso,
                inclua o nome dele.
              </p>
              <p className="font-bold">
                Guarde para você senhas, códigos de acesso e dados do cartão.
              </p>
            </section>
            <TelaDasCriancas leitura={leitura} agora={agora} />
          </aside>
        }
      >
        {leitura.colecoes.state !== 'ok' ? (
          <section aria-labelledby="ajuda-destaque" className="flex flex-col gap-3.5">
            <h2 id="ajuda-destaque" className="sz-h2 scroll-mt-24">
              Guias por assunto
            </h2>
            <NaoDeuParaLer />
          </section>
        ) : destaque.length ? (
          <section aria-labelledby="ajuda-destaque" className="flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="ajuda-destaque" className="sz-h2 scroll-mt-24">
                Guias por assunto
              </h2>
              <Link
                href="/como-fazer"
                prefetch={false}
                className="-my-3 inline-block py-3 font-bold text-(--link) underline-offset-4 hover:underline"
              >
                Ver todos
              </Link>
            </div>
            <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:grid-cols-4">
              {destaque.map((colecao) => (
                <li key={colecao.id} className="flex">
                  <Link
                    href={`/como-fazer/colecao/${encodeURIComponent(colecao.slug)}`}
                    prefetch={false}
                    className="sz-card-sm flex min-w-0 w-full flex-col gap-1 p-3 md:p-4 text-foreground no-underline hover:border-(--pen-tinta-suave)"
                  >
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: corDaColecao(colecao) }}
                    />
                    <b className="[overflow-wrap:anywhere]">{colecao.title}</b>
                    <span className="text-[0.85rem] text-muted-foreground">
                      {contagemDaColecao(colecao)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </FalarComAEquipe>
    </PageBody>
  )
}

function TelaDasCriancas({ leitura, agora }: { leitura: AjudaLeitura; agora: Date }) {
  if (leitura.criancas.state === 'ok' && leitura.criancas.value.length === 0) return null
  return (
    <section aria-labelledby="ajuda-tela" className="sz-card flex flex-col gap-3 p-5">
      <h3 id="ajuda-tela" className="sz-h3">
        Quando a equipe pode ver a tela do Kids?
      </h3>
      <p className="m-0 text-[0.9rem] text-muted-foreground">
        O responsável com permissão decide para cada criança. Com a autorização ligada, a equipe
        pode consultar a tela por até 30 minutos por visita, sem fazer alterações. Cada visita fica
        registrada.
      </p>
      {leitura.criancas.state !== 'ok' ? (
        <NaoDeuParaLer>Não foi possível consultar as autorizações da família.</NaoDeuParaLer>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {leitura.criancas.value.map(({ crianca, estado, ultimaVisita }) => (
            <li key={crianca.id} className="flex flex-col gap-1 border-border border-t py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <ChildAvatar name={crianca.name} band={crianca.band} size="sm" />
                  <b className="[overflow-wrap:anywhere]">{crianca.name}</b>
                </span>
                <span className={cn('sz-tag', TAG_DO_SUPORTE[estado])}>
                  {ROTULO_DO_SUPORTE[estado]}
                </span>
              </div>
              {estado === 'ligado' ? (
                <p className="m-0 text-[0.85rem] text-muted-foreground">
                  Você pode desligar essa autorização no perfil.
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
                  Ver autorizações<span className="sr-only"> de {crianca.name}</span>
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
