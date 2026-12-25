'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import {
  Botao,
  BotaoDePainel,
  Escolhas,
  EsperaCurta,
  Foto,
  Lembrete,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { Blocks, Check, ExternalLink, Images, Palette, RefreshCw, Send } from 'lucide-react'
import type { ReactNode } from 'react'
import { EsqueletoDeCriacoes } from '../estados/esqueletos-de-lista'
import { Pergunta } from './pergunta'

export type FerramentaDaGaleria = 'studio' | 'pinta'

const FERRAMENTAS = {
  studio: { nome: 'Estúdio', figura: { icone: Blocks, cor: 'azul' }, endereco: '/estudio' },
  pinta: { nome: 'Pinta', figura: { icone: Palette, cor: 'roxo' }, endereco: '/pinta' },
} as const

/** O nome da ferramenta, como a pessoa a conhece. */
export const nomeDaFerramenta = (ferramenta: FerramentaDaGaleria) => FERRAMENTAS[ferramenta].nome

/** Uma criação que pode ir para a equipe. */
export interface TrabalhoDaGaleria {
  id: string
  nome: string
  /** De qual parte da aula ela veio. */
  parte?: string
  /** `null` quando a criação ainda não tem miniatura; ausente quando a lista não usa fotos. */
  foto?: string | null
  /** Por que ainda não dá para escolher esta. */
  travado?: string
}

/** O convite para escolher uma criação e mandar para a equipe, com o que já foi enviado. */
export function EntregaPelaGaleria({
  instrucao,
  recebido,
  escolher,
  parada,
  onAbrir,
  ferramenta,
  children,
}: {
  instrucao: ReactNode
  /** "Recebido!", depois do envio. */
  recebido: string | null
  /** O botão antes do primeiro envio. */
  escolher: string
  parada: boolean
  onAbrir: () => void
  /** Com ela, aparece também o caminho para abrir a ferramenta completa. */
  ferramenta?: FerramentaDaGaleria
  /** A janela, enquanto aberta. */
  children?: ReactNode
}) {
  const kids = usePecasDoKids()
  const rotulo = recebido ? 'Enviar outra versão' : escolher
  const completa = ferramenta ? FERRAMENTAS[ferramenta] : null
  const emOutraAba = { target: '_blank', rel: 'noopener noreferrer' } as const
  if (kids)
    return (
      <div className="grid gap-[calc(var(--fx-vao)*0.6)]" data-entrega-pela-galeria>
        {instrucao}
        {recebido ? (
          <Lembrete icone={Check} tom="feito">
            <b>{recebido}</b>
          </Lembrete>
        ) : null}
        <div className="flex flex-wrap gap-[calc(var(--fx-vao)*0.5)]">
          <Botao
            papel={recebido ? 'outro' : 'projeto'}
            icone={Images}
            disabled={parada}
            onClick={onAbrir}
          >
            {rotulo}
          </Botao>
          {completa ? (
            <Botao
              como="a"
              papel="outro"
              icone={ExternalLink}
              href={completa.endereco}
              {...emOutraAba}
            >
              Abrir meu {completa.nome}
            </Botao>
          ) : null}
        </div>
        {children}
      </div>
    )
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5" data-entrega-pela-galeria>
      {instrucao}
      {recebido ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Check aria-hidden className="size-5" /> {recebido}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={parada} onClick={onAbrir}>
          <Images aria-hidden className="size-5" /> {rotulo}
        </Button>
        {completa ? (
          <a
            href={completa.endereco}
            {...emOutraAba}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 underline"
          >
            Abrir meu {completa.nome}
            <ExternalLink aria-hidden className="size-4" />
          </a>
        ) : null}
      </div>
      {children}
    </div>
  )
}

/** A janela onde se escolhe o que vai: uma criação só ou algumas. Só se monta enquanto está aberta. */
export function JanelaDaGaleria({
  id,
  titulo,
  frase,
  nota,
  atualizar,
  ferramenta,
  trabalhos,
  escolhidos,
  minimo,
  maximo,
  onEscolher,
  abrindo,
  aviso,
  carregando,
  enviando,
  parada = false,
  enviar,
  falha,
  onAtualizar,
  onMais,
  mais,
  onEnviar,
  onFechar,
  children,
}: {
  /** Do bloco: separa os campos de duas entregas na mesma aula. */
  id: string
  titulo: string
  frase: string
  /** Ao lado do botão de atualizar. */
  nota?: string
  atualizar: string
  ferramenta: FerramentaDaGaleria
  trabalhos: readonly TrabalhoDaGaleria[]
  escolhidos: readonly string[]
  minimo: number
  maximo: number
  onEscolher: (id: string) => void
  /** A frase de quando a lista está chegando. */
  abrindo: string
  /** Por que ainda não dá para escolher: nada guardado, ou menos do que a entrega pede. */
  aviso?: string | null
  carregando: boolean
  enviando: boolean
  /** Mais um motivo para esperar: a fala ainda vira texto. */
  parada?: boolean
  enviar: string
  falha: string
  onAtualizar: () => void
  /** Ainda há criações para buscar. */
  onMais?: (() => void) | null
  mais?: string
  onEnviar: () => void
  onFechar: () => void
  /** O recado para a equipe. */
  children?: ReactNode
}) {
  const kids = usePecasDoKids()
  const ocupada = carregando || enviando
  const uma = maximo === 1
  const cheia = !uma && escolhidos.length >= maximo
  const naoPode = (trabalho: TrabalhoDaGaleria) =>
    Boolean(trabalho.travado) || (cheia && !escolhidos.includes(trabalho.id))
  const semEnviar = ocupada || parada || escolhidos.length < minimo
  const comAviso = !carregando && !falha && aviso ? aviso : null
  if (kids)
    return (
      <Pergunta
        titulo={titulo}
        frases={[frase]}
        larga
        falha={falha || null}
        onFechar={onFechar}
        acao={{
          rotulo: enviar,
          icone: Send,
          papel: 'projeto',
          fazendo: enviando && 'Enviando',
          parada: semEnviar,
          onClick: onEnviar,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-[calc(var(--fx-vao)*0.4)]">
          {nota ? <p className="kz-apoio">{nota}</p> : null}
          <BotaoDePainel icone={RefreshCw} disabled={ocupada} onClick={onAtualizar}>
            {atualizar}
          </BotaoDePainel>
        </div>
        {carregando ? <EsperaCurta>{abrindo}</EsperaCurta> : null}
        {comAviso ? <p className="kz-texto">{comAviso}</p> : null}
        {trabalhos.length > 0 ? (
          <Escolhas
            rotulo={titulo}
            opcoes={trabalhos.map((trabalho) => ({
              id: trabalho.id,
              texto: trabalho.nome,
              frase: trabalho.travado ?? trabalho.parte,
              desligada: naoPode(trabalho),
              ...(trabalho.foto === undefined
                ? { figura: FERRAMENTAS[ferramenta].figura }
                : { foto: <Foto src={trabalho.foto} icone={Images} /> }),
            }))}
            escolhidas={escolhidos}
            onEscolher={onEscolher}
            desligada={ocupada}
            emLinha
          />
        ) : null}
        {onMais ? (
          <Botao papel="outro" disabled={ocupada} onClick={onMais}>
            {mais}
          </Botao>
        ) : null}
        {children}
      </Pergunta>
    )
  const comFoto = trabalhos.some((trabalho) => trabalho.foto !== undefined)
  return (
    <Dialog
      open
      onClose={onFechar}
      title={titulo}
      description={frase}
      className="max-w-3xl"
      footer={
        <Button type="button" onClick={onEnviar} disabled={semEnviar}>
          <Send aria-hidden className="size-4" />
          {enviando ? 'Enviando…' : enviar}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{nota}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={ocupada}
            onClick={onAtualizar}
          >
            {atualizar}
          </Button>
        </div>
        {falha ? (
          <p role="alert" className="text-sm text-destructive">
            {falha}
          </p>
        ) : null}
        {carregando ? <EsqueletoDeCriacoes frase={abrindo} quantos={3} /> : null}
        {comAviso ? <p>{comAviso}</p> : null}
        <div
          className={`grid max-h-[45dvh] gap-3 overflow-y-auto ${comFoto ? 'grid-cols-2 sm:grid-cols-3' : 'sm:grid-cols-2'}`}
        >
          {trabalhos.map((trabalho) => {
            const escolhido = escolhidos.includes(trabalho.id)
            const dica = trabalho.travado ? `galeria-dica-${id}-${trabalho.id}` : undefined
            return (
              <label
                key={trabalho.id}
                className={`space-y-2 rounded-xl border-2 p-3 ${dica ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'} ${escolhido ? 'border-primary bg-primary/5' : 'border-border'}`}
              >
                {trabalho.foto ? (
                  <img
                    src={trabalho.foto}
                    alt=""
                    className="aspect-video w-full rounded-lg object-contain"
                  />
                ) : trabalho.foto === null ? (
                  <Images aria-hidden className="mx-auto my-5 size-10 text-muted-foreground" />
                ) : null}
                <span className="flex items-start gap-2 text-sm">
                  <input
                    type={uma ? 'radio' : 'checkbox'}
                    name={`galeria-${id}`}
                    checked={escolhido}
                    disabled={ocupada || naoPode(trabalho)}
                    aria-describedby={dica}
                    onChange={() => onEscolher(trabalho.id)}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span className="break-words">{trabalho.nome}</span>
                </span>
                {trabalho.parte ? (
                  <span className="block text-xs text-muted-foreground">{trabalho.parte}</span>
                ) : null}
                {dica ? (
                  <span id={dica} className="block text-sm text-muted-foreground">
                    {trabalho.travado}
                  </span>
                ) : null}
              </label>
            )
          })}
        </div>
        {onMais ? (
          <Button type="button" variant="outline" disabled={ocupada} onClick={onMais}>
            {mais}
          </Button>
        ) : null}
        {children}
      </div>
    </Dialog>
  )
}
