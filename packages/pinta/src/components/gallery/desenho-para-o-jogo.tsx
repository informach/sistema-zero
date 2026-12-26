import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  Cartao,
  CartaoDeCriacao,
  Comeco,
  Foto,
  Grade,
  Ladrilho,
  Voltar,
} from '@sistemazero/ui/kids'
import { AltoDaGaleria } from '@sistemazero/ui/kids/galeria'
import { ArrowLeft, Blocks, Check, Copy, Plus } from 'lucide-react'
import { type JSX, type ReactNode, useState } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { drawingTitle } from '../../core/freeName'
import { ArteDoPinta } from './figuras'
import { FotoDoDesenho } from './miniatura'
import type { Papel } from './o-que-desenhar'

const PERGUNTA: Readonly<Record<Papel, string>> = {
  personagem: 'Quem vai entrar no jogo?',
  lugar: 'Que lugar vai entrar no jogo?',
  pecas: 'Que peças vão entrar no jogo?',
  fase: 'Que fase vai entrar no jogo?',
}
const QUAL = 'Qual vai entrar no jogo?'

/**
 * O jogo do plano pediu um desenho, no Explorador: fazer um novo, usar um que já existe ou mudar um
 * pronto.
 */
export function DesenhoParaOJogo({
  faixa,
  jogo,
  papel,
  meus,
  apoios,
  findAsset,
  aoJogo,
  aoDesenhar,
  aoMudarUmPronto,
  aoUsar,
  aoVoltar,
}: {
  faixa: AgeBand
  jogo: string
  papel: Papel
  /** Os desenhos que servem para o pedido. */
  meus: readonly PintaWorkshopAsset[]
  apoios?: ReactNode
  findAsset: (id: string) => PintaWorkshopAsset | null
  /** O caminho de volta ao jogo, quando existe. */
  aoJogo: (() => void) | undefined
  aoDesenhar: () => void
  aoMudarUmPronto: () => void
  aoUsar: (id: string) => void
  /** Volta para "Meus desenhos". */
  aoVoltar: () => void
}): JSX.Element {
  const [escolhendo, setEscolhendo] = useState(false)
  const pergunta = PERGUNTA[papel]
  if (escolhendo && meus.length)
    return (
      <>
        <AltoDaGaleria
          key="qual"
          ferramenta="pinta"
          faixa={faixa}
          titulo={QUAL}
          voltar={<Voltar como="button" para={pergunta} onClick={() => setEscolhendo(false)} />}
          apoios={apoios}
          focar
        />
        <Grade colunas={3} noTablet={2}>
          {meus.map((desenho) => {
            const nome = drawingTitle(desenho)
            return (
              <li key={desenho.id}>
                <CartaoDeCriacao
                  nome={nome}
                  foto={
                    <Foto
                      src={null}
                      figura={<FotoDoDesenho asset={desenho} findAsset={findAsset} />}
                    />
                  }
                  abrir={(foto, classe) => (
                    <span className={`${classe} kz-foto-parada`}>{foto}</span>
                  )}
                  acoes={
                    <Botao
                      papel="outro"
                      icone={Check}
                      cheio
                      aria-label={`Usar ${nome}`}
                      onClick={() => aoUsar(desenho.id)}
                    >
                      Usar este
                    </Botao>
                  }
                />
              </li>
            )
          })}
        </Grade>
      </>
    )

  const caminhos = [
    {
      nome: 'Desenhar um novo',
      frase: 'Do zero, do seu jeito',
      arte: 'd-gatoheroi',
      icone: Plus,
      cor: 'laranja',
      onClick: aoDesenhar,
    },
    ...(meus.length
      ? [
          {
            nome: 'Usar um que já fiz',
            frase: meus.length === 1 ? '1 desenho seu' : `${meus.length} desenhos seus`,
            arte: 'd-dragao',
            icone: Check,
            cor: 'verde',
            onClick: () => setEscolhendo(true),
          } as const,
        ]
      : []),
    {
      nome: 'Mudar um pronto',
      frase: 'Troque cores e partes',
      arte: 'd-monstro',
      icone: Copy,
      cor: 'azul',
      onClick: aoMudarUmPronto,
    },
  ] as const
  return (
    <>
      <AltoDaGaleria
        key="quem"
        ferramenta="pinta"
        faixa={faixa}
        titulo={pergunta}
        frases={['Desenho para o jogo.', ...caminhos.map(({ nome }) => `${nome}.`)]}
        voltar={<Voltar como="button" para="Meus desenhos" onClick={aoVoltar} />}
        apoios={apoios}
        focar
      />
      <Cartao como="section" cor="azul" className="pin-pedido-do-jogo">
        <Ladrilho icone={Blocks} />
        <div>
          <p className="kz-apoio">Desenho para o jogo</p>
          <h2 className="kz-nome">{jogo}</h2>
        </div>
        {aoJogo ? (
          <Botao papel="outro" icone={ArrowLeft} onClick={aoJogo}>
            Voltar para o jogo
          </Botao>
        ) : null}
      </Cartao>
      <Grade colunas={3} noTablet={meus.length ? 3 : 2}>
        {caminhos.map(({ arte, ...caminho }) => (
          <li key={caminho.nome}>
            <Comeco {...caminho} arte={<ArteDoPinta nome={arte} />} claro />
          </li>
        ))}
      </Grade>
    </>
  )
}
