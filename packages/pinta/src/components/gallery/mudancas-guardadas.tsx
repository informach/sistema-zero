import {
  AvisoDeFalha,
  Botao,
  Escolhas,
  Foto,
  Janela,
  Lembrete,
  quandoFoi,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { type AvisoDaGaleria, Dizer, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Check, Download, History, LifeBuoy, Mail, Undo2 } from 'lucide-react'
import { type JSX, useEffect, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { drawingTitle } from '../../core/freeName'
import { triggerDownload } from '../../export/download'
import { zipRetainedRecoveryFiles } from '../../export/zip'
import { retainedRecoveryHelpReport } from '../../state/recoveryHelpReport'
import type { PintaGalleryEntry } from '../../state/regionGalleryIndex'
import { usePintaApp } from '../appContext'
import { usePintaHostChrome } from '../hostChrome'
import { FotoDoDesenho } from './miniatura'
import {
  lembrarEscolha,
  lerVersoesGuardadas,
  type VersaoGuardada,
  versaoJaEscolhida,
} from './versoes-guardadas'

const ACHEI = 'Achei uma mudança que não entrou'
const QUAL = 'Qual você quer?'

/**
 * As mudanças que não entraram na conta e continuam neste aparelho. Até o Explorador a criança
 * escolhe entre as duas versões, com figura e data, e nada se perde: "O que eu mudei" entra como um
 * desenho novo, e o arquivo guardado continua para a equipe. Do Construtor em diante a pessoa pede
 * ajuda ou baixa os arquivos.
 */
export function MudancasGuardadas({
  crianca,
  assets,
  findAsset,
  avisar,
}: {
  crianca: boolean
  assets: readonly PintaGalleryEntry[]
  findAsset: (id: string) => PintaWorkshopAsset | null
  avisar: (aviso: AvisoDaGaleria) => void
}): JSX.Element | null {
  const { gallery, persistence } = usePintaApp()
  const ajuda = usePintaHostChrome()?.help ?? null
  /** `null` enquanto lê os arquivos guardados. */
  const [versoes, setVersoes] = useState<readonly VersaoGuardada[] | null>(crianca ? null : [])
  const [fechada, setFechada] = useState(false)
  const [qual, setQual] = useState<'mudei' | 'antes'>('mudei')
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pedido, setPedido] = useState<{ href: string; label: string; aberto: boolean } | null>(
    null,
  )
  const lista = useRef(assets)
  lista.current = assets

  useEffect(() => {
    if (!crianca) return
    let vale = true
    void lerVersoesGuardadas(persistence, (id) => lista.current.some((a) => a.id === id))
      .catch(() => [])
      .then((achadas) => {
        if (vale) setVersoes(achadas.filter(({ opId }) => !versaoJaEscolhida(opId)))
      })
    return () => {
      vale = false
    }
  }, [persistence, crianca])

  const fazer = async (oque: () => Promise<void>, seFalhar: string) => {
    if (ocupado) return
    setOcupado(true)
    setErro(null)
    try {
      await oque()
    } catch {
      setErro(seFalhar)
    } finally {
      setOcupado(false)
    }
  }
  const pedirAjuda = () =>
    fazer(
      async () => {
        if (!ajuda) return
        const nomes = new Map(lista.current.map((a) => [a.id, a.name]))
        const conversa = await ajuda.send(await retainedRecoveryHelpReport(persistence, nomes))
        setFechada(true)
        setPedido({ ...conversa, aberto: true })
      },
      crianca ? 'Não deu para pedir ajuda agora. Tente de novo.' : COPY.gallery.recoveryHelpError,
    )
  const baixar = () =>
    fazer(async () => {
      const arquivos = await persistence.loadRetainedRecoveryFiles?.()
      const texto = arquivos?.size
        ? COPY.toast.downloadReady
        : COPY.gallery.retainedRecoveryUnavailable
      if (arquivos?.size)
        triggerDownload(await zipRetainedRecoveryFiles(arquivos), 'edicoes-guardadas-pinta.zip')
      avisar({ texto, fala: texto })
    }, COPY.gallery.zipError)

  const versao = versoes?.[0]
  const atual = versao ? assets.find((a) => a.id === versao.itemId) : undefined
  const ficar = () =>
    fazer(async () => {
      if (!versao) return
      if (qual === 'mudei') {
        const { added } = await gallery.getState().importAssets([versao.desenho])
        if (!added) throw new Error('A mudança não entrou.')
      }
      lembrarEscolha(versao.opId)
      setQual('mudei')
      setVersoes((antes) => (antes ?? []).filter(({ opId }) => opId !== versao.opId))
      const texto =
        qual === 'mudei' ? 'A sua mudança virou um desenho novo.' : 'O desenho ficou como estava.'
      avisar({ texto, fala: texto })
    }, 'Não deu para guardar agora. Os dois desenhos continuam aqui.')

  if (versoes === null) return null
  const escolhendo = Boolean(versao && atual && !fechada && !pedido)
  const texto = pedido
    ? crianca
      ? 'A equipe já vai te ajudar com a mudança que não entrou.'
      : COPY.gallery.recoveryHelpAnswer(pedido.label)
    : crianca
      ? 'Uma mudança sua ainda não entrou na conta. Ela está guardada neste aparelho.'
      : ajuda
        ? COPY.gallery.retainedRecoveryHelp
        : COPY.gallery.retainedRecovery
  const botaoDeAjuda = ajuda ? (
    <Botao papel="outro" icone={LifeBuoy} disabled={ocupado} onClick={() => void pedirAjuda()}>
      {COPY.gallery.recoveryHelp}
    </Botao>
  ) : null
  const falha = erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null
  return (
    <>
      <Lembrete
        icone={History}
        ouvir={crianca ? <Dizer frases={[texto]} /> : undefined}
        acoes={
          <>
            {pedido ? (
              <Botao como="a" papel="outro" icone={Mail} href={pedido.href}>
                Ver a conversa
              </Botao>
            ) : (
              <>
                {versao && atual && fechada ? (
                  <Botao papel="outro" onClick={() => setFechada(false)}>
                    Escolher
                  </Botao>
                ) : null}
                {botaoDeAjuda}
              </>
            )}
            {crianca ? null : (
              <Botao
                papel="outro"
                icone={Download}
                disabled={ocupado}
                onClick={() => void baixar()}
              >
                {COPY.gallery.downloadRetainedRecovery}
              </Botao>
            )}
          </>
        }
      >
        {texto}
      </Lembrete>
      {escolhendo ? null : falha}

      {escolhendo && versao && atual ? (
        <Janela
          titulo={ACHEI}
          frase={`Você mexeu em “${drawingTitle(atual)}” e a internet caiu. ${QUAL}`}
          figura={<ZappyDaCasa jeito="speaking" />}
          ouvir={<Dizer frases={[`${ACHEI}.`, QUAL]} />}
          largura="larga"
          onFechar={() => setFechada(true)}
          acoes={
            <>
              <Botao
                papel="seguir"
                grande
                icone={Check}
                disabled={ocupado}
                onClick={() => void ficar()}
              >
                Ficar com esta
              </Botao>
              {botaoDeAjuda}
            </>
          }
        >
          <Escolhas
            rotulo={QUAL}
            opcoes={(
              [
                ['mudei', 'O que eu mudei', versao.desenho],
                ['antes', 'O de antes', atual],
              ] as const
            ).map(([id, nome, desenho]) => ({
              id,
              texto: nome,
              frase: quandoFoi(desenho.updatedAt),
              foto: (
                <Foto src={null} figura={<FotoDoDesenho asset={desenho} findAsset={findAsset} />} />
              ),
            }))}
            escolhidas={[qual]}
            onEscolher={setQual}
            colunas={2}
          />
          {falha}
        </Janela>
      ) : null}
      {pedido?.aberto ? (
        <JanelaDoZappy
          titulo="Pronto! A equipe vai te ajudar"
          frase={
            crianca
              ? 'A resposta aparece nos seus Recados.'
              : COPY.gallery.recoveryHelpAnswer(pedido.label)
          }
          jeito="celebrating"
          onFechar={() => setPedido({ ...pedido, aberto: false })}
          acoes={(fechar) => (
            <>
              <Botao como="a" papel="seguir" grande icone={Mail} href={pedido.href}>
                Ver a conversa
              </Botao>
              <Botao papel="outro" grande icone={Undo2} onClick={fechar}>
                Voltar aos desenhos
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}
