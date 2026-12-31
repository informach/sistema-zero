'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Balao,
  Botao,
  desde,
  Escolhas,
  Foto,
  Lembrete,
  type OpcaoDaEscolha,
  Recado,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import {
  type ComecoDaGaleria,
  Dizer,
  Galeria,
  type ItemDaGaleria,
  JanelaDePasso,
  JanelaDoNome,
} from '@sistemazero/ui/kids/galeria'
import { nomeDaCopia, nomeLivre, sugestoesDeNome } from '@sistemazero/ui/kids/galeria/nomes'
import { Copy, Info, Monitor, Play, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useHostChrome } from '../creator/use-host-chrome'
import { BotaoDeOuvir } from './botao-de-ouvir'
import { capaDe } from './capa-guardada'
import type { EstadoSonora } from './conta'
import { criarMusica, type Galeria as Guardadas, type Musica, mudouEm, temSom } from './galeria'
import type { useMarcasDasMusicas } from './marcas'
import { timbres } from './motor'
import { musicasProntas } from './prontas'

const XILOFONE = '/ilustra/explorador/s-xilofone.svg'
const NESTE_COMPUTADOR = 'Suas músicas estão guardadas só neste computador.'
const FICAM_AQUI = 'Suas músicas ficam guardadas neste computador.'
const DUAS_VERSOES =
  'A música mudou em duas telas. Sua edição está na cópia. A outra ficou na música original.'
const NAO_ABRIRAM = 'Suas músicas não abriram agora'
const CONTINUAM_AQUI = 'Elas continuam guardadas neste computador.'
const ESTADO = {
  guardado: { tone: 'ok', text: 'Guardado na sua conta' },
  guardando: { tone: 'muted', text: 'Guardando na sua conta' },
  aqui: { tone: 'warn', text: NESTE_COMPUTADOR },
  soAqui: { tone: 'warn', text: FICAM_AQUI },
  falhou: { tone: 'danger', text: 'Não consegui guardar' },
} as const

export interface PropsDaGaleriaDeMusicas {
  faixa: AgeBand
  db: Guardadas & { bloqueada?: boolean }
  /** A conta já respondeu: antes disso, uma lista sem nada ainda não é a primeira vez. */
  pronta: boolean
  aguardandoMusica?: boolean
  falhou: boolean
  situacao: EstadoSonora | 'falhou'
  /** A mesma música mudou em dois aparelhos. */
  conflito: boolean
  /** A música pedida pelo endereço não veio na primeira leitura. */
  sumiu: { id: string; aoEsquecer: () => void } | null
  /** O host já mostra a seta de voltar por cima. */
  semVoltar: boolean
  marcas: ReturnType<typeof useMarcasDasMusicas>
  ouvida: Musica | null
  aoOuvir: (musica: Musica) => void
  aoTentar: () => void
  aoAbrir: (id: string) => void
  /** Entra na música nova. */
  aoCriar: (musica: Musica, comNome: boolean) => void
  aoRenomear: (id: string, nome: string) => void
  aoCopiar: (id: string, nome: string) => string
  aoApagar: (id: string) => Promise<void>
}

/**
 * "Minhas músicas" nas sete faixas: a galeria comum das ferramentas com o que é do Sonora. Cada
 * música mostra a capa feita das notas dela e toca sem abrir. Quem guarda é o editor.
 */
export function GaleriaDeMusicas({
  faixa,
  db,
  pronta,
  aguardandoMusica,
  falhou,
  situacao,
  conflito,
  sumiu,
  semVoltar,
  marcas,
  ouvida,
  aoOuvir,
  aoTentar,
  aoAbrir,
  aoCriar,
  aoRenomear,
  aoCopiar,
  aoApagar,
}: PropsDaGaleriaDeMusicas) {
  const jovem = desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  const { chrome } = useHostChrome({ cloud: null, hostBack: !semVoltar })
  const [comecando, setComecando] = useState<'nome' | 'prontas' | null>(null)
  const nomesEmUso = useMemo(() => new Set(db.lista.map(({ nome }) => nome)), [db.lista])
  const prontas = useMemo(() => musicasProntas(faixa), [faixa])

  const item = (musica: Musica): ItemDaGaleria => {
    const som = timbres[musica.som] ?? ''
    return {
      id: musica.id,
      nome: musica.nome,
      updatedAt: mudouEm(db, musica.id),
      figura: <img src={capaDe(musica)} alt="" />,
      selo: jovem ? undefined : som,
      tipo: som,
      palavras: som,
      tema: 'musica',
      tocar: temSom(musica)
        ? { tocando: ouvida === musica, aoTocar: () => aoOuvir(musica) }
        : undefined,
    }
  }
  const aVista = db.lista
    .filter(({ id }) => !marcas.escondidas.has(id))
    .sort((a, b) => mudouEm(db, b.id) - mudouEm(db, a.id))

  // Não destacar uma música que a família tirou da galeria.
  const espera = faisca && sumiu && !marcas.escondidas.has(sumiu.id) ? sumiu : null
  const recebida = espera ? aVista.find(({ id }) => id === espera.id) : undefined
  const aviso = espera
    ? {
        aoEsquecer: espera.aoEsquecer,
        recado: {
          titulo: 'Ainda não encontrei esta música',
          frase: 'Vou procurar de novo. Você pode ver suas músicas enquanto isso.',
        },
      }
    : sumiu

  const comecar = () => {
    if (jovem) return setComecando('nome')
    const [nome = 'Minha música'] = sugestoesDeNome('musica', nomesEmUso)
    aoCriar(criarMusica(faixa, nome), false)
  }
  const comecos: ComecoDaGaleria[] = jovem
    ? []
    : [
        {
          id: 'zero',
          icone: Plus,
          nome: faisca ? 'Fazer música' : 'Começar do zero',
          frase: faisca ? 'Um som de cada vez' : 'Você escolhe cada som',
          arte: <img src={XILOFONE} alt="" />,
          aoEscolher: comecar,
        },
        {
          id: 'pronta',
          icone: Copy,
          nome: faisca ? 'Começar de uma pronta' : 'Mudar uma pronta',
          frase: faisca ? 'Uma música para mudar' : 'Troque as notas e o som',
          arte: prontas
            .slice(0, 3)
            .map((musica) => <img key={musica.nome} src={capaDe(musica)} alt="" />),
          claro: true,
          aoEscolher: () => setComecando('prontas'),
        },
      ]

  return (
    <>
      <Galeria
        ferramenta="sonora"
        faixa={faixa}
        alto={{
          ...chrome,
          status: { label: ESTADO[situacao].text, ...ESTADO[situacao] },
          account: { label: ESTADO.guardado.text },
        }}
        itens={aVista.length || pronta ? aVista.map(item) : null}
        inicioDuranteLeitura={aguardandoMusica ? undefined : 'Buscando suas músicas…'}
        falhou={falhou}
        aoTentar={aoTentar}
        comecos={comecos}
        aoComecar={comecar}
        arte={<img src={XILOFONE} alt="" />}
        aoContinuar={({ tocar }) =>
          faixa === 'explorador' && tocar ? (
            <BotaoDeOuvir grande {...tocar}>
              Ouvir a música
            </BotaoDeOuvir>
          ) : null
        }
        aoAbrir={aoAbrir}
        aoRenomear={async (id, nome) => aoRenomear(id, nome)}
        aoCopiar={async (id) => {
          const original = db.lista.find((musica) => musica.id === id)
          return original ? aoCopiar(id, nomeDaCopia(original.nome, nomesEmUso)) : null
        }}
        aoTirar={async (id, nome) => {
          if (ouvida?.id === id) aoOuvir(ouvida)
          await (marcas.tirar ? marcas.tirar(id, nome) : aoApagar(id))
        }}
        caixa={
          marcas.trazer
            ? {
                marcas: marcas.tirados,
                itens: marcas.tirados.flatMap(({ itemId }) => {
                  const musica = db.lista.find(({ id }) => id === itemId)
                  return musica ? [item(musica)] : []
                }),
                aoTrazer: marcas.trazer,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        continuarCom={recebida?.id}
        sumiu={recebida || (espera && falhou) ? null : aviso}
        avisos={
          <>
            {conflito ? (
              <Lembrete icone={Info} ouvir={<Dizer frases={[DUAS_VERSOES]} />}>
                {DUAS_VERSOES}
              </Lembrete>
            ) : null}
            {situacao === 'aqui' && aVista.length ? (
              <Lembrete
                icone={Monitor}
                ouvir={<Dizer frases={[NESTE_COMPUTADOR]} />}
                acoes={
                  <Botao papel="denovo" onClick={aoTentar}>
                    Guardar na conta
                  </Botao>
                }
              >
                {NESTE_COMPUTADOR}
              </Lembrete>
            ) : situacao === 'soAqui' && aVista.length ? (
              <Lembrete icone={Monitor} ouvir={<Dizer frases={[FICAM_AQUI]} />}>
                {FICAM_AQUI}
              </Lembrete>
            ) : null}
          </>
        }
        pagina={
          db.bloqueada ? (
            <Recado
              daPagina
              falha
              titulo={NAO_ABRIRAM}
              figura={<ZappyDaCasa jeito="thinking" />}
              ouvir={<Dizer frases={[`${NAO_ABRIRAM}.`, CONTINUAM_AQUI]} rotulo="Ouvir o recado" />}
              acoes={
                <Botao papel="denovo" grande onClick={() => location.reload()}>
                  Tentar de novo
                </Botao>
              }
            >
              {CONTINUAM_AQUI}
            </Recado>
          ) : undefined
        }
      />
      {comecando === 'nome' ? (
        <JanelaDoNome
          ferramenta="sonora"
          comSugestoes={false}
          titulo="Nova música"
          rotulo="Nome da música"
          tema="musica"
          primeiros={sugestoesDeNome('musica', nomesEmUso)}
          usados={nomesEmUso}
          botao="Criar"
          icone={Plus}
          onFechar={() => setComecando(null)}
          onGuardar={(nome) => aoCriar(criarMusica(faixa, nome), true)}
        />
      ) : comecando === 'prontas' ? (
        <EscolherUmaPronta
          faisca={faisca}
          prontas={prontas}
          ouvida={ouvida}
          aoOuvir={aoOuvir}
          onFechar={() => {
            if (ouvida) aoOuvir(ouvida)
            setComecando(null)
          }}
          aoUsar={(musica) =>
            aoCriar({ ...musica, nome: nomeLivre(musica.nome, nomesEmUso) }, true)
          }
        />
      ) : null}
    </>
  )
}

const CONVITE = 'Escolha uma música pronta. Depois você muda um som!'

/** As músicas prontas, com a capa de cada uma e o fone para ouvir antes de escolher. */
function EscolherUmaPronta({
  faisca,
  prontas,
  ouvida,
  aoOuvir,
  aoUsar,
  onFechar,
}: {
  faisca: boolean
  prontas: readonly Musica[]
  ouvida: Musica | null
  aoOuvir: (musica: Musica) => void
  aoUsar: (musica: Musica) => void
  onFechar: () => void
}) {
  const [escolhida, setEscolhida] = useState(prontas[0])
  const titulo = faisca ? 'Começar de uma pronta' : 'Qual você quer mudar?'
  const opcoes = prontas.map(
    (musica): OpcaoDaEscolha<string> => ({
      id: musica.id,
      texto: musica.nome,
      foto: <Foto src={null} figura={<img src={capaDe(musica)} alt="" />} />,
      acao: (
        <BotaoDeOuvir
          tocando={ouvida === musica}
          aoTocar={() => {
            setEscolhida(musica)
            aoOuvir(musica)
          }}
        />
      ),
    }),
  )
  return (
    <JanelaDePasso
      titulo={titulo}
      frases={[faisca && CONVITE, ...prontas.map(({ nome }) => `${nome}.`)]}
      botao={faisca ? 'Começar' : 'Usar esta'}
      icone={Play}
      desligado={!escolhida}
      aoContinuar={() => escolhida && aoUsar(escolhida)}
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
        opcoes={opcoes}
        escolhidas={escolhida ? [escolhida.id] : []}
        onEscolher={(id) => setEscolhida(prontas.find((musica) => musica.id === id))}
      />
    </JanelaDePasso>
  )
}
