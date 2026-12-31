import {
  ChevronRight,
  Info,
  Laptop,
  LibraryBig,
  Lightbulb,
  NotebookPen,
  Sparkles,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, Suspense, use } from 'react'
import { PageBody } from '@/components/community/page'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { COM_CRIACOES, type CriarDados, ferramentasQueFalharam, soComAssinatura } from '@/lib/criar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { Ferramentas } from './ferramentas'
import { Ideias } from './ideias'
import { Janela } from './janela'
import { MeusExperimentos } from './meus-experimentos'
import { MuralDaFamilia } from './mural-da-familia'
import { Recentes } from './recentes'

const classe =
  'sz-card flex min-h-20 min-w-0 items-center gap-3 p-4 text-left hover:border-(--link)'
function Atalho({ titulo, texto, icone }: { titulo: string; texto: string; icone: ReactNode }) {
  return (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--parte-suave) text-(--parte)">
        {icone}
      </span>
      <span className="flex-1">
        <span className="block font-black">{titulo}</span>
        <span className="block text-[0.86rem] text-muted-foreground">{texto}</span>
      </span>
      <ChevronRight aria-hidden className="shrink-0 text-muted-foreground" size={18} />
    </>
  )
}
type Acervo = CriarDados['acervo']
function ComAcervo({
  leitura,
  inicial,
  children,
}: {
  leitura?: Promise<Acervo>
  inicial: Acervo
  children: (itens: Acervo) => ReactNode
}) {
  return children(leitura ? use(leitura) : inicial)
}

function Cabecalho({ avulso, disponivel }: { avulso: boolean; disponivel: boolean }) {
  return (
    <header className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
      <div className="sz-kicker flex items-center gap-2 text-(--parte-criar)">
        <Sparkles size={18} aria-hidden /> Criar
      </div>
      {disponivel ? (
        <a
          className="sz-btn-outline inline-flex min-h-11 items-center gap-2 text-[0.87rem] sm:row-span-2 sm:self-end"
          href="#ideias"
        >
          <Lightbulb size={18} aria-hidden />
          Quero uma ideia
        </a>
      ) : null}
      <h1 className="text-[1.55rem] font-black leading-tight tracking-tight max-sm:col-span-2 sm:text-[2rem]">
        {avulso && disponivel ? 'Que tal experimentar uma ideia?' : 'O que você quer criar hoje?'}
      </h1>
    </header>
  )
}
export function CriarView({
  dados,
  agora,
  leituraDoAcervo,
  children,
}: {
  dados: CriarDados
  leituraDoAcervo?: Promise<Acervo>
  agora: string
  children?: ReactNode
}) {
  const now = new Date(agora)
  const avulso = soComAssinatura(dados.acesso)
  const falhaGeral =
    dados.acessoFalhou && ferramentasQueFalharam(dados.resumos).length === COM_CRIACOES.length
  const comCriancas = dados.experimentos?.state === 'ok'
  const mural =
    dados.mural &&
    (!falhaGeral || dados.mural.state === 'ok') &&
    (dados.mural.state !== 'ok' || dados.mural.value.length > 0 || comCriancas)
  const ideias = (
    <Suspense
      fallback={
        <p role="status" className="sz-card p-5">
          Buscando ideias…
        </p>
      }
    >
      <ComAcervo leitura={leituraDoAcervo} inicial={dados.acervo}>
        {(itens) => (
          <Ideias
            key={dados.ideia ?? 'inicial'}
            acesso={dados.acesso}
            cursos={dados.cursos}
            inicial={dados.ideia}
            acervo={itens}
            comCriancas={comCriancas}
            avulso={avulso}
          />
        )}
      </ComAcervo>
    </Suspense>
  )
  const local = dados.resumos.sonora.state === 'ok' && dados.resumos.sonora.value.soNoAparelho
  return (
    <PageBody className="@container/criar gap-5 pt-4 sm:gap-6 sm:pt-6 [overflow-wrap:anywhere]">
      <Suspense fallback={<Cabecalho avulso={avulso} disponivel={false} />}>
        <ComAcervo leitura={leituraDoAcervo} inicial={dados.acervo}>
          {(itens) => <Cabecalho avulso={avulso} disponivel={Boolean(itens?.length)} />}
        </ComAcervo>
      </Suspense>
      {dados.somenteLeitura ? (
        <p>Você está em modo de consulta. A edição fica disponível na conta da pessoa.</p>
      ) : falhaGeral ? (
        <FalhaParcial texto="Não foi possível carregar seus projetos e confirmar o acesso às ferramentas.">
          Você ainda pode explorar os exemplos.
        </FalhaParcial>
      ) : dados.acessoFalhou ? (
        <FalhaParcial parte="o acesso às ferramentas" />
      ) : null}
      {dados.ideia ? ideias : null}
      <section
        id="ferramentas"
        aria-label="Ferramentas"
        className="flex scroll-mt-24 flex-col gap-3"
      >
        {avulso ? <p>Você já pode usar estas ferramentas com sua conta.</p> : null}
        <Ferramentas dados={dados} now={now} grupo={avulso ? 'livres' : 'todas'} />
        <p className="flex items-center gap-2 text-[0.85rem] text-muted-foreground">
          {avulso ? (
            <>
              <Info size={18} aria-hidden className="shrink-0" />
              {local
                ? 'Neste acesso, as músicas novas e os arquivos ficam só neste aparelho.'
                : 'Os arquivos do Meu Computador ficam neste aparelho.'}
            </>
          ) : (
            <>
              <Laptop size={18} aria-hidden className="shrink-0" />
              Use o computador para desenhar, modelar e criar jogos.
            </>
          )}
        </p>
      </section>
      {!falhaGeral && !dados.somenteLeitura ? (
        <Recentes
          key={dados.viewerId}
          dados={{ acesso: dados.acesso, resumos: dados.resumos, viewerId: dados.viewerId }}
          agora={agora}
        />
      ) : null}
      {!dados.ideia ? ideias : null}
      {avulso ? (
        <section className="sz-cartao-parte sz-parte-criar flex flex-wrap items-center gap-4 p-5">
          <div className="min-w-0 flex-1 basis-80">
            <h2 className="sz-h3">Quer transformar a ideia em um desenho ou jogo?</h2>
            <p className="mt-2 text-[0.94rem]">
              A assinatura inclui Pensa, Pinta, Molda e Estúdio. Você pode criar por conta própria,
              mesmo sem cadastrar uma criança.
            </p>
          </div>
          <Janela
            imediata
            titulo="Ferramentas da assinatura"
            ampla
            classe="sz-btn-outline min-h-11"
            botao="Conhecer as ferramentas"
          >
            <p className="mb-4">Escolha uma ferramenta para ver como ela funciona.</p>
            <Ferramentas dados={dados} now={now} grupo="assinatura" />
            <Link prefetch={false} href={FAMILIA_ROUTES.pacote} className="sz-btn mt-4 min-h-11">
              Conhecer a assinatura
            </Link>
          </Janela>
        </section>
      ) : null}
      <section aria-labelledby="pratica" className="flex flex-col gap-3">
        <h2 id="pratica" className="sz-h2">
          Da aula para a prática
        </h2>
        <div className="grid gap-3 @[36rem]/criar:grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))]">
          <Link
            href={`${FAMILIA_ROUTES.percurso}#percurso-onde-parei`}
            prefetch={false}
            className={`${classe} sz-parte-aprender`}
          >
            <Atalho
              titulo="Minhas anotações"
              texto="Retome uma ideia que você guardou nas aulas."
              icone={<NotebookPen aria-hidden />}
            />
          </Link>
          {dados.experimentos && (!falhaGeral || comCriancas) ? (
            <Janela
              imediata
              titulo="Atividades das bibliotecas"
              classe={`${classe} sz-parte-familia`}
              botao={
                <Atalho
                  titulo="Meus experimentos"
                  texto={
                    dados.experimentos.state !== 'ok'
                      ? 'Não deu para ler agora.'
                      : dados.experimentos.value.length
                        ? 'Volte às atividades que você testou como adulto.'
                        : 'Teste uma atividade antes de sugerir à criança.'
                  }
                  icone={<LibraryBig aria-hidden />}
                />
              }
            >
              <MeusExperimentos experimentos={dados.experimentos} now={now} />
            </Janela>
          ) : null}
          {mural && dados.mural ? (
            <Janela
              imediata
              ampla
              titulo="Jogos publicados"
              classe={`${classe} sz-parte-comunidade`}
              botao={
                <Atalho
                  titulo="Mural da família"
                  texto={
                    dados.mural.state === 'classificacao'
                      ? 'Precisamos confirmar a autoria.'
                      : dados.mural.state === 'ok'
                        ? 'Jogue o que sua família compartilhou.'
                        : 'Não deu para ler agora.'
                  }
                  icone={<Users aria-hidden />}
                />
              }
            >
              <MuralDaFamilia jogos={dados.mural} comCriancas={comCriancas} />
            </Janela>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-x-5">
          {dados.muralDoCurso ? (
            <Link
              href={FAMILIA_ROUTES.mural}
              prefetch={false}
              className="sz-link inline-flex min-h-11 items-center"
            >
              Abrir o Mural do meu curso
            </Link>
          ) : null}
          {dados.trilha ? (
            <Link
              href={dados.trilha.href}
              prefetch={false}
              className="sz-link inline-flex min-h-11 items-center"
            >
              Trilha Criação de Jogos
            </Link>
          ) : null}
        </div>
      </section>
      {children}
    </PageBody>
  )
}
