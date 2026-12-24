import { Botao, Escolhas, Janela, quandoFoi } from '@sistemazero/ui/creator-gallery-band-explorador'
import { Check, LifeBuoy, Mail, Undo2 } from 'lucide-react'
import { type JSX, useEffect, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { drawingTitle } from '../../../core/freeName'
import { retainedRecoveryHelpReport } from '../../../state/recoveryHelpReport'
import type { PintaGalleryEntry } from '../../../state/regionGalleryIndex'
import { usePintaApp } from '../../appContext'
import { usePintaHostChrome } from '../../hostChrome'
import { GalleryEntryThumb } from '../AssetCard'
import {
  lembrarEscolha,
  lerVersoesGuardadas,
  type VersaoGuardada,
  versaoJaEscolhida,
} from './versoesGuardadas'

/**
 * A mudança que não entrou na conta, com figura e data para a criança escolher. Nada se perde nas
 * duas respostas: "O que eu mudei" entra na galeria como um desenho novo, e o arquivo guardado
 * continua no aparelho para a equipe. Sem versão legível, fica só o pedido de ajuda.
 */
export function MudancaGuardada({
  assets,
  findAsset,
  aoEscolher,
}: {
  assets: readonly PintaGalleryEntry[]
  findAsset: (id: string) => PintaWorkshopAsset | null
  aoEscolher: (mudou: boolean) => void
}): JSX.Element | null {
  const { gallery, persistence } = usePintaApp()
  const ajuda = usePintaHostChrome()?.help ?? null
  /** `null` enquanto lê os arquivos guardados. */
  const [versoes, setVersoes] = useState<readonly VersaoGuardada[] | null>(null)
  const [fechada, setFechada] = useState(false)
  const [qual, setQual] = useState<'mudei' | 'antes'>('mudei')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pedido, setPedido] = useState<{ href: string; aberto: boolean } | null>(null)
  const lista = useRef(assets)
  lista.current = assets

  useEffect(() => {
    let viva = true
    void lerVersoesGuardadas(persistence, (id) => lista.current.some((a) => a.id === id))
      .catch(() => [])
      .then((achadas) => {
        if (viva) setVersoes(achadas.filter(({ opId }) => !versaoJaEscolhida(opId)))
      })
    return () => {
      viva = false
    }
  }, [persistence])

  const pedirAjuda = async () => {
    if (!ajuda || ocupado) return
    setOcupado(true)
    setErro(null)
    try {
      const nomes = new Map(lista.current.map((a) => [a.id, a.name]))
      const { href } = await ajuda.send(await retainedRecoveryHelpReport(persistence, nomes))
      setFechada(true)
      setPedido({ href, aberto: true })
    } catch {
      setErro('Não deu para pedir ajuda agora. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  const versao = versoes?.[0]
  const atual = versao ? assets.find((a) => a.id === versao.itemId) : undefined
  const ficar = async () => {
    if (!versao || ocupado) return
    setOcupado(true)
    setErro(null)
    try {
      if (qual === 'mudei') {
        const { added } = await gallery.getState().importAssets([versao.desenho])
        if (added === 0) throw new Error('importar')
      }
      lembrarEscolha(versao.opId)
      setQual('mudei')
      setVersoes((antes) => (antes ?? []).filter(({ opId }) => opId !== versao.opId))
      aoEscolher(qual === 'mudei')
    } catch {
      setErro('Não deu para guardar agora. Os dois desenhos continuam aqui.')
    } finally {
      setOcupado(false)
    }
  }

  if (versoes === null) return null
  return (
    <>
      <div className="fx-carta xg-aviso-fixo" role="status">
        <p>
          {pedido
            ? 'A equipe já vai te ajudar com a mudança que não entrou.'
            : 'Uma mudança sua ainda não entrou na conta. Ela está guardada neste computador.'}
        </p>
        {pedido ? (
          <a className="fx-botao fx-botao--ex xg-botao fx-botao--branco" href={pedido.href}>
            <Mail className="size-6" strokeWidth={2.6} aria-hidden />
            <span>Ver a conversa</span>
          </a>
        ) : (
          <>
            {versao && fechada ? (
              <Botao cor="roxo" onClick={() => setFechada(false)}>
                Escolher
              </Botao>
            ) : null}
            {ajuda ? (
              <Botao
                cor="branco"
                icone={LifeBuoy}
                disabled={ocupado}
                onClick={() => void pedirAjuda()}
              >
                Preciso de ajuda
              </Botao>
            ) : null}
          </>
        )}
        {erro && (fechada || !versao) ? (
          <p role="alert" className="xg-erro">
            {erro}
          </p>
        ) : null}
      </div>

      {versao && atual && !fechada && !pedido ? (
        <Janela
          pose="speaking"
          titulo="Achei uma mudança que não entrou."
          frase={`Você mexeu em “${drawingTitle(atual)}” e a internet caiu. Qual você quer?`}
          fala={['Achei uma mudança que não entrou.', 'Qual você quer?']}
          largura="g"
          aoFechar={() => setFechada(true)}
          acoes={
            <>
              <Botao cor="roxo" icone={Check} disabled={ocupado} onClick={() => void ficar()}>
                Ficar com esta
              </Botao>
              {ajuda ? (
                <Botao
                  cor="branco"
                  icone={LifeBuoy}
                  disabled={ocupado}
                  onClick={() => void pedirAjuda()}
                >
                  Preciso de ajuda
                </Botao>
              ) : null}
            </>
          }
        >
          <Escolhas
            rotulo="Qual você quer?"
            colunas={2}
            escolhido={qual}
            aoEscolher={(id) => setQual(id as 'mudei' | 'antes')}
            itens={[
              {
                id: 'mudei',
                cor: 'roxo',
                titulo: 'O que eu mudei',
                frase: quandoFoi(versao.desenho.updatedAt),
                arte: (
                  <GalleryEntryThumb
                    asset={versao.desenho}
                    findAsset={findAsset}
                    className="xg-desenho"
                  />
                ),
              },
              {
                id: 'antes',
                cor: 'azul',
                titulo: 'O de antes',
                frase: quandoFoi(atual.updatedAt),
                arte: (
                  <GalleryEntryThumb asset={atual} findAsset={findAsset} className="xg-desenho" />
                ),
              },
            ]}
          />
          {erro ? (
            <p role="alert" className="xg-erro">
              {erro}
            </p>
          ) : null}
        </Janela>
      ) : null}
      {pedido?.aberto ? (
        <Janela
          pose="celebrating"
          titulo="Pronto! A equipe vai te ajudar."
          frase="A resposta aparece nos seus Recados."
          aoFechar={() => setPedido({ ...pedido, aberto: false })}
          acoes={
            <>
              <Botao cor="roxo" icone={Mail} onClick={() => window.location.assign(pedido.href)}>
                Ver a conversa
              </Botao>
              <Botao
                cor="branco"
                icone={Undo2}
                onClick={() => setPedido({ ...pedido, aberto: false })}
              >
                Voltar aos desenhos
              </Botao>
            </>
          }
        />
      ) : null}
    </>
  )
}
