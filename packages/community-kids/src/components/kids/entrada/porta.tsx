'use client'

import { Botao, Desenho, Zappy } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Users } from 'lucide-react'
import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { KidsLogo } from '../kids-logo'
import { ChamarAdulto } from '../moldura/chamar-adulto'

/**
 * As peças da entrada e das páginas que abrem sem login. Vêm antes de o sistema saber a faixa, então
 * são as mesmas para todas as idades: o fundo do menu, a marca, uma pergunta por vez, letras grandes
 * e o Ouvir. O arranjo mora em `app/entrada.css`. ⚠️ O Ouvir daqui só lê frases fixas da plataforma,
 * nunca o nome de uma criança.
 */
type Pose = ComponentProps<typeof Zappy>['pose']

export function PortaDoKids({
  inicio = '/login',
  children,
}: {
  /** Para onde a marca leva. `null` no tablet da escola, que não sai para o login de casa. */
  inicio?: string | null
  children: ReactNode
}) {
  const marca = <KidsLogo fundo="escuro" size="auth" className="w-[220px]" />
  return (
    <main className="kz-entrada">
      {inicio ? (
        <Link href={inicio} aria-label="Sistema Zero Kids" className="kz-entrada__marca">
          {marca}
        </Link>
      ) : (
        marca
      )}
      {children}
    </main>
  )
}

/** Uma pergunta com áudio e um cartão por perfil do aparelho. */
export function QuemEEsse({
  id,
  titulo,
  ouvir,
  cartoes,
  children,
}: {
  id: string
  titulo: string
  ouvir: readonly string[]
  /** Um `<li>` por escolha. */
  cartoes: ReactNode
  children?: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="kz-entrada__quem">
      <header className="kz-entrada__pergunta">
        <div>
          <h1 id={id} className="kz-titulo">
            {titulo}
          </h1>
          <ZappyOuvirButton textos={ouvir} compacto />
        </div>
      </header>
      <ul>{cartoes}</ul>
      {children}
    </section>
  )
}

/** O cartão branco da entrada. Com `estreita`, o do número secreto. */
export function CartaoDaPorta({
  titulo,
  estreita = false,
  children,
}: {
  /** O id do título. */
  titulo: string
  estreita?: boolean
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={titulo}
      className={cn('kz-entrada__folha', estreita && 'kz-entrada__folha--estreita')}
    >
      {children}
    </section>
  )
}

/** O alto do cartão: o Zappy (ou a foto), o título, a frase e o Ouvir. */
export function TopoDaPorta({
  id,
  titulo,
  texto,
  textoId,
  pose = 'happy',
  figura,
  ouvir,
  alerta = false,
}: {
  id: string
  titulo: string
  texto?: ReactNode
  textoId?: string
  pose?: Pose
  figura?: ReactNode
  /** Só frases fixas (sem o nome da criança); `null` onde não há voz. */
  ouvir: readonly string[] | null
  /** O leitor de tela lê na hora (o código ou o número que não serviu). */
  alerta?: boolean
}) {
  return (
    <div className="kz-entrada__alto">
      {figura ?? (
        <span className="kz-entrada__zappy">
          <Zappy pose={pose} />
        </span>
      )}
      <div role={alerta ? 'alert' : undefined} id={textoId}>
        <h1 id={id} className="kz-titulo">
          {titulo}
        </h1>
        {texto ? <p className="kz-texto">{texto}</p> : null}
      </div>
      {ouvir ? <ZappyOuvirButton textos={ouvir} compacto /> : null}
    </div>
  )
}

/**
 * Um recado no meio da tela, com o fundo da entrada: o jogo que não abriu, o certificado, os perfis
 * que não vieram. Sem `figura`, é o Zappy.
 */
export function RecadoDaPorta({
  titulo,
  pose = 'thinking',
  figura,
  ouvir,
  acoes,
  children,
}: {
  titulo: string
  pose?: Pose
  figura?: ReactNode
  /** Só frases fixas; `null` quando a página é para um adulto ou não há voz. */
  ouvir: readonly string[] | null
  acoes?: ReactNode
  children?: ReactNode
}) {
  return (
    <section aria-labelledby="recado" className="kz-entrada__folha kz-entrada__folha--recado">
      {figura ?? (
        <span className="kz-entrada__zappy">
          <Zappy pose={pose} />
        </span>
      )}
      <div className="kz-entrada__pergunta">
        <div>
          <h1 id="recado" className="kz-titulo">
            {titulo}
          </h1>
          {ouvir ? <ZappyOuvirButton textos={ouvir} compacto /> : null}
        </div>
        {children}
      </div>
      {acoes ? <div className="kz-entrada__lado">{acoes}</div> : null}
    </section>
  )
}

/** "Chamar um adulto" em branco: o marinho de sempre sumiria no fundo da entrada. */
export function ChamarDaEntrada({ cheio, desligado }: { cheio?: boolean; desligado?: boolean }) {
  return (
    <ChamarAdulto
      gatilho={(abrir) => (
        <Botao papel="outro" icone={Users} cheio={cheio} disabled={desligado} onClick={abrir}>
          Chamar um adulto
        </Botao>
      )}
    />
  )
}

/** Rodapé da entrada. Na primeira tela, o link do Família ocupa o lugar da volta. */
export function PeDaPorta({
  voltar = '/login',
  ajuda = 'Preciso de ajuda',
  familia,
  antes,
}: {
  /** `null` na primeira tela, que não tem para onde voltar. */
  voltar?: string | null
  ajuda?: string
  familia?: string
  antes?: ReactNode
}) {
  return (
    <nav aria-label="Entrada" className="kz-entrada__pe">
      {antes}
      {voltar ? (
        <Link href={voltar}>
          <Desenho icone={ArrowLeft} traco={3} />
          Voltar
        </Link>
      ) : null}
      {familia ? (
        <a className="kz-entrada__familia" href={familia}>
          Sou responsável · Ir para o Família
        </a>
      ) : null}
      <Link href="/ajuda/entrar">{ajuda}</Link>
    </nav>
  )
}
