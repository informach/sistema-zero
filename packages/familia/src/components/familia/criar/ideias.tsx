'use client'

import { ArrowRight, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { conviteHref } from '@/lib/convite-comunidade'
import { type CriarDados, FERRAMENTA, type IdeiaDeCriar } from '@/lib/criar'
import { titulosCurtos } from '@/lib/entrada-curso'
import { desenhos } from './desenhos'
import { Janela } from './janela'
import { propostas } from './propostas'

const grupos: { nome: string; primeira: IdeiaDeCriar; outras: IdeiaDeCriar[] }[] = [
  { nome: 'Para mim', primeira: 'projeto', outras: ['musica', 'casa'] },
  { nome: 'Para a rotina', primeira: 'vivi', outras: ['rotina'] },
  { nome: 'Para fazer juntos', primeira: 'juntos', outras: ['helena'] },
]
export function Ideias({
  acesso,
  cursos,
  inicial,
  comCriancas,
  avulso,
}: {
  acesso: CriarDados['acesso']
  cursos: CriarDados['cursos']
  inicial: CriarDados['ideia']
  comCriancas: boolean
  avulso: boolean
}) {
  // Um link da aula ou da Comunidade sempre prevalece sobre a sugestão da conta.
  const padrao: IdeiaDeCriar =
    inicial ??
    (avulso
      ? cursos?.vivi
        ? 'vivi'
        : cursos?.helena
          ? 'helena'
          : 'musica'
      : comCriancas
        ? 'juntos'
        : 'projeto')
  const [escolha, escolher] = useState<IdeiaDeCriar>(padrao)
  const ideia = propostas[escolha]
  const grupo = grupos.find((g) => g.primeira === escolha || g.outras.includes(escolha))!
  const lista = [grupo.primeira, ...grupo.outras]
  const pos = lista.indexOf(escolha)
  const f = FERRAMENTA[ideia.ferramenta]
  const aberta = acesso[f.key].kind === 'aberta'
  const curso =
    (escolha === 'helena' || escolha === 'vivi') && cursos?.[escolha]
      ? { href: cursos[escolha], nome: titulosCurtos[escolha] }
      : null
  const material =
    escolha === 'casa'
      ? 'caixas de papelão'
      : escolha === 'musica'
        ? 'sons com as mãos'
        : 'papel e lápis'
  const alternativa = aberta ? f.nome + (escolha === 'musica' ? '' : ` ou ${material}`) : material
  const passos = !aberta && ideia.papel ? ideia.papel : ideia.passos
  return (
    <section
      id="ideias"
      tabIndex={-1}
      aria-labelledby="titulo-ideias"
      className="flex scroll-mt-24 flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titulo-ideias" className="sz-h2">
          Ideias para experimentar
        </h2>
        <div
          role="group"
          aria-label="Escolha uma intenção"
          className="inline-flex max-w-full items-stretch rounded-3xl border border-border bg-card p-1 max-sm:w-full"
        >
          {grupos.map((g) => (
            <button
              key={g.nome}
              type="button"
              className="min-h-11 min-w-0 flex-auto rounded-3xl px-1.5 font-extrabold text-[0.87rem] leading-tight hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background sm:px-4"
              aria-pressed={g === grupo}
              onClick={() => {
                if (g !== grupo) escolher(g.outras.includes(padrao) ? padrao : g.primeira)
              }}
            >
              {g.nome}
            </button>
          ))}
        </div>
      </div>
      <article
        className="sz-card grid items-center gap-3 overflow-hidden p-5 sm:p-7 @[42rem]/criar:grid-cols-[1.65fr_1fr]"
        style={{
          backgroundColor: ideia.imagem
            ? escolha === 'helena'
              ? '#fbe5ee'
              : '#fff5e9'
            : f.tagFundo,
        }}
      >
        <div className="min-w-0">
          <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-2">
            <span className="sz-kicker" style={{ color: f.tagTinta }}>
              {curso ? `Do curso · ${curso.nome}` : alternativa}
            </span>
            <h3 className="text-[1.5rem] font-black leading-tight">{ideia.titulo}</h3>
            <p className="max-w-[56ch] text-muted-foreground">{ideia.texto}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Janela
              key={escolha}
              titulo={ideia.titulo}
              classe="sz-btn min-h-11 max-sm:w-full"
              botao={
                <>
                  Ver passo a passo
                  <ArrowRight aria-hidden size={18} />
                </>
              }
            >
              <ol className="list-decimal space-y-3 pl-5 marker:font-black marker:text-(--link)">
                {passos.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
              <p className="my-4 rounded-xl bg-muted p-4">
                <strong className="block">Para pensar</strong>
                {ideia.convite}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {aberta ? (
                  <Link prefetch={false} href={f.href} className="sz-btn min-h-11">
                    Começar no {f.nome}
                    <ArrowRight aria-hidden />
                  </Link>
                ) : null}
                {curso ? (
                  <Link prefetch={false} href={curso.href} className="sz-btn-outline min-h-11">
                    Voltar ao curso
                  </Link>
                ) : null}
                <Link
                  href={conviteHref(`criar-${escolha}`)}
                  prefetch={false}
                  className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
                >
                  Explorar o assunto na Comunidade
                </Link>
              </div>
            </Janela>
            <button
              type="button"
              onClick={() => escolher(lista[(pos + 1) % lista.length] ?? grupo.primeira)}
              className="sz-link inline-flex min-h-11 items-center justify-center gap-2 text-[0.9rem] max-sm:w-full"
            >
              <RotateCcw aria-hidden size={17} />
              Outra ideia
            </button>
          </div>
        </div>
        <img
          alt=""
          src={ideia.imagem ?? desenhos[f.key]}
          className="order-first mx-auto h-36 w-full max-w-sm object-contain @[42rem]/criar:order-last @[42rem]/criar:h-auto @[42rem]/criar:max-h-60"
        />
      </article>
    </section>
  )
}
