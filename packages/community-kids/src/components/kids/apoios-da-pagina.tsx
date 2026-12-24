'use client'

import { APOIOS_DO_MENU, ApoiosMenu } from '@sistemazero/ui/apoios-menu'
import { LinhaInterruptor } from '@sistemazero/ui/band-controls'
import { Accessibility, Check } from 'lucide-react'
import { useState } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { JanelaDoExplorador } from './explorador/janela'
import { Ladrilho } from './explorador/pagina'
import { corDa } from './faisca/faisca-parts'
import { usePlatformSupports } from './platform-supports'

/**
 * O botão "Apoios" do cabeçalho das páginas (proposta de 12/12/2026): o mesmo `ApoiosMenu` das
 * ferramentas, com as quatro opções no desenho da faixa, guardadas no perfil e valendo na hora
 * (`PlatformSupports` põe os atributos no <html> e avisa as ferramentas abertas).
 */
export function ApoiosDaPagina({ className }: { className?: string }) {
  const { band, apoios, readOnly, save } = usePlatformSupports()
  if (bandVisual(band) === 'explorador') return <ApoiosDoExplorador className={className} />
  return (
    <ApoiosMenu
      apoios={apoios}
      faixa={band}
      somenteLeitura={readOnly}
      className={className}
      onMudar={async (patch) => {
        try {
          await save(patch)
          return true
        } catch {
          return false
        }
      }}
    />
  )
}

const NAO_GUARDOU = 'Não deu para guardar agora. Tente de novo.'

/**
 * Os Apoios do Explorador (24/12/2026, prancha ApoiosAberto): as mesmas quatro opções do menu, numa
 * janela com o Ouvir e o "Pronto". Cada toque já vale; o Pronto só fecha.
 */
function ApoiosDoExplorador({ className }: { className?: string }) {
  const { band, apoios, readOnly, save } = usePlatformSupports()
  const [aberto, setAberto] = useState(false)
  const [rascunho, setRascunho] = useState<Partial<typeof apoios>>({})
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState('')
  const atuais = { ...apoios, ...rascunho }
  async function mudar(chave: keyof typeof apoios, valor: boolean) {
    if (readOnly || pendente) return
    setErro('')
    setRascunho({ [chave]: valor })
    setPendente(true)
    try {
      await save({ [chave]: valor })
    } catch {
      setErro(NAO_GUARDOU)
    } finally {
      setPendente(false)
      setRascunho({})
    }
  }
  return (
    <div
      className={cn('sz-apoios', className)}
      data-faixa={band ?? undefined}
      data-variante="pagina"
    >
      <button
        type="button"
        className="sz-apoios__botao"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => setAberto(true)}
      >
        <Accessibility aria-hidden />
        <span>Apoios</span>
      </button>
      {aberto ? (
        <JanelaDoExplorador
          titulo="Para ficar mais fácil"
          arte={<Ladrilho icone={Accessibility} cor="inicio" className="size-20" />}
          ouvir={[
            'Para ficar mais fácil.',
            ...APOIOS_DO_MENU.map(({ nome, frase }) => `${nome}: ${frase[0]}`),
          ]}
          onClose={() => setAberto(false)}
          acoes={(fechar) => (
            <button
              type="button"
              onClick={fechar}
              className="fx-botao fx-botao--ex flex-1"
              style={corDa('inicio')}
            >
              <Check className="size-6" strokeWidth={3} aria-hidden />
              Pronto
            </button>
          )}
        >
          <div className="sz-apoios__lista">
            {APOIOS_DO_MENU.map((apoio) => (
              <LinhaInterruptor
                key={apoio.chave}
                icone={apoio.icone}
                cor={apoio.cor}
                titulo={apoio.nome}
                frase={apoio.frase[0]}
                ligado={atuais[apoio.chave]}
                desligado={readOnly || pendente}
                faixa={band}
                onMudar={(valor) => void mudar(apoio.chave, valor)}
              />
            ))}
          </div>
          <p className="m-0 font-bold text-(--sz-ink-muted)">
            Vale aqui e nas ferramentas. Fica guardado no seu perfil.
          </p>
          <p role="status" aria-live="polite" className="m-0 font-black empty:hidden">
            {readOnly ? 'Esta sessão só permite consultar.' : erro}
          </p>
        </JanelaDoExplorador>
      ) : null}
    </div>
  )
}
