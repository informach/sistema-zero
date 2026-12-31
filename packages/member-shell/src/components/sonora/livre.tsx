'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ComAjudaAoLado, useAjudaAoLado } from '../creator/ajuda-ao-lado'
import { EMBEDDED_APP_FRAME, EmbeddedAppLoadingBody } from '../creator/embedded-app-loading'
import { ExploradorHostDaFerramenta } from '../creator/explorador-host'
import { useFocusMode } from '../creator/focus-mode'
import type { Conta } from './conta'
import { Editor } from './editor'
import { GaleriaDeMusicas } from './galeria-de-musicas'

const assinar = () => () => {}
const noCliente = () => true
const noServidor = () => false

const MOLDURA = `${EMBEDDED_APP_FRAME} h-full`

/** O Sonora livre: "Minhas músicas" e a mesa. As aulas e as bibliotecas usam só a mesa. */
export function SonoraLivre({
  faixa,
  conta,
  musica,
  voz = false,
  semVoltar = false,
}: {
  faixa: AgeBand
  conta: Conta
  /** A música escolhida em Criar: abre direto nela. */
  musica?: string
  /** O "Falar" do nome, com a fala ligada pela família. */
  voz?: boolean
  /** A página já mostra a volta por cima. */
  semVoltar?: boolean
}) {
  // A galeria pode vir no HTML sem dados locais. Uma música indicada na URL
  // só abre depois que o navegador identifica a cópia do aparelho.
  const pronto = useSyncExternalStore(assinar, noCliente, noServidor)
  const [naMesa, aoAbrirMesa] = useState(false)
  const { setWorkspaceActive } = useFocusMode()
  useEffect(() => {
    setWorkspaceActive(naMesa)
    return () => setWorkspaceActive(false)
  }, [naMesa, setWorkspaceActive])
  const { askHelp, ajuda } = useAjudaAoLado('sonora', faixa, naMesa, conta.viewerId)
  if (musica && !pronto)
    return (
      <div className={MOLDURA}>
        <EmbeddedAppLoadingBody label="Carregando o Sonora…" ferramenta="sonora" />
      </div>
    )
  return (
    <ExploradorHostDaFerramenta
      viewerId={conta.viewerId}
      enabled={conta.audience === 'kids'}
      voice={voz}
      context="Sonora: o nome da minha música"
    >
      <div className={MOLDURA}>
        <ComAjudaAoLado ajuda={ajuda}>
          <div className="min-h-0 flex-1 overflow-auto" data-sonora-pronto={pronto}>
            <Editor
              key={`${conta.audience}:${conta.viewerId}:${faixa}`}
              inicializando={!pronto}
              faixa={faixa}
              conta={conta}
              musica={musica}
              ajuda={askHelp}
              semVoltar={semVoltar}
              aoAbrirMesa={aoAbrirMesa}
              Galeria={GaleriaDeMusicas}
            />
          </div>
        </ComAjudaAoLado>
      </div>
    </ExploradorHostDaFerramenta>
  )
}
