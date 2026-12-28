'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  desde,
  Janela,
  Ladrilho,
  Linha,
  Lista,
} from '@sistemazero/member-shell/components/kids'
import { CircleUserRound, DoorOpen, House, Smartphone, Users } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Familia } from './familia'

type Pergunta = { faixa: AgeBand | null; saindo: boolean; onFechar: () => void }

/** O principal é sempre ficar; a saída é a outra escolha. */
function FicarOuSair({
  saindo,
  sair,
  icone = DoorOpen,
  onFechar,
  onSair,
}: {
  saindo: boolean
  sair: string
  icone?: typeof DoorOpen
  onFechar: () => void
  onSair: () => void
}) {
  return (
    <>
      <Botao papel="seguir" disabled={saindo} onClick={onFechar}>
        Continuar aqui
      </Botao>
      <Botao papel="outro" icone={icone} ocupado={saindo && 'Saindo'} onClick={onSair}>
        {sair}
      </Botao>
    </>
  )
}

/** A conta da Faísca: três escolhas de tocar, e o que é do adulto fica separado. */
export function JanelaDaConta({
  nome,
  rosto,
  onFechar,
  onSair,
  onAdultos,
}: {
  nome: string
  rosto: ReactNode
  onFechar: () => void
  onSair: () => void
  onAdultos?: () => void
}) {
  return (
    <Janela
      className="kz-janela--conta"
      titulo={nome}
      simbolo={rosto}
      aEsquerda
      ouvir={['Meu espaço.', 'Trocar de criança.', 'Sair.']}
      onFechar={onFechar}
    >
      <Lista>
        <Linha
          como={Link}
          href="/perfil"
          prefetch={false}
          onClick={onFechar}
          icone={CircleUserRound}
          cor="laranja"
          nome="Meu espaço"
        />
        <Linha
          como={Link}
          href="/perfis"
          prefetch={false}
          onClick={onFechar}
          icone={Users}
          cor="azul"
          nome="Trocar de criança"
        />
        <Linha como="button" onClick={onSair} icone={DoorOpen} cor="cinza" nome="Sair" />
      </Lista>
      {onAdultos ? (
        <div className="kz-conta__adultos">
          <Botao papel="adulto" cheio onClick={onAdultos}>
            Só para adultos
          </Botao>
        </div>
      ) : null}
    </Janela>
  )
}

export function SoParaAdultos({
  faixa,
  familiaHref,
  onFechar,
  onEsquecer,
}: {
  faixa: AgeBand | null
  familiaHref: string
  onFechar: () => void
  onEsquecer: () => void
}) {
  return (
    <Janela
      titulo="Só para adultos"
      figura={<Familia arte="adulto" faixa={faixa} />}
      ouvir={['Só para adultos.']}
      onFechar={onFechar}
    >
      <Lista>
        <Linha
          como="a"
          href={familiaHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onFechar}
          icone={House}
          cor="noite"
          nome="Abrir o Sistema Zero Família"
        />
        <Linha
          como="button"
          onClick={onEsquecer}
          icone={Smartphone}
          cor="noite"
          nome="Esquecer este aparelho"
        />
      </Lista>
    </Janela>
  )
}

export function QuerSair({ faixa, saindo, onFechar, onSair }: Pergunta & { onSair: () => void }) {
  const titulo = 'Quer sair agora?'
  const frase =
    faixa && desde(faixa, 'construtor')
      ? 'Tudo o que você fez fica guardado.'
      : 'Tudo fica guardado para você.'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      pose="speaking"
      ouvir={[titulo, frase]}
      presa={saindo}
      onFechar={onFechar}
      acoes={<FicarOuSair saindo={saindo} sair="Sair" onFechar={onFechar} onSair={onSair} />}
    />
  )
}

/** Quem lê: na Faísca, o adulto (só se chega por "Só para adultos"); nas outras, a própria criança. */
function oQueAcontece(faixa: AgeBand | null): string {
  if (faixa === 'faisca')
    return 'Para entrar de novo, a criança vai precisar do código da família. Nada do que ela fez some.'
  if (faixa === 'explorador')
    return 'Para entrar de novo, você vai precisar de um código da sua família. Nada do que você fez some.'
  return 'Só o seu perfil perde o acesso neste navegador. Para voltar, peça outro código a um responsável. Seu progresso fica guardado.'
}

export function EsquecerAparelho({
  faixa,
  saindo,
  onFechar,
  onEsquecer,
}: Pergunta & { onEsquecer: () => void }) {
  const titulo = 'Esquecer este aparelho?'
  const frase = oQueAcontece(faixa)
  const curto = faixa === 'faisca' || faixa === 'explorador'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      figura={
        faixa && desde(faixa, 'arquiteto') ? undefined : (
          <Ladrilho icone={Smartphone} cor="noite" className="kz-ladrilho--grande" />
        )
      }
      ouvir={[titulo, frase]}
      presa={saindo}
      onFechar={onFechar}
      acoes={
        <FicarOuSair
          saindo={saindo}
          sair={curto ? 'Esquecer' : 'Esquecer este aparelho'}
          icone={Smartphone}
          onFechar={onFechar}
          onSair={onEsquecer}
        />
      }
    />
  )
}

/** Só a equipe de suporte vê: encerra a sessão dela, sem mexer nos acessos da família. */
export function EncerrarSuporte({
  saindo,
  onFechar,
  onEncerrar,
}: Omit<Pergunta, 'faixa'> & { onEncerrar: () => void }) {
  return (
    <Janela
      titulo="Encerrar sessão de suporte?"
      frase="Os acessos da família neste aparelho continuam como estavam."
      ouvir={null}
      presa={saindo}
      onFechar={onFechar}
      acoes={
        <FicarOuSair
          saindo={saindo}
          sair="Encerrar suporte"
          onFechar={onFechar}
          onSair={onEncerrar}
        />
      }
    />
  )
}

export function NaoDeuParaSair({
  faixa,
  saindo,
  onFechar,
  onTentar,
}: Pergunta & { onTentar: () => void }) {
  const titulo = 'Não deu para sair agora'
  const frase = faixa === 'faisca' ? 'Pode ser a internet.' : 'Confira a internet e tente de novo.'
  return (
    <Janela
      alerta
      titulo={titulo}
      frase={frase}
      pose="thinking"
      ouvir={[`${titulo}.`, frase]}
      presa={saindo}
      onFechar={onFechar}
      acoes={
        <>
          <Botao papel="denovo" ocupado={saindo && 'Saindo'} onClick={onTentar}>
            Tentar de novo
          </Botao>
          <Botao papel="outro" disabled={saindo} onClick={onFechar}>
            Continuar aqui
          </Botao>
        </>
      }
    />
  )
}
