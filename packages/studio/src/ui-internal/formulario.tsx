import {
  AvisoDeFalha,
  Caixinha,
  Campo,
  type Icone,
  Linha,
  Lista,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { type ComponentPropsWithRef, type JSX, type ReactNode, useId } from 'react'
import { Button, type ButtonProps } from './Button'
import { cn } from './cn'

/**
 * As partes de formulário das janelas do Estúdio: a caixa de escrever, a de marcar e a nota. No Kids
 * são as peças do design system; nos outros apps, a receita de sempre, escrita uma vez só.
 */
const CAIXA =
  'w-full rounded-md border border-sz-border bg-sz-bg px-3 py-2 text-sm text-sz-fg disabled:opacity-60'
const ROTULO = 'block font-medium text-sz-fg-soft text-xs'

type PropsDoCampo = {
  rotulo: string
  /** Uma frase entre a pergunta e a caixa. */
  nota?: ReactNode
  /** Embaixo da caixa: quantas letras já foram. */
  conta?: ReactNode
} & (
  | ({ linhas: number } & Omit<ComponentPropsWithRef<'textarea'>, 'rows' | 'className'>)
  | ({ linhas?: undefined } & Omit<ComponentPropsWithRef<'input'>, 'className'>)
)

export function CampoDaJanela({ rotulo, nota, conta, ...resto }: PropsDoCampo): JSX.Element {
  const id = useId()
  if (usePecasDoKids())
    return (
      <Campo
        {...resto}
        rotulo={
          nota ? (
            <>
              {rotulo} <span className="kz-apoio block">{nota}</span>
            </>
          ) : (
            rotulo
          )
        }
        ajuda={conta}
      />
    )
  const { linhas, ...caixa } = resto
  return (
    <div>
      <label htmlFor={id} className={cn('mb-1', ROTULO)}>
        {rotulo}
      </label>
      {nota ? <span className="mb-1 block text-sz-fg-mute text-xs">{nota}</span> : null}
      {linhas === undefined ? (
        <input id={id} {...(caixa as ComponentPropsWithRef<'input'>)} className={CAIXA} />
      ) : (
        <textarea
          id={id}
          {...(caixa as ComponentPropsWithRef<'textarea'>)}
          rows={linhas}
          className={cn(CAIXA, 'resize-none')}
        />
      )}
      {conta ? <span className="text-sz-fg-mute text-xs">{conta}</span> : null}
    </div>
  )
}

/** Escolher um nome numa lista comprida: a pasta, o arquivo. É a lista do aparelho. */
export function ListaDaJanela({
  rotulo,
  children,
  ...resto
}: { rotulo: string; children: ReactNode } & Omit<
  ComponentPropsWithRef<'select'>,
  'id' | 'children' | 'className'
>): JSX.Element {
  const id = useId()
  const kids = usePecasDoKids()
  return (
    <div className={kids ? 'kz-campo' : undefined}>
      <label htmlFor={id} className={kids ? undefined : cn('mb-1', ROTULO)}>
        {rotulo}
      </label>
      <select id={id} {...resto} className={kids ? 'kz-campo__caixa' : CAIXA}>
        {children}
      </select>
    </div>
  )
}

export function CaixinhaDaJanela({
  children,
  ajuda,
  className,
  ...resto
}: { children: ReactNode; ajuda?: ReactNode; className?: string } & Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children' | 'className'
>): JSX.Element {
  if (usePecasDoKids())
    return (
      <Caixinha ajuda={ajuda} {...resto}>
        {children}
      </Caixinha>
    )
  return (
    <label className={cn('flex items-start gap-2 text-sm text-sz-fg', className)}>
      <input type="checkbox" {...resto} className="mt-0.5 size-4" />
      <span>
        {children}
        {ajuda ? <span className="block text-sz-fg-mute text-xs">{ajuda}</span> : null}
      </span>
    </label>
  )
}

/** O nome de um grupo de respostas (`<legend>` ou o alto de uma parte). */
export function useRotuloDaJanela(): string {
  return usePecasDoKids() ? 'kz-nome' : cn('mb-1', ROTULO)
}

/** O que precisa ser lido antes de seguir. `falha` é o que não deu certo; `atencao`, o que muda. */
export function NotaDaJanela({
  tom = 'neutra',
  children,
}: {
  tom?: 'neutra' | 'atencao' | 'falha'
  children: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  if (kids && tom === 'falha') return <AvisoDeFalha>{children}</AvisoDeFalha>
  const papel = tom === 'neutra' ? 'status' : 'alert'
  return (
    <p
      role={papel}
      className={
        kids
          ? 'kz-apoio m-0'
          : cn(
              'rounded-md border px-3 py-2',
              tom === 'neutra' && 'border-sz-border bg-sz-bg text-sz-fg text-sm',
              tom === 'atencao' && 'border-sz-warn/40 bg-sz-warn/10 text-sz-warn text-xs',
              tom === 'falha' && 'border-sz-error/40 bg-sz-error/10 text-sm text-sz-error',
            )
      }
    >
      {children}
    </p>
  )
}

/** As coisas guardadas, uma por linha: o que é, quando foi e o que dá para fazer com ela. */
export function LinhasDaJanela({ children }: { children: ReactNode }): JSX.Element {
  return usePecasDoKids() ? <Lista>{children}</Lista> : <ul className="m-0 p-0">{children}</ul>
}

export function LinhaDaJanela({
  icone,
  nome,
  frase,
  children,
}: {
  icone: Icone
  nome: string
  frase: string
  /** Os botões. */
  children: ReactNode
}): JSX.Element {
  if (usePecasDoKids())
    return (
      <Linha
        icone={icone}
        nome={nome}
        frase={frase}
        lado={<span className="kz-acoes">{children}</span>}
      />
    )
  return (
    <li className="flex list-none flex-wrap items-center gap-2 border-b border-sz-border py-2">
      <span className="min-w-0 flex-1 break-words text-sm">
        <b>{nome}</b> · {frase}
      </span>
      {children}
    </li>
  )
}

/** Os dois botões do pé: no Kids o principal vem primeiro; nos outros apps, por último. */
export function PeDaJanela({
  principal,
  outra,
}: {
  principal: ReactNode
  outra?: ReactNode
}): JSX.Element {
  return usePecasDoKids() ? (
    <>
      {principal}
      {outra}
    </>
  ) : (
    <>
      {outra}
      {principal}
    </>
  )
}

/** O botão que fecha sem fazer nada: "Agora não" no Kids e "Cancelar" nos outros apps. */
export function BotaoDeDesistir({
  children,
  ...resto
}: { children?: ReactNode } & Omit<ButtonProps, 'variant' | 'size' | 'children'>): JSX.Element {
  const kids = usePecasDoKids()
  return (
    <Button variant="ghost" size="sm" {...resto}>
      {children ?? (kids ? 'Agora não' : 'Cancelar')}
    </Button>
  )
}
