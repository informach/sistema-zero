'use client'

import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import {
  Award,
  Check,
  ExternalLink,
  LogOut,
  type LucideIcon,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  User,
  Users,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import { profileMenuSubtitle } from '@/lib/gamification-label'
import { endRenovationVisits } from '@/lib/platform-renovation-visit'
import { leaveStudy, studyRequest } from '@/lib/study-access-client'
import type { GamificationMeView, SessionUserWithAvatar } from '@/lib/types'
import { getUserDisplayName } from '@/lib/user-display'
import { AvatarWithAura } from './avatar-with-aura'
import { JanelaDoExplorador } from './explorador/janela'
import { Ladrilho } from './explorador/pagina'
import { corDa, type FaiscaParte } from './faisca/faisca-parts'
import { useFaixaDosEstados } from './faixa/estados-da-faixa-kids'
import { KidsMascot } from './mascot'

/**
 * As iniciais do responsável (sessão da CONTA, sem foto) no `UserAvatar` do member-shell são
 * tinta escura sobre a ação a 15%, e sumiam na âncora escura. As classes do componente vêm
 * DEPOIS do `className`, então quem vence é o seletor de filho, aplicado só onde ele pousa no
 * escuro (o cabeçalho do menu suspenso, branco, continua como é).
 */
const AVATAR_SOBRE_O_ESCURO = '[&>span]:bg-primary [&>span]:text-primary-foreground'

/**
 * Menu do avatar: cabeçalho com foto + nome + colocação no ranking/XP (NÃO o
 * e-mail dos pais — decisão 06/2026), itens Trocar de perfil, Meu perfil, Área dos pais e
 * Sair (o "Mudar tema" saiu em 17/09/2026: a cor é escolhida no perfil, num lugar só).
 * "Área dos pais" abre o Sistema Zero Família numa aba nova (07/12/2026): a criança continua no
 * Kids, e o Família pede o login do responsável (outra sessão, outro app). "Sair" mantém o navegador autorizado. SEM
 * "Compras" (decisão da v1 kids: a compra é do RESPONSÁVEL — histórico financeiro
 * não aparece na área da criança). Dropdown custom.
 *
 * Duas roupas do MESMO botão, as duas sobre a âncora escura do Pen:
 *  - `avatar` (top bar do celular): só o círculo, abre para baixo;
 *  - `card` (rodapé do menu, telas-modelo de 11/09/2026): o cartão INTEIRO, em branco a
 *    8%, é o botão, com o avatar, o nome e a faixa (trilhas por faixa, U1), e o menu abre
 *    para cima, na largura do cartão.
 */
export function UserMenu({
  user,
  gamification = null,
  avatarPhotoUrl = null,
  direction = 'down',
  variant = 'avatar',
  parentAreaHref = '/login/responsavel',
  bandLabel = null,
}: {
  user: SessionUserWithAvatar
  gamification?: GamificationMeView | null
  /** Foto (snapshot) do avatar 3D do perfil. Em sessão de perfil mostra sempre o KidsAvatar
   *  (foto OU a inicial); na conta cai na foto/iniciais do responsável. */
  avatarPhotoUrl?: string | null
  direction?: 'up' | 'down'
  variant?: 'avatar' | 'card'
  /**
   * A "Área dos pais": a Minha família do Sistema Zero Família (endereço absoluto lido no servidor;
   * sem login, o Família pede antes). Sem a origem, `/login/responsavel`, que explica onde fica.
   */
  parentAreaHref?: string
  /** Trilhas por faixa (U1): o nome da faixa da criança, embaixo do nome (no lugar do posto). */
  bandLabel?: string | null
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  // O Explorador diz a falha numa janela, com o "Tentar de novo" (24/12/2026).
  const [naoSaiu, setNaoSaiu] = useState<{ forget: boolean } | null>(null)
  // O menu mora fora do `PlatformSupports`: a faixa vem da raiz da página.
  const explorador = useFaixaDosEstados() === 'explorador' && !user.act
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function leave(destination: string, forget = false) {
    setBusy(true)
    try {
      endRenovationVisits()
      if (user.act) {
        await studyRequest('/api/auth/logout', {})
        window.location.replace('/login')
        return
      }
      await leaveStudy(destination, forget ? user.id : undefined)
    } catch {
      setBusy(false)
      if (explorador) {
        setConfirmLogout(false)
        setNaoSaiu({ forget })
      } else toast.error('Não foi possível sair agora. Confira a conexão e tente novamente.')
    }
  }

  // Padrão ⇄ Pink. O ícone é um só, então não precisa esperar a hidratação (o Sol/Lua de antes
  // dependia do tema guardado e só aparecia depois de montar).
  const itemClass =
    'flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted'

  // Em sessão de PERFIL o `user` já chega com a identidade da CRIANÇA (o layout
  // troca nome/foto pelo perfil ativo). O subtítulo mostra ranking/XP (não o e-mail).
  const isProfile = Boolean(user.activeProfile)
  const subtitle = profileMenuSubtitle(gamification, isProfile)
  const displayName = user.firstName || 'Criador(a)'
  const card = variant === 'card'

  const avatar = (size: 'sm' | 'md') =>
    isProfile ? (
      <AvatarWithAura photoUrl={avatarPhotoUrl} name={displayName} size={size} />
    ) : (
      <UserAvatar
        avatarUrl={user.avatarUrl}
        firstName={user.firstName}
        lastName={user.lastName}
        email={user.email}
        size={size === 'sm' ? 'sm' : 'lg'}
      />
    )

  return (
    <div className={cn('relative', card && 'w-full')} ref={ref}>
      {card ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          // O cartão do rodapé do menu escuro do Pen: branco a 8%, nome em branco e a faixa
          // no cinza do menu.
          className="flex h-16 w-full items-center gap-3 rounded-2xl bg-(--menu-vidro) px-3 text-left text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
        >
          {/* O nome falado é o que está escrito no cartão, com o papel do botão antes:
              "Menu da conta, Lipe, Construtor(a)". */}
          <span className="sr-only">Menu da conta, </span>
          <span className={cn('shrink-0', !isProfile && AVATAR_SOBRE_O_ESCURO)}>
            {isProfile ? (
              <AvatarWithAura
                photoUrl={avatarPhotoUrl}
                name={displayName}
                size="sm"
                className="size-10"
              />
            ) : (
              avatar('sm')
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-extrabold text-[0.9375rem] leading-tight">
              {displayName}
            </span>
            {isProfile && bandLabel ? (
              <span className="mt-0.5 block truncate text-(--menu-icone) text-[0.8125rem]">
                {bandLabel}
              </span>
            ) : subtitle ? (
              <span className="mt-0.5 block truncate text-(--menu-icone) text-[0.8125rem]">
                {subtitle}
              </span>
            ) : null}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'rounded-full transition-opacity hover:opacity-85',
            !isProfile && AVATAR_SOBRE_O_ESCURO,
          )}
          aria-label="Conta"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {avatar('sm')}
        </button>
      )}
      {open && explorador ? (
        <MenuDoExplorador
          nome={displayName}
          faixa={bandLabel}
          avatar={avatar('md')}
          parentAreaHref={parentAreaHref}
          busy={busy}
          className={cn(
            card ? 'bottom-0 left-full ml-7' : 'right-0 mt-2',
            !card && direction === 'up' && 'bottom-full left-0 mb-2',
          )}
          onClose={() => setOpen(false)}
          onSair={() => void leave('/login')}
          onEsquecer={() => setConfirmLogout(true)}
        />
      ) : null}
      {confirmLogout && explorador ? (
        <JanelaDoExplorador
          titulo="Esquecer este aparelho?"
          texto="Para entrar de novo, você vai precisar de um código da sua família. Nada do que você fez some."
          arte={<Ladrilho icone={Smartphone} cor="#46536e" className="size-20" />}
          onClose={() => setConfirmLogout(false)}
          acoes={(fechar) => (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={fechar}
                className="fx-botao fx-botao--ex flex-1"
                style={corDa('inicio')}
              >
                <Check className="size-6" strokeWidth={3} aria-hidden />
                Continuar aqui
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void leave('/login', true)}
                className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
              >
                <LogOut className="size-6" aria-hidden />
                {busy ? 'Saindo…' : 'Esquecer'}
              </button>
            </>
          )}
        />
      ) : null}
      {naoSaiu ? (
        <JanelaDoExplorador
          alerta
          titulo="Não deu para sair agora."
          texto="Confira a internet e tente de novo."
          arte={<KidsMascot expression="thinking" className="size-24" />}
          onClose={() => setNaoSaiu(null)}
          acoes={(fechar) => (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void leave('/login', naoSaiu.forget)}
                className="fx-botao fx-botao--ex flex-1"
                style={corDa('inicio')}
              >
                <RefreshCw className="size-6" strokeWidth={2.75} aria-hidden />
                {busy ? 'Saindo…' : 'Tentar de novo'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={fechar}
                className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
              >
                Continuar aqui
              </button>
            </>
          )}
        />
      ) : null}
      {open && !explorador ? (
        <div
          className={cn(
            'absolute z-50 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg',
            card ? 'inset-x-0 bottom-full mb-2' : 'w-72',
            !card && (direction === 'up' ? 'bottom-full left-0 mb-2' : 'right-0 mt-2'),
          )}
        >
          {/* Cabeçalho: avatar à esquerda + nome (do perfil ativo, se houver) */}
          <div className="flex items-center gap-3 border-b border-border px-3 py-3">
            {avatar('md')}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-sm">
                {getUserDisplayName(user.firstName, user.lastName, user.email)}
              </p>
              {isProfile && bandLabel ? (
                <p className="mt-1 truncate font-bold text-xs">Faixa {bandLabel}</p>
              ) : null}
              {subtitle ? (
                <p className="mt-1 truncate text-muted-foreground text-xs">{subtitle}</p>
              ) : null}
            </div>
          </div>
          {/* Só a escolha entre crianças; a área dos pais é o atalho separado logo abaixo. */}
          <Link href="/perfis" onClick={() => setOpen(false)} className={itemClass}>
            <Users className="size-4" />
            Trocar de perfil
          </Link>
          <Link href="/perfil" onClick={() => setOpen(false)} className={itemClass}>
            <User className="size-4" />
            Meu perfil
          </Link>
          <Link href="/certificados" onClick={() => setOpen(false)} className={itemClass}>
            <Award className="size-4" aria-hidden /> Meus certificados
          </Link>
          {!user.act ? (
            <a
              href={parentAreaHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <ShieldCheck className="size-4" />
              Área dos pais
              <ExternalLink className="ml-auto size-3.5 text-muted-foreground" aria-hidden />
              <span className="sr-only">(abre em outra aba)</span>
            </a>
          ) : null}
          {/* A cor mora em Meu perfil (logo acima). Dois lugares escrevendo o mesmo estado
              foi como o adulto e o kids divergiram antes. */}
          <div className="border-t border-border" />
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              if (user.act) setConfirmLogout(true)
              else void leave('/login')
            }}
            disabled={busy}
            className={`${itemClass} disabled:opacity-50`}
          >
            <LogOut className="size-4" />
            Sair
          </button>
          {!user.act ? (
            <button
              type="button"
              disabled={busy}
              className={`${itemClass} text-muted-foreground disabled:opacity-50`}
              onClick={() => {
                setOpen(false)
                setConfirmLogout(true)
              }}
            >
              Esquecer este aparelho
            </button>
          ) : null}
        </div>
      ) : null}
      {/* ⚠️ No `<body>`, por portal (10/10/2026): montado aqui dentro, o diálogo herdava o
          empilhamento do menu (barra lateral ou de cima) e ficava POR BAIXO do rodapé fixo da
          aula. Só existe aberto, então nunca vai ao HTML do servidor. */}
      {confirmLogout && !explorador
        ? createPortal(
            <Dialog
              open={confirmLogout}
              onClose={() => {
                if (!busy) setConfirmLogout(false)
              }}
              title={user.act ? 'Encerrar sessão de suporte?' : 'Esquecer este aparelho?'}
              footer={
                // Pílulas de 44px: a criança decide aqui se sai deste aparelho.
                <div className="flex flex-wrap justify-end gap-2 [&_button]:min-h-11 [&_button]:rounded-full [&_button]:px-4">
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setConfirmLogout(false)}
                  >
                    Continuar aqui
                  </Button>
                  <Button disabled={busy} onClick={() => void leave('/login', true)}>
                    {user.act ? 'Encerrar suporte' : 'Esquecer este aparelho'}
                  </Button>
                </div>
              }
            >
              <p>
                {user.act
                  ? 'Os acessos da família neste aparelho continuam como estavam.'
                  : 'Só seu perfil perde o acesso neste navegador. Para voltar, peça outro código ao responsável. Seu progresso fica guardado.'}
              </p>
            </Dialog>,
            document.body,
          )
        : null}
    </div>
  )
}

/**
 * O menu do perfil no Explorador (24/12/2026, prancha MenuPerfil): cinco linhas grandes, cada uma
 * com a figura na cor da área. Os certificados moram em Meu espaço.
 */
function MenuDoExplorador({
  nome,
  faixa,
  avatar,
  parentAreaHref,
  busy,
  className,
  onClose,
  onSair,
  onEsquecer,
}: {
  nome: string
  faixa: string | null
  avatar: ReactNode
  parentAreaHref: string
  busy: boolean
  className?: string
  onClose: () => void
  onSair: () => void
  onEsquecer: () => void
}) {
  const linha =
    'flex min-h-16 w-full items-center gap-4 rounded-[1.25rem] bg-(--sz-ground-alt) px-3.5 text-left font-black text-lg text-(--sz-ink) disabled:opacity-60'
  const figura = (icone: LucideIcon, cor: FaiscaParte | `#${string}`) => (
    <Ladrilho icone={icone} cor={cor} />
  )
  return (
    <div
      className={cn(
        'absolute z-50 flex w-[min(26rem,calc(100vw-1.5rem))] flex-col gap-3 rounded-[1.75rem] bg-white p-5 text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_6px_0_#16213d]',
        className,
      )}
    >
      <div className="flex items-center gap-4 pb-1">
        {avatar}
        <div className="min-w-0 flex-1">
          <p className="sz-display m-0 truncate text-[1.75rem] leading-tight">{nome}</p>
          {faixa ? <p className="m-0 font-bold text-(--sz-ink-muted)">{faixa}</p> : null}
        </div>
        <button
          type="button"
          aria-label="Fechar"
          onClick={onClose}
          className="grid size-13 shrink-0 place-items-center rounded-2xl bg-(--sz-ground-alt)"
        >
          <X className="size-7" strokeWidth={3} aria-hidden />
        </button>
      </div>
      <Link href="/perfil" onClick={onClose} className={linha}>
        {figura(User, 'espaco')}
        Meu espaço
      </Link>
      <Link href="/perfis" onClick={onClose} className={linha}>
        {figura(Users, 'inicio')}
        Trocar de perfil
      </Link>
      <a
        href={parentAreaHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClose}
        className={linha}
      >
        {figura(Shield, 'aprender')}
        Área da família
        <ExternalLink className="ml-auto size-5 text-(--sz-ink-muted)" aria-hidden />
        <span className="sr-only">(abre em outra aba)</span>
      </a>
      <button
        type="button"
        disabled={busy}
        className={linha}
        onClick={() => {
          onClose()
          onEsquecer()
        }}
      >
        {figura(Smartphone, '#46536e')}
        Esquecer este aparelho
      </button>
      <button
        type="button"
        disabled={busy}
        className={linha}
        onClick={() => {
          onClose()
          onSair()
        }}
      >
        {figura(LogOut, '#46536e')}
        Sair
      </button>
    </div>
  )
}
