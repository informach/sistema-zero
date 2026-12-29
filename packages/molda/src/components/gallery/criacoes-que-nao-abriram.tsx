import { Botao, Linha, Lista, Recado, useChamarAdulto, ZappyDaCasa } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Box, Download } from 'lucide-react'
import { type JSX, useState } from 'react'
import { COPY } from '../../core/copy'
import type { MoldaReadIssue } from '../../core/documentReader'
import { triggerDownload } from '../../export/download'
import { recoveryJson } from '../../export/recoveryJson'
import type { MoldaPersistence } from '../../state/persistence'

type Copia = 'fazendo' | 'pronta' | 'falhou'
const FRASE_DA_COPIA: Readonly<Record<Copia, string>> = {
  fazendo: COPY.gallery.recoveryDownloading,
  pronta: 'A cópia está nos arquivos baixados.',
  falhou: COPY.gallery.recoveryFailed,
}

/** Criações guardadas neste aparelho que o Molda não conseguiu abrir: nada se perde, e dá para baixar. */
export function CriacoesQueNaoAbriram({
  issues,
  persistence,
  crianca,
  nomeDe,
}: {
  issues: readonly MoldaReadIssue[]
  persistence: MoldaPersistence
  /** Até o Explorador quem ajuda é um adulto. */
  crianca: boolean
  nomeDe: (nome: string) => string
}): JSX.Element {
  const chamarAdulto = useChamarAdulto()
  const [copias, setCopias] = useState<Readonly<Record<string, Copia>>>({})
  const baixar = async (issue: MoldaReadIssue) => {
    const mudar = (copia: Copia) => setCopias((antes) => ({ ...antes, [issue.id]: copia }))
    mudar('fazendo')
    try {
      const read = await persistence.read?.(issue.id)
      if (!read || read.status === 'valid') throw new Error('O arquivo mudou; releia a galeria.')
      // O nome do arquivo nunca usa o que veio escrito dentro de um documento sem conferência.
      const id = issue.id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) || 'criacao'
      if (!triggerDownload(recoveryJson(read.raw), `${id}.molda.json`, 'application/json'))
        throw new Error('O aparelho não baixou o arquivo.')
      mudar('pronta')
    } catch {
      mudar('falhou')
    }
  }
  const frase = crianca
    ? 'Elas estão neste aparelho, mas não abriram agora. Um adulto pode ajudar.'
    : COPY.gallery.recoveryHint
  return (
    <section aria-label={COPY.gallery.recoveryTitle} className="grid gap-4">
      <Recado
        titulo={COPY.gallery.recoveryTitle}
        figura={<ZappyDaCasa jeito="thinking" />}
        ouvir={<Dizer frases={[COPY.gallery.recoveryTitle, frase]} rotulo="Ouvir o recado" />}
        acoes={crianca ? chamarAdulto?.({}) : undefined}
      >
        {frase}
      </Recado>
      <Lista juntas>
        {issues.map((issue) => {
          const copia = copias[issue.id]
          return (
            <Linha
              key={issue.id}
              icone={Box}
              cor="cinza"
              nome={nomeDe(issue.name)}
              frase={
                copia
                  ? FRASE_DA_COPIA[copia]
                  : issue.status === 'unsupported'
                    ? COPY.gallery.recoveryNewer
                    : COPY.gallery.recoveryInvalid
              }
              lado={
                <Botao
                  papel="outro"
                  icone={Download}
                  disabled={copia === 'fazendo' || !persistence.read}
                  aria-label={COPY.gallery.recoveryDownloadAria(nomeDe(issue.name))}
                  onClick={() => void baixar(issue)}
                >
                  Baixar cópia
                </Botao>
              }
            />
          )
        })}
      </Lista>
    </section>
  )
}
