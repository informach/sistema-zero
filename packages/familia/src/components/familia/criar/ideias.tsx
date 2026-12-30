'use client'

import { ArrowRight, Lightbulb } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { conviteHref } from '@/lib/convite-comunidade'
import { type CriarDados, FERRAMENTA, type FerramentaDeCriar, type IdeiaDeCriar } from '@/lib/criar'
import { titulosCurtos } from '@/lib/entrada-curso'

type Proposta = {
  rotulo: string
  titulo: string
  texto: string
  convite: string
  imagem: string
  ferramenta: FerramentaDeCriar
}
const exemplos: Record<IdeiaDeCriar, Proposta> = {
  projeto: {
    rotulo: 'Minha ideia',
    titulo: 'Quem pegou o último pedaço de bolo?',
    texto:
      'Invente um mistério. Anote três pistas, como um prato vazio, uma pegada e uma colher com chocolate. Escolha qual delas revelar primeiro.',
    convite: 'Troque a ordem das pistas. Em que momento dá para adivinhar a resposta?',
    imagem: '/entrada/40a17f65ba556395.svg',
    ferramenta: 'pensa',
  },
  rotina: {
    rotulo: 'Uma rotina',
    titulo: 'Seu dia em três desenhos',
    texto:
      'Escolha três momentos de uma manhã. Desenhe um objeto para cada um, como uma xícara, uma escova de dentes e uma mochila.',
    convite: 'E se a mochila aparecer primeiro? Troque a ordem das cenas e invente uma história.',
    imagem: '/entrada/2afe5a1e78386536.svg',
    ferramenta: 'pinta',
  },
  vivi: {
    rotulo: 'Agora e depois',
    titulo: 'Como mostrar que a brincadeira vai acabar?',
    texto:
      'Faça dois cartões. No primeiro, desenhe o carrinho em uso. No segundo, mostre onde ele vai ficar guardado. Escolha imagens que a criança reconheça.',
    convite:
      'Antes de guardar, mostre os cartões e conte o que vai acontecer. Observe como a criança reage.',
    imagem: '/entrada/2afe5a1e78386536.svg',
    ferramenta: 'pinta',
  },
  helena: {
    rotulo: 'O desafio da chave',
    titulo: 'E se a porta só abrir com a chave?',
    texto:
      'Desenhe um caminho com uma chave e uma porta. Teste duas rotas com um personagem. Em uma, ele passa pela chave. Na outra, vai direto à porta.',
    convite: 'O que precisa mudar na segunda tentativa? Experimente uma regra de cada vez.',
    imagem: '/entrada/71001c507c76fc2c.svg',
    ferramenta: 'estudio',
  },
  juntos: {
    rotulo: 'Criar juntos',
    titulo: 'Uma pista para você, outra para mim',
    texto:
      'Escolham um tesouro e desenhem um mapa. Uma pessoa esconde o tesouro e a outra inventa um obstáculo no caminho.',
    convite:
      'Troquem de papel. Qual pista ajudou a encontrar o tesouro? O que vocês mudariam no mapa?',
    imagem: '/entrada/71001c507c76fc2c.svg',
    ferramenta: 'pinta',
  },
  casa: {
    rotulo: 'Uma casa em 3D',
    titulo: 'Que forma tem a sua casa?',
    texto:
      'Comece com uma caixa para as paredes e outra menor para a porta. Junte as peças e escolha uma forma para o telhado.',
    convite:
      'Observe a casa de lado. E se você virar uma das peças ou dobrar a altura das paredes?',
    imagem: '/entrada/71001c507c76fc2c.svg',
    ferramenta: 'molda',
  },
}

export function Ideias({
  acesso,
  cursos,
  inicial,
  comCriancas,
}: {
  acesso: CriarDados['acesso']
  cursos: CriarDados['cursos']
  inicial: CriarDados['ideia']
  comCriancas: boolean
}) {
  const padrao =
    inicial ??
    (comCriancas
      ? 'juntos'
      : cursos?.vivi && !cursos?.helena
        ? 'vivi'
        : cursos?.helena && !cursos?.vivi
          ? 'helena'
          : 'projeto')
  const [escolha, escolher] = useState<IdeiaDeCriar>(padrao)
  const opcoes: IdeiaDeCriar[] = ['projeto', 'rotina', 'vivi', 'helena', 'juntos', 'casa']
  const ideia = exemplos[escolha]
  const ferramenta = FERRAMENTA[ideia.ferramenta]
  const estado = acesso[ideia.ferramenta]
  const curso = escolha === 'helena' || escolha === 'vivi' ? cursos?.[escolha] : null
  return (
    <section
      id="ideias"
      aria-labelledby="titulo-ideias"
      className="sz-card sz-parte-criar flex scroll-mt-5 flex-col gap-4 p-5 md:p-6"
    >
      <h2 id="titulo-ideias" className="sz-h2">
        Ideias para experimentar
      </h2>
      <div role="group" aria-label="Escolha uma ideia" className="flex flex-wrap gap-2">
        {opcoes.map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={escolha === k}
            onClick={() => escolher(k)}
            className="sz-filtro min-h-11 text-[0.85rem]"
          >
            {exemplos[k].rotulo}
          </button>
        ))}
      </div>
      <div className="grid items-center gap-4 rounded-2xl bg-(--parte-suave) p-4 md:grid-cols-[minmax(0,1fr)_minmax(11rem,30%)] md:gap-6 md:p-6">
        <div className="flex min-w-0 flex-col items-start gap-3">
          <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-2.5">
            <span className="sz-kicker flex items-center gap-1.5 text-(--parte)">
              <Lightbulb className="size-4" aria-hidden />
              {curso ? titulosCurtos[escolha === 'vivi' ? 'vivi' : 'helena'] : ferramenta.nome}
            </span>
            <h3 className="sz-h2">{ideia.titulo}</h3>
            <p className="text-[0.95rem]">{ideia.texto}</p>
            <p className="text-[0.95rem] font-bold">{ideia.convite}</p>
          </div>
          {estado.kind === 'aberta' ? (
            <p className="text-[0.85rem] md:hidden">
              No computador, abra o {ferramenta.nome} para criar. No celular, você pode explorar os
              exemplos abaixo.
            </p>
          ) : (
            <p className="text-[0.85rem]">
              {escolha === 'casa'
                ? 'Para experimentar sem o Molda, use caixas de papelão.'
                : 'Você também pode fazer essa experiência com papel e lápis.'}
            </p>
          )}
          <div
            className={cn(
              'flex w-full flex-wrap gap-2',
              estado.kind !== 'aberta' && !curso && 'hidden',
            )}
          >
            {estado.kind === 'aberta' ? (
              <Link className="sz-btn max-sm:w-full" href={ferramenta.href} prefetch={false}>
                Começar no {ferramenta.nome}
                <ArrowRight aria-hidden />
              </Link>
            ) : null}
            {curso ? (
              <Link className="sz-btn-outline max-sm:w-full" href={curso} prefetch={false}>
                Voltar ao curso
              </Link>
            ) : null}
          </div>
          <Link
            href={conviteHref(`criar-${escolha}`)}
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center text-[0.9rem]"
          >
            Explorar o assunto na Comunidade
          </Link>
        </div>
        <img src={ideia.imagem} alt="" className="max-h-28 w-full object-contain md:max-h-52" />
      </div>
    </section>
  )
}
