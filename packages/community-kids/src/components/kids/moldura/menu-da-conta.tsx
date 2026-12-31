'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  BotaoDeAbertura,
  desde,
  ItemDoMenu,
  MenuAberto,
  passo,
} from '@sistemazero/member-shell/components/kids'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import {
  Award,
  CircleUserRound,
  DoorOpen,
  ExternalLink,
  Shield,
  Smartphone,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { linhasDoPerfil, rankingShownFor } from '@/lib/gamification-label'
import { endRenovationVisits } from '@/lib/platform-renovation-visit'
import { leaveStudy, studyRequest } from '@/lib/study-access-client'
import type { GamificationMeView, SessionUserWithAvatar } from '@/lib/types'
import { getUserDisplayName } from '@/lib/user-display'
import { AvatarWithAura } from '../avatar-with-aura'
import {
  EncerrarSuporte,
  EsquecerAparelho,
  JanelaDaConta,
  NaoDeuParaSair,
  QuerSair,
  SoParaAdultos,
} from './janelas-da-conta'
import { PosicaoDoMenu } from './posicao-do-menu'
import { useFechaAoSumir } from './use-menu-da-pagina'

export interface ContaDoMenu {
  user: SessionUserWithAvatar
  /** Best-effort: `null` só tira os números. */
  gamification: GamificationMeView | null
  /** A foto do personagem 3D. Sem ela, a inicial do nome. */
  foto?: string | null
  /** A Minha família do Sistema Zero Família, em outra aba: ele pede o login do responsável. */
  familiaHref: string
  /** O nome da faixa, que o admin pode trocar. */
  faixaNome?: string | null
  faixa: AgeBand | null
}

/** O rosto de quem está usando: o personagem da criança ou, na sessão da conta, o do adulto. */
function Rosto({
  user,
  foto,
  className,
}: Pick<ContaDoMenu, 'user' | 'foto'> & { className: string }) {
  return (
    // O nome já está escrito ao lado.
    <span aria-hidden className="contents">
      {user.activeProfile ? (
        <AvatarWithAura photoUrl={foto} name={user.firstName} className={className} />
      ) : (
        <UserAvatar
          avatarUrl={user.avatarUrl}
          firstName={user.firstName}
          lastName={user.lastName}
          email={user.email}
          tone="menu"
          className={className}
        />
      )}
    </span>
  )
}

type Aberta = 'menu' | 'adultos' | 'sair' | 'esquecer' | 'suporte' | 'nao-saiu'

/**
 * O rosto que abre a conta: o cartão no pé do menu ou o quadrado no alto do celular. Dentro, só
 * troca de perfil, o espaço da criança, a área da família e a saída. Compras nunca aparecem aqui
 * (são do responsável).
 *
 * Na Faísca é uma janela com três escolhas, e o que é do adulto fica atrás de "Só para adultos". Até
 * o Construtor, "Sair" pergunta antes; do Inventor em diante, sai no primeiro toque.
 */
export function MenuDaConta({
  no,
  user,
  gamification,
  foto = null,
  familiaHref,
  faixaNome = null,
  faixa,
}: ContaDoMenu & { no: 'menu' | 'topo' }) {
  const [aberta, setAberta] = useState<Aberta | null>(null)
  const [saindo, setSaindo] = useState(false)
  const esquecendo = useRef(false)
  const lugar = useRef<HTMLDivElement>(null)
  const fechar = useCallback(() => setAberta(null), [])
  useFechaAoSumir(lugar, aberta !== null, fechar)

  // O suporte vê a conta da família por fora: encerra a própria sessão e não mexe no aparelho.
  const suporte = Boolean(user.act)
  const nome = user.activeProfile
    ? user.firstName || 'Criador(a)'
    : getUserDisplayName(user.firstName, user.lastName, user.email)
  const linhas = user.activeProfile ? linhasDoPerfil(gamification, faixaNome) : []

  async function sair(esquecer = false) {
    esquecendo.current = esquecer
    setSaindo(true)
    try {
      if (suporte) {
        endRenovationVisits()
        await studyRequest('/api/auth/logout', {})
        window.location.replace('/login')
      } else await leaveStudy('/login', esquecer ? user.id : undefined)
    } catch {
      setSaindo(false)
      setAberta('nao-saiu')
    }
  }
  function pedirSaida() {
    if (suporte) setAberta('suporte')
    else if (faixa && !desde(faixa, 'inventor')) setAberta('sair')
    else void sair()
  }

  const janelas: Record<Aberta, () => ReactNode> = {
    menu: () =>
      faixa === 'faisca' ? (
        <JanelaDaConta
          nome={nome}
          rosto={<Rosto user={user} foto={foto} className="size-28" />}
          onFechar={fechar}
          onSair={pedirSaida}
          onAdultos={suporte ? undefined : () => setAberta('adultos')}
        />
      ) : (
        <MenuAberto
          lugar={no === 'menu' ? 'lado' : 'alto'}
          figura={
            <Rosto
              user={user}
              foto={foto}
              className={
                (faixa &&
                  passo(faixa, {
                    explorador: 'size-18',
                    construtor: 'size-16',
                    arquiteto: 'size-14',
                  })) ||
                'size-16'
              }
            />
          }
          titulo={nome}
          frase={
            faixa === 'explorador' ? (
              faixaNome && <p>{faixaNome}</p>
            ) : linhas.length ? (
              <span className="kz-menu__resumo">
                {linhas[0]}
                <br />
                {linhas[1] ??
                  (gamification && !suporte && rankingShownFor(gamification) ? (
                    <PosicaoDoMenu key={user.id} />
                  ) : (
                    <span aria-hidden>&nbsp;</span>
                  ))}
              </span>
            ) : null
          }
          onFechar={fechar}
        >
          <ItemDoMenu
            como={Link}
            href="/perfil"
            prefetch={false}
            onClick={fechar}
            icone={CircleUserRound}
            cor="laranja"
          >
            {faixa === 'explorador' ? 'Meu espaço' : 'Meu perfil'}
          </ItemDoMenu>
          {faixa === 'explorador' ? null : (
            <ItemDoMenu
              como={Link}
              href="/certificados"
              prefetch={false}
              onClick={fechar}
              icone={Award}
              cor="roxo"
            >
              Meus certificados
            </ItemDoMenu>
          )}
          <ItemDoMenu
            como={Link}
            href="/perfis"
            prefetch={false}
            onClick={fechar}
            icone={Users}
            cor="azul"
          >
            Trocar de perfil
          </ItemDoMenu>
          {suporte ? null : (
            <ItemDoMenu
              href={familiaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={fechar}
              icone={Shield}
              cor="verde"
              lado={<ExternalLink aria-hidden />}
            >
              Área da família
              <span className="sr-only"> (abre em outra aba)</span>
            </ItemDoMenu>
          )}
          <hr className="kz-menu__risco" />
          {suporte ? null : (
            <ItemDoMenu
              como="button"
              disabled={saindo}
              onClick={() => setAberta('esquecer')}
              icone={Smartphone}
              cor="cinza"
            >
              Esquecer este aparelho
            </ItemDoMenu>
          )}
          <ItemDoMenu
            como="button"
            disabled={saindo}
            onClick={pedirSaida}
            icone={DoorOpen}
            cor="cinza"
          >
            {saindo ? 'Saindo' : 'Sair'}
          </ItemDoMenu>
        </MenuAberto>
      ),
    adultos: () => (
      <SoParaAdultos
        faixa={faixa}
        familiaHref={familiaHref}
        onFechar={fechar}
        onEsquecer={() => setAberta('esquecer')}
      />
    ),
    sair: () => (
      <QuerSair faixa={faixa} saindo={saindo} onFechar={fechar} onSair={() => void sair()} />
    ),
    esquecer: () => (
      <EsquecerAparelho
        faixa={faixa}
        saindo={saindo}
        onFechar={fechar}
        onEsquecer={() => void sair(true)}
      />
    ),
    suporte: () => (
      <EncerrarSuporte saindo={saindo} onFechar={fechar} onEncerrar={() => void sair()} />
    ),
    'nao-saiu': () => (
      <NaoDeuParaSair
        faixa={faixa}
        saindo={saindo}
        onFechar={fechar}
        onTentar={() => void sair(esquecendo.current)}
      />
    ),
  }

  const gatilho = {
    'aria-haspopup': 'dialog',
    'aria-expanded': aberta === 'menu',
    onAbrir: () => setAberta('menu'),
  } as const
  return (
    <div ref={lugar} className="shrink-0">
      {no === 'menu' ? (
        <ItemDoMenu
          {...gatilho}
          como={BotaoDeAbertura}
          className="kz-menu__item--pessoa"
          figura={
            <Rosto user={user} foto={foto} className="size-[calc(var(--fx-ladrilho)*1.05)]" />
          }
        >
          <span className="sr-only">Menu da conta, </span>
          {nome}
          {faixaNome || linhas[0] ? <small>{faixaNome ?? linhas[0]}</small> : null}
        </ItemDoMenu>
      ) : (
        <BotaoDeAbertura
          {...gatilho}
          aria-label={`Menu da conta, ${nome}`}
          className="flex rounded-full"
        >
          <Rosto
            user={user}
            foto={foto}
            className={faixa === 'faisca' ? 'size-11 sm:max-lg:size-13' : 'size-11'}
          />
        </BotaoDeAbertura>
      )}
      {/* No `<body>`: dentro do menu, a janela sumiria junto com ele quando o tablet gira. */}
      {aberta ? createPortal(janelas[aberta](), document.body) : null}
    </div>
  )
}
