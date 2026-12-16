import { Laptop, Play, Plus, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageBand, PageBody } from '@/components/community/page'
import { TentarDeNovo } from '@/components/familia/home/inicio-ilhas'
import { type CriarDados, ferramentasQueFalharam, juntarRecentes, novaCriacao } from '@/lib/criar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { Ferramentas } from './ferramentas'
import { MeusExperimentos } from './meus-experimentos'
import { MuralDaFamilia } from './mural-da-familia'
import { Recentes } from './recentes'

/**
 * Criar (Mesa da família, lote 5, prancha Criar): a bancada. O cabeçalho com a trilha Criação de
 * Jogos e "Nova criação" (a primeira ferramenta que abre), as quatro ferramentas, o aviso do
 * computador, "Recentes", "Meus experimentos", o convite da trilha e o Mural da família. Sem nada
 * de servidor: a página e a prova montam o mesmo componente com o que `readCriar` leu.
 */
export function CriarView({
  dados,
  agora,
  children,
}: {
  dados: CriarDados
  /** O relógio da leitura (ISO): "hoje", "ontem" e "Mudou em" iguais no servidor e no navegador. */
  agora: string
  /** O que vem no pé (a prévia da equipe). */
  children?: ReactNode
}) {
  const now = new Date(agora)
  const nova = novaCriacao(dados.acesso)
  const falharam = ferramentasQueFalharam(dados.resumos).map((ferramenta) => ferramenta.key)
  return (
    <>
      <PageBand
        tone="criar"
        icon={Sparkles}
        kicker="Suas ferramentas de criação"
        title="Criar"
        lead="Parta de um objetivo real. Crie uma versão possível e use exemplos ou fundamentos conforme precisar."
        actions={
          dados.trilha || nova ? (
            <>
              {dados.trilha ? (
                <Link href={dados.trilha.href} prefetch={false} className="sz-btn-outline min-h-11">
                  Trilha Criação de Jogos
                </Link>
              ) : null}
              {nova ? (
                <Link href={nova.href} prefetch={false} className="sz-btn min-h-11">
                  <Plus aria-hidden />
                  Nova criação
                </Link>
              ) : null}
            </>
          ) : undefined
        }
      />
      <PageBody className="gap-7 pt-7">
        {dados.acessoFalhou ? (
          <div
            role="status"
            className="sz-soft flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
          >
            <span className="font-bold">Não foi possível atualizar o acesso às ferramentas.</span>
            <TentarDeNovo className="sz-btn-outline min-h-11 gap-2 px-4 text-[0.85rem]" />
          </div>
        ) : null}
        <section aria-labelledby="ferramentas" className="flex flex-col gap-3.5">
          <h2 id="ferramentas" className="sz-h2">
            Ferramentas
          </h2>
          <Ferramentas acesso={dados.acesso} resumos={dados.resumos} now={now} />
          <p className="m-0 flex items-start gap-3 rounded-[14px] bg-(--parte-conta-suave) px-4 py-3.5 text-[0.9rem]">
            <Laptop aria-hidden className="mt-0.5 size-5 shrink-0 text-(--parte-conta)" />
            <span>
              <b>Para criar, use o computador.</b> No celular dá para ver e jogar.
            </span>
          </p>
          {dados.muralDoCurso ? (
            <p className="sz-soft m-0 flex items-start gap-3 px-4 py-3.5 text-[0.9rem]">
              <Play aria-hidden className="mt-0.5 size-5 shrink-0" />
              <span>
                O Mural incluído no seu curso fica na Comunidade.{' '}
                <Link
                  href={FAMILIA_ROUTES.mural}
                  prefetch={false}
                  className="sz-link -my-3 inline-block py-3"
                >
                  Abrir o Mural do meu curso
                </Link>
              </span>
            </p>
          ) : null}
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(18.75rem,1fr)]">
          <Recentes itens={juntarRecentes(dados.resumos)} falharam={falharam} agora={agora} />
          <div className="flex min-w-0 flex-col gap-5">
            {dados.experimentos ? (
              <MeusExperimentos experimentos={dados.experimentos} now={now} />
            ) : null}
            <section
              aria-labelledby="convite-da-trilha"
              className="sz-cartao-parte sz-parte-aprender flex flex-col gap-2 p-5 max-md:p-4"
            >
              <h3 id="convite-da-trilha" className="sz-h3 text-(--parte)">
                Quer aprender a criar jogos?
              </h3>
              <p className="m-0 text-[0.9rem]">
                A trilha Criação de Jogos está em Aprender. Sugerida, não obrigatória.
              </p>
              <Link
                href={dados.trilha?.href ?? FAMILIA_ROUTES.aprender}
                prefetch={false}
                className="sz-link -my-3 inline-block self-start py-3 text-[0.9rem]"
              >
                {dados.trilha ? 'Ver a trilha' : 'Ver em Aprender'}
              </Link>
            </section>
          </div>
        </div>

        {dados.mural ? <MuralDaFamilia jogos={dados.mural} /> : null}
        {children}
      </PageBody>
    </>
  )
}
