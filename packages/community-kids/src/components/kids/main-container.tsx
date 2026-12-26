'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { isEmbeddedAppPath } from '@/lib/embedded-app-path'
import { isLessonPath, isLiveRoomPath } from '@/lib/lesson-path'
import { useFocusMode } from './focus-mode'
import { menuDoLadoDesde } from './moldura/use-menu-da-pagina'

/** Com a aula ou uma criação aberta, a barra do celular sai: nada aqui dentro reserva o lugar dela. */
const SEM_BARRA = '[--kids-barra:0px] [--sz-lesson-tabs-height:0px]'

/**
 * Container do conteúdo da área do aluno. TRÊS regimes:
 *  - **Apps de criação** (`isEmbeddedAppPath`: Estúdio, Pensa, Pinta, Molda e o configurador
 *    de avatar): largura E altura totais (`flex flex-col` para o editor preencher via
 *    `flex-1`), de BORDA A BORDA — a alça do menu vive no shell; o selo da nuvem, na barra do app.
 *    ⚠️ Esta lista é "a altura é travada", NÃO "o menu começa recolhido": a régua do foco é o
 *    `isFocusRoutePath`, que inclui telas que ROLAM (o Quarto).
 *  - **Página de aula** (`/cursos/.../aulas/...`): o conteúdo (vídeo, livro 3D,
 *    imagens) dividia espaço com o card de aulas à direita e ficava apertado num
 *    `max-w-5xl` — aqui ganha a largura inteira, com o padding de sempre.
 *  - **Página em FAIXAS** (o resto, 09/2026): largura total e ZERO padding, porque
 *    quem centraliza e espaça agora é a `KidsBand` de cada seção. É o regime PADRÃO
 *    da área da criança desde o redesenho.
 *
 * ⚠️ Quem limita a largura e dá a margem (`--fx-margem`, a da faixa) é a `KidsBand`: a cor
 * vai até a borda e o texto não. Uma página sem `KidsBand` fica com o conteúdo colado na borda.
 */
export function MainContainer({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? ''
  const { galleryNav } = useFocusMode()
  // Pensa e Pinta seguem a régua do Estúdio: app embarcado quer largura E altura
  // totais (kanban/Modo Missão no Pensa; canvas + painéis de animação no Pinta).
  if (isEmbeddedAppPath(pathname)) {
    // App embarcado = altura TRAVADA na viewport (rolagem só nas áreas internas
    // do app, nunca na janela). No mobile NÃO há sidebar para "fixar" a altura e a
    // raiz do `(app)` é `min-h-screen` (cresce) → sem uma altura explícita o app
    // empurraria a página inteira. Na galeria, `--kids-topo` desconta o alto do celular
    // e o `--kids-barra` já reserva a barra de baixo (fixed). Com a criação aberta os dois
    // saem no celular, e a altura é a da tela inteira.
    //
    // ⚠️ No DESKTOP a altura também é EXPLÍCITA (`md:h-dvh md:flex-none`, 26/08).
    // O `md:h-auto md:flex-1` antigo apostava que "a sidebar h-screen já trava a
    // linha" — MEDIDO FALSO quando o conteúdo DÁ altura (a galeria do Pinta com
    // muitos desenhos): o <main> crescia com o conteúdo (2204px medidos), a
    // JANELA rolava e o rolável interno do app nunca rolava — o sticky da barra
    // de seleção ficava preso no fim do conteúdo, fora da tela. Os editores
    // nunca expuseram isso porque só TOMAM altura (h-full). Com o banner de
    // impersonação a página rola a altura do banner — como no mobile, onde o
    // banner TAMPOUCO é descontado (a top bar, essa sim, é descontada no calc).
    //
    // ⚠️ O `md:min-h-[34rem]` casa com o piso `min-h-[34rem]` dos frames
    // (`embedded-app-loading.tsx`) + ZERO de padding (full review 26/08 pedia o
    // par; 07/09 o padding saiu): sem ele, uma janela desktop mais BAIXA que
    // ~544px (snap de meia tela, zoom 175-200%) fazia o piso do frame estourar
    // contra o `overflow-hidden` e o PÉ do app — a barra de seleção do Pinta —
    // ficava CLIPADO sem nenhum caminho de rolagem (medido: 2px visíveis a
    // 500px). Com o min-height, a página volta a rolar SÓ o necessário abaixo
    // desse limiar; acima dele, nada muda.
    //
    // ⭐ BORDA A BORDA (07/09/2026): sem padding lateral/superior nem a calha do
    // puxador. A alça do menu é irmã da sidebar no shell, sem calha permanente;
    // o selo "Guardado na sua conta" mora na barra de cada ferramenta (contrato
    // `hostChrome`, ver `use-host-chrome.tsx`) — o app mantém a largura e altura no
    // desktop. A reserva da barra no celular fica: ela é `fixed` por cima. Os fundos
    // do app e das ferramentas são os MESMOS primitivos, então não há emenda.
    //
    // O Molda segue o mesmo regime; a calha antiga do puxador não volta.
    // A galeria de uma ferramenta segue com o menu: no tablet em pé ficam o alto e a barra de baixo
    // (até 1024px), então a altura vai até o `lg`.
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className={
          galleryNav
            ? 'flex h-[calc(100dvh-var(--kids-topo))] min-h-0 w-full flex-col overflow-hidden pb-(--kids-barra) md:min-h-[34rem] lg:h-dvh lg:flex-none'
            : `flex h-dvh min-h-0 w-full flex-none flex-col overflow-hidden md:min-h-[34rem] ${SEM_BARRA}`
        }
      >
        {children}
      </main>
    )
  }
  // O Quarto rola a página, mas também fica sem a barra do celular.
  const fazendo = menuDoLadoDesde(pathname, galleryNav) === 'md'
  // A aula guarda o padding (não virou faixas) e o fundo azul-claro liso das
  // telas-modelo de 11/09/2026: a textura de pontinhos (`kids-field`) saiu com o resto
  // da decoração de fundo.
  // A sala da oficina ao vivo é a aula com a transmissão: o mesmo regime (14/10/2026).
  const onLesson = isLessonPath(pathname)
  if (onLesson || isLiveRoomPath(pathname)) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        // `kids-aula`: gancho da PELE da aula (fundo azul-claro + cartas brancas
        // por cima). A aula é do member-shell, compartilhada com a comunidade
        // adulta, então tudo o que é kids ali entra por CSS a partir daqui.
        // A sala põe a margem da faixa por dentro (`LiveRoomClient`), onde a faixa já é conhecida.
        className={`kids-aula w-full flex-1 pt-3 pb-16 md:pt-8 md:pb-32 ${SEM_BARRA} ${
          onLesson
            ? 'px-4 md:px-(--kids-lesson-gutter) md:[--kids-lesson-gutter:2.5rem] lg:[--kids-lesson-gutter:2.75rem]'
            : ''
        }`}
        // `data-sz-pagina`: tela da plataforma (não um editor), onde vale a pele da faixa.
        data-sz-pagina=""
      >
        {children}
      </main>
    )
  }
  return (
    <main
      id="main-content"
      tabIndex={-1}
      data-sz-pagina=""
      // `--kids-barra`: a barra do celular é `fixed` por cima do conteúdo (0 no computador).
      // `flex-col`: a última `KidsBand` cresce (`last:grow`) até o pé da janela, então
      // página curta termina na cor da última faixa, e não numa tira do fundo.
      className={cn('flex w-full flex-1 flex-col pb-(--kids-barra)', fazendo && SEM_BARRA)}
    >
      {children}
    </main>
  )
}
