'use client'

import { clsx } from 'clsx'
import { ChevronDown, Search, X } from 'lucide-react'
import type { Ref } from 'react'
import { Botao } from './botao'
import { Abas } from './escolha'
import { Desenho } from './icone'
import type { Icone } from './tipos'

/**
 * Mostra só uma parte da lista, ou muda a ordem dela: "Tudo, Estúdio, Pinta", "Mais recentes, Por
 * nome". No tablet e no computador são as `Abas`; no celular, onde elas não cabem numa linha, um
 * botão que abre a lista do aparelho. Na Faísca e no Explorador são sempre as `Abas`, com o desenho
 * de cada opção: a lista do aparelho esconde as escolhas e só tem palavras.
 */
export function Filtro<T extends string>({
  rotulo,
  opcoes,
  aberta,
  onAbrir,
  emLista = false,
  antes = '',
  className,
}: {
  /** "Mostrar", "Ordem". */
  rotulo: string
  opcoes: readonly { id: T; nome: string; icone?: Icone }[]
  aberta: T
  onAbrir: (id: T) => void
  /** Ao lado de outras abas: a lista do aparelho em qualquer largura. */
  emLista?: boolean
  /** Na lista do aparelho, onde só a opção de agora aparece: "Nível: ". */
  antes?: string
  className?: string
}) {
  return (
    <div className={clsx('kz-filtro', emLista && 'kz-filtro--lista', className)}>
      {emLista ? null : <Abas rotulo={rotulo} abas={opcoes} aberta={aberta} onAbrir={onAbrir} />}
      <span className="kz-botao kz-botao--branco kz-filtro__lista">
        <select
          aria-label={rotulo}
          value={aberta}
          onChange={(evento) => onAbrir(evento.currentTarget.value as T)}
        >
          {opcoes.map(({ id, nome }) => (
            <option key={id} value={id}>
              {antes}
              {nome}
            </option>
          ))}
        </select>
        <Desenho icone={ChevronDown} traco={3} />
      </span>
    </div>
  )
}

/** A caixa de procurar uma criação pelo nome, com o "Limpar" quando há algo escrito. */
export function Procurar({
  rotulo,
  dica,
  valor,
  onMudar,
  onDescer,
  caixa,
  className,
}: {
  /** "Procurar jogo". */
  rotulo: string
  /** Exemplo opcional. O nome acessível permanece igual em qualquer largura. */
  dica?: string
  valor: string
  onMudar: (valor: string) => void
  /** A seta para baixo no teclado: levar ao primeiro resultado. */
  onDescer?: () => void
  /** Para uma tecla levar à caixa. */
  caixa?: Ref<HTMLInputElement>
  className?: string
}) {
  return (
    <div className={clsx('kz-procurar', className)}>
      <span className="kz-procurar__caixa">
        <Desenho icone={Search} />
        <input
          ref={caixa}
          type="search"
          aria-label={rotulo}
          placeholder={dica ?? rotulo}
          autoComplete="off"
          value={valor}
          onChange={(evento) => onMudar(evento.currentTarget.value)}
          onKeyDown={(evento) => {
            const fazer =
              evento.key === 'ArrowDown'
                ? onDescer
                : evento.key === 'Escape' && valor
                  ? () => onMudar('')
                  : undefined
            if (!fazer) return
            evento.preventDefault()
            fazer()
          }}
          className="kz-campo__caixa"
        />
      </span>
      {valor ? (
        <Botao papel="outro" icone={X} onClick={() => onMudar('')}>
          Limpar
        </Botao>
      ) : null}
    </div>
  )
}
