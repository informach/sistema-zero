'use client'

import { Download, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao } from '../botao'
import { type JeitoDoZappy, ZappyDaCasa } from '../contexto'
import { Figura } from '../fala'
import { Janela, type PropsDaJanela } from '../janela'
import { Ladrilho } from '../ladrilho'
import { Progresso } from '../progresso'
import type { CorDeFuncao } from '../regua'
import { type EstadoDoGuardado, Guardado } from '../selo'
import { useExploradorHost } from './host'

/** O Ouvir da plataforma. Sem ela (a Família, a Escola), não há o que tocar. */
export function Dizer({
  frases,
  rotulo,
  daCrianca = false,
  compacto = true,
}: {
  frases: readonly (string | null | undefined | false)[]
  rotulo?: string
  /** Um nome que a criança escreveu: só a voz do aparelho. */
  daCrianca?: boolean
  compacto?: boolean
}): ReactNode {
  const { ouvir } = useExploradorHost()
  const textos = frases.filter((frase): frase is string => Boolean(frase))
  return ouvir && textos.length ? ouvir({ textos, rotulo, textoLivre: daCrianca, compacto }) : null
}

/** O Zappy conta o que aconteceu e o que dá para fazer: não criou, o arquivo não serve, chegou. */
export function JanelaDoZappy({
  titulo,
  frase,
  jeito = 'thinking',
  foto,
  somenteFoto = false,
  festaCurta = false,
  ...resto
}: Omit<PropsDaJanela, 'titulo' | 'frase' | 'figura' | 'figuraEhZappy' | 'ouvir'> & {
  titulo: string
  frase: string
  jeito?: JeitoDoZappy
  /** A criação que ficou pronta: ela aparece grande, com o Zappy ao lado. */
  foto?: ReactNode
  /** Na transferência entre ferramentas, só a miniatura do projeto. */
  somenteFoto?: boolean
  /** Na festa da Faísca, a explicação acompanha a leitura do título. */
  festaCurta?: boolean
}) {
  return (
    <Janela
      {...resto}
      titulo={titulo}
      frase={festaCurta ? <span className="sr-only">{frase}</span> : frase}
      figuraEhZappy={!foto}
      figura={
        foto && somenteFoto ? (
          <span className="kz-janela__foto kz-janela__foto--projeto">{foto}</span>
        ) : foto ? (
          <span className="kz-janela__pronta">
            <span className="kz-janela__foto">{foto}</span>
            <Figura zappy>
              <ZappyDaCasa jeito={jeito} />
            </Figura>
          </span>
        ) : (
          <ZappyDaCasa jeito={jeito} />
        )
      }
      ouvir={<Dizer frases={[titulo, frase]} compacto={!festaCurta} />}
    />
  )
}

/** No pé da galeria, enquanto o "Baixar tudo" junta as criações. */
export function PacoteSendoFeito({
  feito,
  total,
  cor,
  children,
  onParar,
}: {
  feito: number
  total: number
  cor: CorDeFuncao
  /** "Os céus demoram um pouquinho." */
  children?: ReactNode
  onParar: () => void
}) {
  return (
    <div role="status" className="kz-carta kz-item kz-pacote">
      <Ladrilho icone={Download} cor={cor} />
      <div className="kz-item__texto">
        <b className="kz-nome">Preparando o seu pacote</b>
        {children ? <span className="kz-apoio">{children}</span> : null}
        <Progresso feito={feito} total={total} rotulo="Pacote sendo preparado" cor={cor} />
      </div>
      <Botao papel="tirar" icone={Square} onClick={onParar}>
        Parar
      </Botao>
    </div>
  )
}

/** O que a plataforma manda para o alto de uma ferramenta. */
export interface AltoDaPlataforma {
  back?: { label: string; href: string; onNavigate: () => void } | null
  status?: { tone: 'muted' | 'ok' | 'warn' | 'danger'; label: string; text: string } | null
  account?: { label: string } | null
}

const ESTADO: Record<'muted' | 'ok' | 'warn' | 'danger', EstadoDoGuardado> = {
  ok: 'guardado',
  muted: 'guardando',
  warn: 'aqui',
  danger: 'falhou',
}

/** Na Faísca e no celular só aparece quando algo não foi guardado na conta. */
export function GuardadoDaPlataforma({ alto }: { alto: AltoDaPlataforma | null }) {
  if (!alto?.status && !alto?.account) return null
  const estado = alto.status ? ESTADO[alto.status.tone] : 'guardado'
  return (
    <span
      className="kz-galeria__guardado"
      title={alto.status?.text}
      data-pede={estado === 'aqui' || estado === 'falhou' || undefined}
    >
      <Guardado estado={estado} naBarra />
    </span>
  )
}
