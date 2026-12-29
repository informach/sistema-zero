'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, desde, Janela, TelaDoAdulto } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Users } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useFaixa } from './faixa'
import { Familia } from './familia'

const COM_VOCE = 'Um adulto vai ver com você.'

/** O adulto chegou: fecha a janela ou, numa parte fechada, abre a página que é dele. */
function AdultoChegou({
  href,
  fechar,
  grande = false,
}: {
  href?: string
  fechar: () => void
  grande?: boolean
}) {
  const nome = 'Um adulto está aqui'
  return href ? (
    <Botao
      como="a"
      papel="seguir"
      grande={grande}
      icone={Users}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={fechar}
    >
      {nome}
    </Botao>
  ) : (
    <Botao papel="seguir" grande={grande} icone={Users} onClick={fechar}>
      {nome}
    </Botao>
  )
}

function Chamando({
  faixa,
  paraOAdulto,
  onFechar,
}: {
  faixa: AgeBand | null
  paraOAdulto?: string
  onFechar: () => void
}) {
  // A Faísca e a entrada: uma janela, com a cena do adulto ao lado da criança.
  if (!faixa || faixa === 'faisca')
    return (
      <Janela
        className="kz-chame-adulto"
        ouvirComPalavra
        titulo="Chame um adulto"
        frase={COM_VOCE}
        figura={<Familia arte="adulto" faixa={faixa} />}
        ouvir={['Chame um adulto.', COM_VOCE]}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <AdultoChegou href={paraOAdulto} fechar={fechar} />
            <Botao papel="outro" icone={ArrowLeft} onClick={fechar}>
              Voltar
            </Botao>
          </>
        )}
      />
    )
  const titulo = desde(faixa, 'inventor') ? 'Pode ver isto comigo?' : 'Preciso de um adulto aqui!'
  const mostre = 'Mostre esta tela para alguém da sua família.'
  const porque = desde(faixa, 'construtor')
    ? 'Esta parte só abre com um adulto.'
    : 'Seu trabalho está guardado.'
  return (
    <TelaDoAdulto
      titulo={titulo}
      figura={<Familia arte="adulto" faixa={faixa} />}
      ouvir={[titulo, mostre, porque]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <AdultoChegou grande href={paraOAdulto} fechar={fechar} />
          <Botao papel="outro" onClick={fechar}>
            Não precisa mais
          </Botao>
        </>
      )}
    >
      {mostre} {porque}
    </TelaDoAdulto>
  )
}

/**
 * "Chamar um adulto", o único do Kids. Não avisa ninguém nem decide pela criança: mostra o recado
 * que ela leva até o adulto e volta para o que ela fazia. Faísca e Explorador têm sempre à mão;
 * Construtor e Inventor só numa parte fechada; do Arquiteto em diante não existe.
 */
export function ChamarAdulto({
  rotulo = 'Chamar um adulto',
  paraOAdulto,
  gatilho,
  grande,
  cheio,
  className,
}: {
  rotulo?: string
  /** A página que só o adulto abre (a assinatura), em outra aba. */
  paraOAdulto?: string
  /** Um botão próprio no lugar do marinho (a tecla do número secreto, o bloco de uma ferramenta). */
  gatilho?: (abrir: () => void) => ReactNode
  grande?: boolean
  cheio?: boolean
  className?: string
}) {
  const faixa = useFaixa()
  const [aberta, setAberta] = useState(false)
  if (faixa && desde(faixa, 'arquiteto')) return null
  const abrir = () => setAberta(true)
  return (
    <>
      {gatilho ? (
        gatilho(abrir)
      ) : (
        <Botao papel="adulto" grande={grande} cheio={cheio} className={className} onClick={abrir}>
          {rotulo}
        </Botao>
      )}
      {aberta ? (
        <Chamando faixa={faixa} paraOAdulto={paraOAdulto} onFechar={() => setAberta(false)} />
      ) : null}
    </>
  )
}
