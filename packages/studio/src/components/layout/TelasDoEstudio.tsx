import {
  Botao,
  Espera,
  type Icone,
  Recado,
  usePecasDoKids,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { ArrowLeft, CodeXml, RotateCw } from 'lucide-react'
import type { JSX, ReactNode } from 'react'

/** O Estúdio inteiro ou uma área dele abrindo, nas peças da plataforma. */
export function EsperaDoEstudio({
  titulo,
  icone,
  jaVista,
}: {
  titulo: string
  icone: Icone
  /** A página já mostrava uma espera: esta entra no lugar dela sem piscar. */
  jaVista?: boolean
}): JSX.Element {
  return (
    <div className="sz-tela-do-estudio">
      <Espera
        dentro
        jaVista={jaVista}
        titulo={titulo}
        icone={icone}
        zappy={<ZappyDaCasa jeito="thinking" />}
      />
    </div>
  )
}

/** Uma área ou o Estúdio inteiro que não abriu: o que houve, o que fazer e o texto técnico dobrado. */
export function EstudioNaoAbriu({
  titulo,
  children,
  tecnico,
  tentarDeNovo,
  onExit,
}: {
  titulo: string
  children: ReactNode
  tecnico?: string
  tentarDeNovo?: () => void
  onExit?: () => void
}): JSX.Element {
  return (
    <div className="sz-tela-do-estudio">
      <div>
        <Recado
          falha
          titulo={titulo}
          figura={<ZappyDaCasa jeito="thinking" />}
          acoes={
            <>
              {tentarDeNovo ? (
                <Botao papel="denovo" icone={RotateCw} onClick={tentarDeNovo}>
                  Tentar de novo
                </Botao>
              ) : null}
              {onExit ? (
                <Botao papel="outro" icone={ArrowLeft} onClick={onExit}>
                  Voltar
                </Botao>
              ) : null}
            </>
          }
        >
          {children}
        </Recado>
        {tecnico ? (
          <details className="sz-problema__disse">
            <summary>O que o computador disse</summary>
            <pre className="m-0 whitespace-pre-wrap break-words">{tecnico}</pre>
          </details>
        ) : null}
      </div>
    </div>
  )
}

/** O projeto ainda sendo preparado para abrir, ou que não deu para preparar. */
export function EstudioPreparando({
  erro,
  onExit,
}: {
  erro: string | null
  onExit?: () => void
}): JSX.Element {
  const kids = usePecasDoKids()
  if (kids)
    return erro ? (
      <EstudioNaoAbriu titulo="O projeto não abriu" onExit={onExit}>
        {erro}
      </EstudioNaoAbriu>
    ) : (
      <EsperaDoEstudio jaVista titulo="Abrindo o seu projeto" icone={CodeXml} />
    )
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-sz-bg text-sz-fg-soft">
      <p className="text-sm">{erro ?? 'Preparando seu projeto…'}</p>
      {erro && onExit ? <VoltarAntigo onExit={onExit} /> : null}
    </div>
  )
}

/** O projeto usa ferramentas que o perfil ainda não tem: ele fica guardado e abre depois. */
export function EstudioBloqueado({ onExit }: { onExit?: () => void }): JSX.Element {
  const titulo = 'Este projeto usa ferramentas que você ainda vai conquistar'
  const frase =
    'Continue avançando nas trilhas. O projeto ficou guardado e abre quando essas ferramentas forem liberadas.'
  if (usePecasDoKids())
    return (
      <EstudioNaoAbriu titulo={titulo} onExit={onExit}>
        {frase}
      </EstudioNaoAbriu>
    )
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-sz-bg px-6 text-center text-sz-fg-soft">
      <p className="text-base font-semibold text-sz-fg">{titulo}</p>
      <p className="max-w-md text-sm">{frase}</p>
      {onExit ? <VoltarAntigo onExit={onExit} /> : null}
    </div>
  )
}

function VoltarAntigo({ onExit }: { onExit: () => void }): JSX.Element {
  return (
    <button
      type="button"
      className="rounded-lg bg-sz-accent px-4 py-2 font-semibold text-sm text-white"
      onClick={onExit}
    >
      Voltar
    </button>
  )
}
