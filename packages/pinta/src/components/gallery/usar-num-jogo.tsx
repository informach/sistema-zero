import { Botao } from '@sistemazero/ui/kids'
import { EsperaCheia, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Blocks, RefreshCw } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { usePintaApp } from '../appContext'
import { FotoDoDesenho } from './miniatura'
import { type Papel, papelDoDesenho } from './o-que-desenhar'

/** Onde a criança acha o desenho no jogo, com as palavras dos botões de lá. */
const ONDE_FICOU: Readonly<Record<Papel, string>> = {
  personagem: 'No jogo, toque em “Pôr” e depois em “Trazer do Pinta”.',
  pecas: 'No jogo, toque em “Pôr” e depois em “Trazer do Pinta”.',
  lugar: 'No jogo, em Cenários, toque em “Trazer” e depois em “Trazer do Pinta”.',
  fase: 'No jogo, procure o bloco “Criar mapa do meu desenho”.',
}

/** "Usar num jogo": o desenho entra na biblioteca que o Estúdio lê. */
export function useUsarNumJogo(findAsset: (id: string) => PintaWorkshopAsset | null): {
  pode: (id: string) => boolean
  usar: (id: string) => Promise<void>
  janelas: ReactNode
} {
  const { adapter, gallery } = usePintaApp()
  const [estado, setEstado] = useState<{
    fase: 'indo' | 'foi' | 'nao'
    desenho: PintaWorkshopAsset
    erro?: string
  } | null>(null)
  const vez = useRef(0)
  useEffect(
    () => () => {
      vez.current++
    },
    [],
  )
  const fechar = () => {
    vez.current++
    setEstado(null)
  }
  const usar = async (id: string) => {
    const desenho = findAsset(id)
    if (!adapter.sendToStudio || !desenho) return
    const minha = ++vez.current
    setEstado({ fase: 'indo', desenho })
    let erro: string | undefined
    let foi = false
    try {
      const { buildStudioMapBundle } = await import('../../export/studioMapBundle')
      const pacote = await buildStudioMapBundle(desenho, gallery.getState().assets)
      const resultado = pacote ? await adapter.sendToStudio(pacote) : { ok: false as const }
      foi = resultado.ok
      if ('error' in resultado) erro = resultado.error
    } catch (motivo) {
      // Só a frase do desenho grande demais é para a criança.
      if (motivo instanceof Error && motivo.name === 'StudioMapBundleError') erro = motivo.message
    }
    if (minha === vez.current) setEstado({ fase: foi ? 'foi' : 'nao', desenho, erro })
  }

  const janelas = !estado ? null : estado.fase === 'indo' ? (
    <EsperaCheia
      titulo="Levando para o Estúdio"
      cor="azul"
      figura={<FotoDoDesenho asset={estado.desenho} findAsset={findAsset} />}
      aoVoltar={fechar}
    />
  ) : estado.fase === 'foi' ? (
    <JanelaDoZappy
      titulo="Pronto! Ele já está no Estúdio"
      frase={ONDE_FICOU[papelDoDesenho(estado.desenho.kind)]}
      jeito="celebrating"
      foto={<FotoDoDesenho asset={estado.desenho} findAsset={findAsset} />}
      onFechar={fechar}
      acoes={(sair) => (
        <>
          {adapter.onOpenStudio ? (
            <Botao papel="seguir" grande icone={Blocks} onClick={() => adapter.onOpenStudio?.()}>
              {COPY.sendToStudio.openStudio}
            </Botao>
          ) : null}
          <Botao papel="outro" grande onClick={sair}>
            Ficar no Pinta
          </Botao>
        </>
      )}
    />
  ) : (
    <JanelaDoZappy
      titulo="Não deu para levar o desenho agora"
      frase={estado.erro ?? 'Ele continua guardado aqui.'}
      onFechar={fechar}
      acoes={(sair) => (
        <>
          <Botao
            papel="denovo"
            grande
            icone={RefreshCw}
            onClick={() => void usar(estado.desenho.id)}
          >
            Tentar de novo
          </Botao>
          <Botao papel="outro" grande onClick={sair}>
            Agora não
          </Botao>
        </>
      )}
    />
  )
  return {
    pode: (id) => Boolean(adapter.sendToStudio && adapter.studioOwned && findAsset(id)),
    usar,
    janelas,
  }
}
