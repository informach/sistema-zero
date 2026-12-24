'use client'

import { Check, Lightbulb, Maximize, Minus, Plus, RefreshCw } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Botao, GALERIA_DO_EXPLORADOR, Janela } from './creator-gallery-band-explorador'
import type { FerramentaDoExplorador } from './creator-gallery-band-nomes'

/**
 * Os passos de criar que o Pinta e o Molda do Explorador têm em comum (24/12/2026): o tamanho com a
 * folha desenhada do lado do nome, a medida com mais e menos (sem teclado) e o pé com a dica e o
 * "Continuar". E o aviso da versão nova, igual nas quatro ferramentas.
 */
export interface TamanhoDaFolha {
  id: string
  titulo: string
  frase: string
  arte: ReactNode
}

export function Tamanhos({
  rotulo,
  itens,
  escolhido,
  aoEscolher,
}: {
  rotulo: string
  itens: readonly TamanhoDaFolha[]
  escolhido: string | null
  aoEscolher: (id: string) => void
}) {
  return (
    <ul className="xg-tamanhos" data-quantos={itens.length} aria-label={rotulo}>
      {itens.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="fx-carta xg-tamanho"
            aria-pressed={item.id === escolhido}
            onClick={() => aoEscolher(item.id)}
          >
            <span className="xg-tamanho__arte" aria-hidden>
              {item.arte}
            </span>
            <span className="sz-display">{item.titulo}</span>
            <span className="xg-mudo">{item.frase}</span>
            {item.id === escolhido ? (
              <span className="xg-tamanho__marca" aria-hidden>
                <Check className="size-6" strokeWidth={3.4} />
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** O pé de um passo: a dica curta de um lado e o botão do outro. */
export function PeDoPasso({ dica, children }: { dica?: string; children?: ReactNode }) {
  return (
    <div className="xg-pe">
      {dica ? (
        <p className="xg-dica xg-dica--larga">
          <Lightbulb className="size-7" strokeWidth={2.6} aria-hidden />
          <span>{dica}</span>
        </p>
      ) : (
        <span />
      )}
      {children}
    </div>
  )
}

export interface LadoDaMedida {
  rotulo: string
  valor: number
}

/** "Do meu tamanho": mais e menos em cada lado, com a folha mudando junto. */
export function JanelaDaMedida({
  lados,
  min,
  max,
  passo,
  frase = 'Conte em quadradinhos.',
  botao = 'Usar este tamanho',
  aoFechar,
  aoUsar,
}: {
  lados: readonly [LadoDaMedida, LadoDaMedida]
  min: number
  max: number
  passo: number
  frase?: string
  botao?: string
  aoFechar: () => void
  aoUsar: (largura: number, altura: number) => void
}) {
  const [medidas, setMedidas] = useState<readonly [number, number]>([
    lados[0].valor,
    lados[1].valor,
  ])
  const [largura, altura] = medidas
  const mudar = (lado: 0 | 1, direcao: 1 | -1) =>
    setMedidas((antes) => {
      const cru = antes[lado]
      // Do 20 para cima vai ao 24, não ao 28: a conta anda pelos múltiplos do passo.
      const proximo =
        direcao > 0 ? (Math.floor(cru / passo) + 1) * passo : (Math.ceil(cru / passo) - 1) * passo
      const valor = Math.max(min, Math.min(max, proximo))
      return lado === 0 ? [valor, antes[1]] : [antes[0], valor]
    })
  const maior = Math.max(largura, altura)
  return (
    <Janela
      icone={Maximize}
      cor="roxo"
      titulo="Escolha o tamanho"
      frase={frase}
      aoFechar={aoFechar}
      acoes={
        <Botao icone={Check} cor="roxo" cheio onClick={() => aoUsar(largura, altura)}>
          {botao}
        </Botao>
      }
    >
      <div className="xg-medida">
        <div className="xg-medida__lados">
          {([0, 1] as const).map((lado) => {
            const { rotulo } = lados[lado]
            const valor = medidas[lado]
            return (
              <div key={rotulo}>
                <span className="xg-rotulo">{rotulo}</span>
                <div className="xg-medida__conta">
                  <Botao
                    cor="branco"
                    icone={Minus}
                    aria-label={`Diminuir ${rotulo}`}
                    disabled={valor <= min}
                    onClick={() => mudar(lado, -1)}
                  />
                  <output className="sz-display" aria-label={rotulo}>
                    {valor}
                  </output>
                  <Botao
                    cor="branco"
                    icone={Plus}
                    aria-label={`Aumentar ${rotulo}`}
                    disabled={valor >= max}
                    onClick={() => mudar(lado, 1)}
                  />
                </div>
              </div>
            )
          })}
        </div>
        <div className="xg-medida__folha" aria-hidden>
          <span
            style={{
              width: `${Math.max(0.75, (largura / maior) * 9.5)}rem`,
              aspectRatio: `${largura} / ${altura}`,
            }}
          />
        </div>
      </div>
    </Janela>
  )
}

const JA_ATUALIZOU = 'sz-explorador-versao-nova'

/**
 * A ferramenta ganhou uma versão que esta página ainda não conhece. A janela não fecha: o caminho é
 * atualizar. Se a criança já atualizou nesta visita e o aviso continua, ele vira uma linha no alto e
 * as outras criações abrem.
 */
export function VersaoNova({ ferramenta }: { ferramenta: FerramentaDoExplorador }) {
  const t = GALERIA_DO_EXPLORADOR[ferramenta]
  const [jaFoi, setJaFoi] = useState<boolean | null>(null)
  useEffect(() => {
    try {
      setJaFoi(window.sessionStorage.getItem(`${JA_ATUALIZOU}:${ferramenta}`) === '1')
    } catch {
      setJaFoi(false)
    }
  }, [ferramenta])
  if (jaFoi === null) return null
  const guardado = `${ferramenta === 'pensa' ? 'Sua ideia está guardada' : `Seu ${t.um} está guardado`}. Atualize a página para continuar.`
  const atualizar = (
    <Botao
      cor={t.cor}
      icone={RefreshCw}
      cheio={!jaFoi}
      onClick={() => {
        try {
          window.sessionStorage.setItem(`${JA_ATUALIZOU}:${ferramenta}`, '1')
        } catch {
          // Sem armazenamento a janela volta a aparecer; atualizar continua valendo.
        }
        window.location.reload()
      }}
    >
      Atualizar a página
    </Botao>
  )
  if (jaFoi)
    return (
      <div className="fx-carta xg-aviso-fixo" role="status">
        <p>{guardado}</p>
        {atualizar}
      </div>
    )
  return (
    <Janela
      pose="happy"
      titulo={`O ${t.nome} mudou!`}
      frase={guardado}
      semFechar
      aoFechar={() => {}}
      acoes={atualizar}
    />
  )
}
