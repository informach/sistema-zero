'use client'

import { Botao, Janela, Zappy } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Check, Moon, Users } from 'lucide-react'
import type { Ref } from 'react'
import { ChamarAdulto } from './chamar-adulto'
import { useFaixa, useJovem } from './faixa'
import { Familia } from './familia'

/** De onde a pessoa continua amanhã: a etapa de agora da trilha dela. */
export interface OndeContinua {
  titulo: string
  /** "Aula 2 de 3"; `null` na atividade. */
  detalhe: string | null
  capa: string | null
}

const quantosFaltam = (minutos: number) =>
  minutos === 1 ? 'Falta 1 minuto' : `Faltam ${minutos} minutos`

/** Uma bolinha por minuto. Quem ainda não lê número conta as bolinhas. */
function Minutos({ minutos }: { minutos: number }) {
  if (minutos > 10) return null
  return (
    <span role="img" aria-label={quantosFaltam(minutos)} className="kz-minutos">
      {Array.from({ length: minutos }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as bolinhas são todas iguais
        <i key={i} />
      ))}
    </span>
  )
}

/**
 * O tempo está acabando. Fica até a pessoa responder: aviso que some sozinho não serve para quem
 * olha o jogo ou o vídeo. Na Faísca é uma janela; nas outras, um cartão no canto, que não cobre o
 * que está sendo feito.
 */
export function TempoAcabando({ minutos, onCerto }: { minutos: number; onCerto: () => void }) {
  const faixa = useFaixa()
  const faltam = quantosFaltam(minutos)
  if (faixa === 'faisca') {
    const titulo = 'Está quase na hora de parar'
    return (
      <Janela
        titulo={titulo}
        frase={`${faltam}.`}
        figura={<Familia arte="noite" faixa={faixa} />}
        ouvir={[`${titulo}.`, `${faltam}.`]}
        onFechar={onCerto}
        acoes={(fechar) => (
          <Botao papel="seguir" onClick={fechar}>
            Terminar o que estou fazendo
          </Botao>
        )}
      >
        <Minutos minutos={minutos} />
      </Janela>
    )
  }
  const frase =
    minutos >= 3 ? 'Dá tempo de terminar esta parte.' : 'Seu trabalho fica guardado sozinho.'
  return (
    <div role="alert" className="kz-carta kz-tempo">
      <span className="kz-tempo__zappy">
        <Zappy pose="speaking" />
      </span>
      <div className="kz-tempo__texto">
        <b className="kz-secao">{faltam}</b>
        <span className="kz-apoio">{frase}</span>
        <Minutos minutos={minutos} />
      </div>
      <ZappyOuvirButton textos={[`${faltam}.`, frase]} compacto />
      <Botao papel="outro" icone={Check} onClick={onCerto}>
        Certo
      </Botao>
    </div>
  )
}

// A sessão fica como está: o que ainda estava sendo guardado termina de guardar, e a escolha de quem
// vai usar abre para um irmão.
const escolherPerfil = () => window.location.assign('/perfis')

/** O miolo de "O tempo de hoje acabou": a noite, o Zappy dormindo e de onde continua amanhã. */
export function TempoAcabou({
  tituloId,
  textoId,
  tituloRef,
  continua,
}: {
  tituloId: string
  textoId: string
  tituloRef: Ref<HTMLHeadingElement>
  continua: OndeContinua | null
}) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const faisca = faixa === 'faisca'
  const titulo = faisca ? 'Por hoje é só. Até amanhã!' : 'O tempo de hoje acabou'
  const frase = faisca
    ? 'Tudo o que você fez está guardado.'
    : continua
      ? 'Seu trabalho está guardado. Amanhã você continua daqui:'
      : 'Seu trabalho está guardado. Amanhã você continua de onde parou.'
  return (
    <div className="kz-boa-noite__miolo">
      <span className="kz-boa-noite__cena">
        <Familia arte="noite" faixa={faixa} />
        <span className="kz-boa-noite__zappy">
          <Zappy pose="sleeping" />
        </span>
      </span>
      <div className="kz-linha">
        <h1 id={tituloId} ref={tituloRef} tabIndex={-1} className="kz-titulo">
          {titulo}
        </h1>
        <ZappyOuvirButton textos={[titulo, frase]} compacto />
      </div>
      <p id={textoId}>{frase}</p>
      {continua && !faisca ? (
        <div className="kz-boa-noite__continua">
          {continua.capa ? <img src={continua.capa} alt="" /> : null}
          <span>
            <b className="kz-nome">{continua.titulo}</b>
            {continua.detalhe ? <span className="kz-apoio">{continua.detalhe}</span> : null}
          </span>
        </div>
      ) : null}
      <div className="kz-acoes">
        {faisca ? (
          <>
            <Botao papel="outro" grande icone={Users} onClick={escolherPerfil}>
              Trocar de criança
            </Botao>
            <ChamarAdulto grande />
          </>
        ) : (
          <Botao papel="seguir" grande icone={Moon} onClick={escolherPerfil}>
            {jovem ? 'Até amanhã' : 'Tchau, até amanhã!'}
          </Botao>
        )}
      </div>
    </div>
  )
}
