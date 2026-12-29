import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde, FiguraDaFerramenta } from '@sistemazero/ui/kids'
import { JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import { useState } from 'react'

/** O lápis ao lado do nome: a mesma janela da galeria. O nome é uma mudança, que Desfazer volta. */
export default function MudarONome({
  faixa,
  atual,
  usados,
  aoGuardar,
  onFechar,
}: {
  faixa: AgeBand
  atual: string
  usados: readonly string[]
  /** `false` = o quadro está sendo guardado e não aceitou agora. */
  aoGuardar: (nome: string) => boolean
  onFechar: () => void
}) {
  const [falhou, setFalhou] = useState<string | null>(null)
  const jovem = desde(faixa, 'construtor')
  return (
    <JanelaDoNome
      ferramenta="pensa"
      comSugestoes={!jovem}
      titulo={jovem ? 'Mudar o nome' : 'Qual é o nome?'}
      figura={<FiguraDaFerramenta ferramenta="pensa" />}
      tema="ideia"
      atual={atual}
      usados={usados}
      max={120}
      botao="Guardar o nome"
      falhou={falhou}
      onFechar={onFechar}
      onGuardar={(nome) => {
        if (aoGuardar(nome)) onFechar()
        else setFalhou('O quadro está sendo guardado. Toque de novo.')
      }}
    />
  )
}
