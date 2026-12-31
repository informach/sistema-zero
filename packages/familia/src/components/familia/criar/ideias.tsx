'use client'

import { type ActiveIdea, ideaArt, ideaGroups } from '@sistemazero/core/creation-ideas'
import { ArrowRight, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { conviteHref } from '@/lib/convite-comunidade'
import { type CriarDados, FERRAMENTA } from '@/lib/criar'
import { titulosCurtos } from '@/lib/entrada-curso'
import { idDoAcervo } from '@/lib/ideia-link'
import { desenhos } from './desenhos'
import { Janela } from './janela'
export function Ideias({
  acesso,
  acervo,
  cursos,
  inicial,
  comCriancas,
  avulso,
}: {
  acervo: CriarDados['acervo']
  acesso: CriarDados['acesso']
  cursos: CriarDados['cursos']
  inicial: CriarDados['ideia']
  comCriancas: boolean
  avulso: boolean
}) {
  const formId = useId()
  const [selected, escolher] = useState<string | null>(null)
  if (!acervo)
    return (
      <p role="status" className="sz-card p-5">
        Não conseguimos buscar as ideias agora. Tente atualizar a página daqui a pouco.
      </p>
    )
  if (!acervo.length)
    return inicial ? <p role="status">Essa ideia não está disponível agora.</p> : null
  const grupos = Object.entries(ideaGroups).filter(([k]) => acervo.some((x) => x.grupo === k))
  const linked = acervo.find((x) => x.id === inicial)
  const fromCourse = avulso ? acervo.find((x) => x.curso && cursos?.[x.curso]) : undefined
  const preferida = (g: string) => acervo.find((x) => x.grupo === g)
  const padrao =
    linked ??
    fromCourse ??
    (avulso ? acervo.find((x) => acesso[x.ferramenta].kind === 'aberta') : undefined) ??
    preferida(comCriancas ? 'juntos' : 'pessoal') ??
    acervo[0]!
  const ideia: ActiveIdea = acervo.find((x) => x.id === selected) ?? padrao
  const escolha = ideia.id
  const lista = acervo.filter((x) => x.grupo === ideia.grupo)
  const pos = lista.indexOf(ideia)
  const f = FERRAMENTA[ideia.ferramenta]
  const aberta = acesso[f.key].kind === 'aberta'
  const hrefCurso = ideia.curso ? cursos?.[ideia.curso] : undefined
  const curso =
    ideia.curso && hrefCurso ? { href: hrefCurso, nome: titulosCurtos[ideia.curso] } : null
  const alternativa = aberta ? f.nome : ideia.material
  const origem = idDoAcervo.test(escolha) ? `${ideia.grupo}-${escolha}` : escolha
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
        {/* Antes da hidratação, cada botão abre a mesma ideia pelo link que a página já aceita. */}
        <form
          id={formId}
          action="/criar#ideias"
          method="get"
          role="group"
          aria-label="Escolha uma intenção"
          className="inline-flex max-w-full items-stretch rounded-3xl border border-border bg-card p-1 max-sm:w-full"
        >
          {grupos.map(([grupo, nome]) => (
            <button
              key={nome}
              type="submit"
              name="ideia"
              value={grupo === padrao.grupo ? padrao.id : preferida(grupo)!.id}
              className="min-h-11 min-w-0 flex-auto rounded-3xl px-1.5 font-extrabold text-[0.87rem] leading-tight hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background sm:px-4"
              aria-pressed={grupo === ideia.grupo}
              onClick={(event) => {
                event.preventDefault()
                if (grupo !== ideia.grupo) escolher(event.currentTarget.value)
              }}
            >
              {nome}
            </button>
          ))}
        </form>
      </div>
      {inicial && !linked ? (
        <p role="status">Essa ideia não está mais disponível. Que tal experimentar outra?</p>
      ) : null}
      <article
        className="sz-card grid items-center gap-3 overflow-hidden p-5 sm:p-7 @[42rem]/criar:grid-cols-[1.65fr_1fr]"
        style={{
          backgroundColor: ideia.imagem
            ? ideia.imagem === 'chave'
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
              imediata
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
                {passos.map((p, n) => (
                  <li key={['inicio', 'meio', 'fim'][n]}>{p}</li>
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
                  href={conviteHref(`criar-${origem}`)}
                  prefetch={false}
                  className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
                >
                  Explorar o assunto na Comunidade
                </Link>
              </div>
            </Janela>
            {lista.length > 1 ? (
              <button
                type="submit"
                form={formId}
                name="ideia"
                value={lista[(pos + 1) % lista.length]!.id}
                onClick={(event) => {
                  event.preventDefault()
                  escolher(event.currentTarget.value)
                }}
                className="sz-link inline-flex min-h-11 items-center justify-center gap-2 text-[0.9rem] max-sm:w-full"
              >
                <RotateCcw aria-hidden size={17} />
                Outra ideia
              </button>
            ) : null}
          </div>
        </div>
        <img
          alt=""
          src={ideia.imagem ? ideaArt[ideia.imagem] : desenhos[f.key]}
          className="order-first mx-auto h-36 w-full max-w-sm object-contain @[42rem]/criar:order-last @[42rem]/criar:h-auto @[42rem]/criar:max-h-60"
        />
      </article>
    </section>
  )
}
