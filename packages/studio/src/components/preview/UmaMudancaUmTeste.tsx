import { type JSX, useEffect, useRef, useState } from 'react'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { javaScriptProject } from '../../core/editableProject'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'

/**
 * "Uma mudança, um teste" (proposta visual do Explorador de 11/12/2026, prancha F2; L8): o lembrete
 * curto embaixo do cabeçalho do palco, perto do Rodar. Conta as mudanças no programa desde o
 * último Rodar (cada código novo que os blocos geram; arrastar sem mudar o que o jogo faz e
 * escolher um personagem não contam) e sugere rodar depois de cada uma, como o guia do Explorador
 * pede (depuração guiada, uma correção de cada vez). Com as Versões ligadas, leva a elas ("Voltar
 * a uma versão"). Na aula, que manda pôr dois ou três blocos e só então rodar, o lembrete não
 * corrige quem seguiu a instrução: só convida a rodar (24/12/2026).
 *
 * Só no jeito do Explorador (`features.explorador`, que o host liga só num projeto da Cena Viva).
 * Textos em português, como a dica do Zappy da faixa: o Explorador é das plataformas em português.
 */
export function UmaMudancaUmTeste(): JSX.Element | null {
  return useStudioConfig().explorador ? <Lembrete /> : null
}

/** A frase de agora, pela quantidade de mudanças desde o último Rodar. */
export function fraseDoTeste(mudancas: number, aula = false): string {
  if (mudancas <= 0) return 'Mude uma coisa e aperte Rodar para ver o que ela fez.'
  if (mudancas === 1) return 'Você mudou 1 coisa. Aperte Rodar para ver o que ela fez.'
  if (aula) return `Você mudou ${mudancas} coisas. Aperte Rodar para ver o que elas fizeram.`
  return `Você mudou ${mudancas} coisas sem rodar. Rode depois de cada mudança: fica fácil achar o que mudou.`
}

/**
 * O código sem o que não muda o jogo: quem está escolhido no palco e o comentário do alto, que a
 * primeira edição acrescenta ao projeto da aula.
 */
const doJogo = (code: string) =>
  code.replace(/^(?:\/\/.*\n|\s*\n)+/, '').replace(/^ *escolhido: ".*",\n/m, '')

function Lembrete(): JSX.Element {
  const config = useStudioConfig()
  const ui = useUIStoreApi()
  const projectId = useProjectStore((s) => s.project?.id ?? null)
  const code = useProjectStore((s) =>
    doJogo(javaScriptProject(s.project)?.files['script.js'] ?? ''),
  )
  const rodadas = useUIStore((s) => s.cenaRodadas)
  const [mudancas, setMudancas] = useState(0)
  const ultimo = useRef(code)
  // Outro projeto começa do zero (o código que chega com ele não é uma mudança).
  // biome-ignore lint/correctness/useExhaustiveDependencies: o projeto é o GATILHO; o código é lido.
  useEffect(() => {
    ultimo.current = code
    setMudancas(0)
  }, [projectId])
  useEffect(() => {
    if (code === ultimo.current) return
    ultimo.current = code
    setMudancas((n) => n + 1)
  }, [code])
  // Cada Rodar é o teste das mudanças feitas até ali.
  // biome-ignore lint/correctness/useExhaustiveDependencies: as rodadas são o GATILHO.
  useEffect(() => {
    setMudancas(0)
  }, [rodadas])

  // O Estúdio da aula é o que não tem a loja de extensões (`studio-block` do member-shell).
  const aula = !config.extensions
  const frase = fraseDoTeste(mudancas, aula)
  const alerta = mudancas > 1 && !aula
  return (
    <section
      aria-label="Uma mudança, um teste"
      data-sz-uma-mudanca=""
      data-mudancas={mudancas}
      className={[
        'flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-sz-border px-3 py-2',
        alerta ? 'bg-amber-50' : 'bg-sz-panel',
      ].join(' ')}
    >
      <p className="m-0 font-black text-sm">Uma mudança, um teste</p>
      <p role="status" className="m-0 min-w-0 flex-[1_1_14rem] font-bold text-sm text-sz-fg-soft">
        {frase}
      </p>
      {speechAvailable() ? (
        <button
          type="button"
          className="sz-pro-btn sz-pro-btn--sm"
          onClick={() => speak(frase, { fixa: true })}
        >
          Ouvir
        </button>
      ) : null}
      {config.extensions ? (
        <button
          type="button"
          className="sz-pro-btn sz-pro-btn--sm"
          onClick={() => ui.setState({ versoesAbertas: true })}
        >
          Voltar a uma versão
        </button>
      ) : null}
    </section>
  )
}
