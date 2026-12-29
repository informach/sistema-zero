import { Botao, Escolhas, Janela } from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  JanelaDoZappy,
  useEscolherArquivo,
} from '@sistemazero/ui/kids/galeria'
import { Check, FolderOpen } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { COPY } from '../../core/copy'
import { TiledImportError } from '../../export/tiled/errors'
import { readTiledPackage, tiledPackageSource } from '../../export/tiled/package'
import { usePintaApp } from '../appContext'

/** Só as frases prontas do importador chegam à pessoa; o resto vira um recado geral. */
const recado = (erro: unknown): string =>
  erro instanceof TiledImportError ? erro.message : COPY.scene.naoConseguiTrazerEsteMapa

type Estado =
  | { fase: 'escolher'; arquivos: Map<string, Uint8Array>; mapas: readonly string[] }
  | { fase: 'entrou'; linhas: readonly string[] }
  | { fase: 'nao'; frase: string }

/** "Trazer mapa", do Inventor em diante: um mapa do Tiled com as imagens dele. */
export function useTrazerUmMapa(avisar: (aviso: AvisoDaGaleria) => void): {
  trazer: () => void
  trazendo: boolean
  janelas: ReactNode
} {
  const { gallery } = usePintaApp()
  const [trazendo, setTrazendo] = useState(false)
  const [estado, setEstado] = useState<Estado | null>(null)
  const [mapa, setMapa] = useState('')

  const converter = async (arquivos: Map<string, Uint8Array>, qual: string) => {
    setTrazendo(true)
    try {
      const { importTiledScene, tiledXmlToJson } = await import('../../export/tiled/import')
      const { sceneToNative } = await import('../../export/tiled/native')
      const fonte = tiledPackageSource(arquivos, qual)
      const cru = fonte.map()
      const lido = await importTiledScene(
        typeof cru === 'string' ? tiledXmlToJson(cru) : cru,
        fonte.resolver,
        fonte.name,
      )
      const pronto = await sceneToNative(lido.scene)
      const { added } = await gallery.getState().importAssets(pronto.assets, { atomic: true })
      if (!added)
        throw new TiledImportError(
          gallery.getState().mutateError ?? COPY.scene.naoFoiPossivelGuardarOMapa,
        )
      const texto = COPY.scene.dynamicDesenhosForamTrazidosParaAGaleria(added)
      const avisos = [...lido.warnings, ...pronto.warnings]
      if (avisos.length) setEstado({ fase: 'entrou', linhas: [texto, ...avisos] })
      else {
        setEstado(null)
        avisar({ texto, fala: texto })
      }
    } catch (erro) {
      setEstado({ fase: 'nao', frase: recado(erro) })
    } finally {
      setTrazendo(false)
    }
  }
  const { escolher, campo } = useEscolherArquivo({
    nome: 'pinta-mapa',
    rotulo: COPY.scene.trazerMapa,
    aceita: '.zip,.tmx,.tsx,.tmj,.tsj,.json,.png,.jpg,.jpeg',
    varios: true,
    onArquivo: async (_, todos) => {
      setTrazendo(true)
      try {
        const { entries, maps } = await readTiledPackage(todos)
        setMapa(maps[0] ?? '')
        setEstado({ fase: 'escolher', arquivos: entries, mapas: maps })
      } catch (erro) {
        setEstado({ fase: 'nao', frase: recado(erro) })
      } finally {
        setTrazendo(false)
      }
    },
  })
  const fechar = () => {
    if (!trazendo) setEstado(null)
  }
  return {
    trazer: escolher,
    trazendo,
    janelas: (
      <>
        {campo}
        {estado?.fase === 'escolher' ? (
          <Janela
            titulo={COPY.scene.trazerMapaDoTiled}
            frase={COPY.scene.asImagensEFolhasDePecasPrecisam}
            onFechar={fechar}
            acoes={(sair) => (
              <>
                <Botao
                  papel="seguir"
                  grande
                  icone={Check}
                  ocupado={trazendo && 'Trazendo'}
                  onClick={() => void converter(estado.arquivos, mapa)}
                >
                  {COPY.scene.trazerParaAGaleria}
                </Botao>
                <Botao papel="outro" grande disabled={trazendo} onClick={sair}>
                  Agora não
                </Botao>
              </>
            )}
          >
            <Escolhas
              rotulo={COPY.scene.mapa}
              opcoes={estado.mapas.map((nome) => ({ id: nome, texto: nome }))}
              escolhidas={[mapa]}
              onEscolher={setMapa}
              desligada={trazendo}
              ladoALado
            />
          </Janela>
        ) : estado?.fase === 'entrou' ? (
          <Janela
            titulo="Pronto! O mapa está na galeria"
            frase={estado.linhas[0]}
            onFechar={fechar}
            acoes={(sair) => (
              <Botao papel="seguir" grande icone={Check} onClick={sair}>
                Entendi
              </Botao>
            )}
          >
            <ul className="pin-relatorio">
              {estado.linhas.slice(1).map((linha) => (
                <li key={linha}>{linha}</li>
              ))}
            </ul>
          </Janela>
        ) : estado ? (
          <JanelaDoZappy
            titulo="Não deu para trazer este mapa"
            frase={estado.frase}
            alerta
            onFechar={fechar}
            acoes={(sair) => (
              <>
                <Botao
                  papel="denovo"
                  grande
                  icone={FolderOpen}
                  onClick={() => {
                    fechar()
                    escolher()
                  }}
                >
                  Escolher outro
                </Botao>
                <Botao papel="outro" grande onClick={sair}>
                  Agora não
                </Botao>
              </>
            )}
          />
        ) : null}
      </>
    ),
  }
}
