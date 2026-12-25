import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { nomeLivre } from '@sistemazero/ui/creator-gallery-band-nomes'
import { Balao, Escolhas, Foto, ZappyDaCasa } from '@sistemazero/ui/kids'
import { Dizer, JanelaDePasso } from '@sistemazero/ui/kids/galeria'
import { Play } from 'lucide-react'
import { useState } from 'react'
import {
  FAISCA_HISTORIAS_PRONTAS,
  nomeDaHistoria,
  passosDaHistoria,
  quadroDaHistoria,
} from '../faisca/historiasProntas'
import { CapaDaHistoria } from './figuras'
import { HISTORIAS_DO_EXPLORADOR, ideiaDaHistoria } from './quadros'

const CONVITE = 'Escolha uma história para mudar do seu jeito'

interface HistoriaPronta {
  id: string
  quem: string
  onde: string
  nome: string
  frase: string
  quadro: (nomesEmUso: ReadonlySet<string>) => PensaBoardDocument
}

const DA_FAISCA: readonly HistoriaPronta[] = FAISCA_HISTORIAS_PRONTAS.map((historia) => ({
  id: historia.id,
  quem: historia.quem,
  onde: historia.onde,
  nome: nomeDaHistoria(historia),
  frase: passosDaHistoria(historia).join(', '),
  quadro: () => quadroDaHistoria(historia),
}))

const DO_EXPLORADOR: readonly HistoriaPronta[] = HISTORIAS_DO_EXPLORADOR.map((historia) => ({
  id: historia.id,
  quem: historia.quem,
  onde: historia.onde,
  nome: historia.titulo,
  frase: historia.pergunta,
  quadro: (nomesEmUso) => ideiaDaHistoria(historia, nomeLivre(historia.titulo, nomesEmUso)),
}))

/** "Mudar uma pronta": a história já tem quem e onde, e a criança continua do jeito dela. */
export function ComecarDeUmaPronta({
  faisca,
  nomesEmUso,
  aoUsar,
  onFechar,
}: {
  faisca: boolean
  nomesEmUso: ReadonlySet<string>
  aoUsar: (quadro: PensaBoardDocument) => void
  onFechar: () => void
}) {
  const historias = faisca ? DA_FAISCA : DO_EXPLORADOR
  const [escolhida, setEscolhida] = useState(historias[0]?.id ?? '')
  const titulo = faisca ? 'Escolha uma história' : 'Qual história você continua?'
  return (
    <JanelaDePasso
      titulo={titulo}
      frases={historias.map(({ nome, frase }) => `${nome}. ${frase}`)}
      botao={faisca ? 'Começar' : 'Usar esta'}
      icone={Play}
      aoContinuar={() => {
        const historia = historias.find(({ id }) => id === escolhida)
        if (historia) aoUsar(historia.quadro(nomesEmUso))
      }}
      onFechar={onFechar}
    >
      {faisca ? (
        <Balao
          quem={<ZappyDaCasa jeito="happy" />}
          ouvir={<Dizer frases={[CONVITE]} rotulo="Ouvir o Zappy" />}
        >
          {CONVITE}
        </Balao>
      ) : null}
      <Escolhas
        rotulo={titulo}
        colunas={2}
        opcoes={historias.map(({ id, quem, onde, nome, frase }) => ({
          id,
          texto: nome,
          frase,
          foto: <Foto src={null} figura={<CapaDaHistoria quem={quem} onde={onde} />} />,
        }))}
        escolhidas={[escolhida]}
        onEscolher={setEscolhida}
      />
    </JanelaDePasso>
  )
}
