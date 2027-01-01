'use client'

import { Lock } from 'lucide-react'
import Link from 'next/link'
import { RecursoFechado } from '@/components/familia/estados/recurso-fechado'
import { FERRAMENTA } from '@/lib/criar'
import { packageLockHref } from '@/lib/package-lock'
import { CREATIVE_TOOLS, type CreativeToolKey, type ToolLock } from '@/lib/tool-lock'

/** O recado de quem chegou a uma ferramenta fechada, pelo motivo. */
function lockedCopy(name: string, lock: ToolLock | null | undefined) {
  if (lock?.reason === 'plan') {
    return `O uso livre do ${name} faz parte da assinatura. Você pode continuar estudando os cursos que já tem em Aprender.`
  }
  if (lock?.reason === 'band')
    return `O ${name} está indisponível para o seu perfil. Se precisar de ajuda, fale com a equipe.`
  if (lock?.reason === 'no-blocks')
    return `Você ainda precisa liberar blocos para usar o ${name}. Confira as atividades de programação disponíveis em Aprender.`
  return 'Esta ferramenta ainda não está liberada para sua conta. Consulte seus cursos ou fale com a equipe.'
}

/** As que abrem para qualquer conta: aqui só chegam no modo de consulta. */
type FerramentaAberta = 'sonora' | 'meu-computador'

/** A cor da arte de cada ferramenta: a mesma da faixa do cartão em Criar. */
const TOOL_COLORS: Record<CreativeToolKey | FerramentaAberta, string> = {
  estudio: 'var(--sz-community-blue)',
  'estudio-pro': 'var(--sz-community-blue)',
  pinta: 'var(--sz-community-pink)',
  molda: 'var(--sz-community-orange)',
  pensa: 'var(--sz-community-purple)',
  sonora: FERRAMENTA.sonora.cor,
  'meu-computador': FERRAMENTA['meu-computador'].cor,
}

/**
 * A tela de quem chega a uma ferramenta fechada (Estúdio à noite, 25/10/2026): o palco com o
 * recado à esquerda (o motivo, o próximo passo e a volta para Criar) e a arte da ferramenta com o
 * cadeado à direita. ⚠️ As rotas das ferramentas são de tela cheia (`data-embedded`, base de 16 px);
 * o `data-sz-tool-notice` devolve a letra de 18 px da comunidade só a esta tela (`globals.css`).
 */
export function ToolNotice({
  tool,
  lock,
  unavailable = false,
  readOnly = false,
}: {
  tool: CreativeToolKey | FerramentaAberta
  /** O motivo do cadeado (`toolLock`); sem ele, o recado genérico. */
  lock?: ToolLock | null
  unavailable?: boolean
  readOnly?: boolean
}) {
  const aberta = tool === 'sonora' || tool === 'meu-computador'
  const name = aberta ? FERRAMENTA[tool].nome : CREATIVE_TOOLS[tool].name
  const locked = !unavailable && !readOnly
  const color = TOOL_COLORS[tool]
  return (
    <section
      data-sz-tool-notice
      aria-labelledby="ferramenta-titulo"
      className="sz-palco flex min-h-full w-full flex-1 items-center overflow-y-auto"
    >
      <div className="sz-page grid w-full items-center gap-10 py-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-5">
          <span className="sz-kicker">
            {unavailable ? 'Ferramenta' : readOnly ? 'Modo de consulta' : 'Ferramenta fechada'}
          </span>
          <h1 id="ferramenta-titulo" className="sz-h1">
            {name}
          </h1>
          {!aberta && locked && lock?.reason === 'plan' ? (
            // Mesa da família, lote 7: o "recurso fechado" da prancha Estados (o pacote com o
            // preço do Core, "Ver o pacote" e a volta). A página inteira do pacote segue em /pacote.
            <RecursoFechado
              nivel={2}
              titulo="Crie seus próprios projetos com a assinatura"
              texto={lockedCopy(name, lock)}
              pacoteHref={packageLockHref({ kind: 'tool', tool })}
              voltarHref="/criar"
              voltarRotulo="Voltar para Criar"
              className="max-w-xl"
            />
          ) : (
            <>
              <p className="sz-lead m-0">
                {unavailable
                  ? 'Não foi possível conferir seu acesso agora. Atualize a página para tentar novamente.'
                  : readOnly
                    ? 'A sessão de suporte está em modo de consulta. A edição livre está disponível na sessão do aluno.'
                    : lockedCopy(name, lock)}
              </p>
              <div className="flex flex-wrap gap-3">
                {unavailable ? (
                  <button type="button" onClick={() => window.location.reload()} className="sz-btn">
                    Tentar novamente
                  </button>
                ) : null}
                <Link href="/criar" prefetch={false} className="sz-btn-outline">
                  Voltar para Criar
                </Link>
              </div>
            </>
          )}
          <Link
            href="/aprender"
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center"
          >
            Ver os cursos
          </Link>
        </div>
        <div
          aria-hidden="true"
          className="relative hidden aspect-[16/10] items-center justify-center overflow-hidden rounded-[1.2rem] md:flex"
          style={{
            background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 55%, var(--dourado)))`,
          }}
        >
          <span className="font-(family-name:--font-rotulo) text-[2.6rem] text-white uppercase leading-none tracking-[0.12em] [text-shadow:4px_4px_0_rgb(0_0_0/0.35)]">
            {name}
          </span>
          {locked ? (
            <span className="absolute top-4 right-4 inline-flex size-14 items-center justify-center rounded-2xl bg-black/45 text-white">
              <Lock className="size-7" />
            </span>
          ) : null}
        </div>
      </div>
    </section>
  )
}
