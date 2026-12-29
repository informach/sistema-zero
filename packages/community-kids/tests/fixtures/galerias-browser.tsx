import { type AgeBand, isAgeBand } from '@sistemazero/core/age-bands'
import { ExploradorHostDaFerramenta } from '@sistemazero/member-shell/components/creator/explorador-host'
import { Botao } from '@sistemazero/member-shell/components/kids'
import {
  ASSUNTO,
  type ComecoDaGaleria,
  type FerramentaDeCriar,
  Galeria,
  type ItemDaGaleria,
} from '@sistemazero/ui/kids/galeria'
import { Blocks, Copy, Download, Gamepad2, Image, Palette, Plus, Upload } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Providers } from '../../src/components/providers'

/**
 * A galeria comum das cinco ferramentas, com criações de mentira:
 * `?faixa=<faixa>&ferramenta=<estudio|pinta|molda|pensa|sonora>&cena=<cheia|vazia|falha|sumiu|espera|caixa>`.
 */
const params = new URLSearchParams(location.search)
const pedida = params.get('faixa')
const faixa: AgeBand = pedida && isAgeBand(pedida) ? pedida : 'explorador'
const ferramenta = (params.get('ferramenta') ?? 'pinta') as FerramentaDeCriar
const cena = params.get('cena') ?? 'cheia'
const DIA = 86_400_000

const desenho = (nome: string) => <img src={`/ilustra/explorador/${nome}.svg`} alt="" />
const CRIACOES: Record<FerramentaDeCriar, readonly (readonly [string, string, string, string])[]> =
  {
    estudio: [
      ['O gato na praia', 'v-palco', 'No palco', 'JavaScript, com blocos'],
      ['O robô e o sapo', 'v-luz', 'No palco', 'JavaScript, com blocos'],
      ['Peixe veloz', 'v-peixes', 'Na mesa 3D', 'JavaScript, com código'],
      ['Fase da caverna', 'd-fase', 'Outro jogo', 'Python, com blocos'],
    ],
    pinta: [
      ['Dragão verde', 'd-dragao', 'Personagem', 'Personagem, vetor'],
      ['O castelo', 'd-castelo', 'Cenário', 'Cenário, vetor'],
      ['Fantasminha', 'd-fantasma', 'Personagem', 'Personagem, pixel art'],
      ['Fase da floresta que não acaba nunca', 'd-fase', 'Mapa', 'Mapa, pixel art'],
    ],
    molda: [
      ['Casinha', 'm-casa', 'Modelo', 'Modelo'],
      ['Foguete', 'm-foguete', 'Modelo', 'Modelo'],
      ['Castelo', 'm-castelo', 'Modelo', 'Modelo'],
      ['Carro azul', 'm-carro', 'Modelo', 'Modelo'],
    ],
    pensa: [
      ['O sapo e o robô', 'p-sapo', 'No Estúdio', ''],
      ['O foguete', 'p-foguete', '', ''],
      ['O cachorro sumiu', 'p-cao', '', ''],
      ['O gato e a lua', 'p-gato', '', ''],
    ],
    sonora: [
      ['Festa na lua', 's-xilofone', 'Doce', 'Doce'],
      ['Banda da praia', 's-xilofone', 'Brilho', 'Brilho'],
      ['Ninar do gato', 's-xilofone', 'Flauta', 'Flauta'],
      ['Voo do besouro', 's-xilofone', 'Digital', 'Digital'],
    ],
  }
const DO_JOGO = {
  id: 'jogo',
  nome: 'Do jogo “O gato na praia”',
  icone: Gamepad2,
  cor: 'azul',
} as const
const AVULSOS = { id: '', nome: 'Desenhos avulsos', icone: Palette, cor: 'cinza' } as const

const todos: ItemDaGaleria[] = Array.from({ length: cena === 'vazia' ? 0 : 8 }, (_, i) => {
  const [nome, figura, selo, tipo] = CRIACOES[ferramenta][i % 4] as readonly [
    string,
    string,
    string,
    string,
  ]
  return {
    id: `c${i}`,
    nome: i > 3 ? `${nome} 2` : nome,
    updatedAt: Date.now() - i * 1.4 * DIA,
    figura: desenho(figura),
    selo,
    tipo,
    tema: 'personagem',
    ...(faixa === 'visionario' && (ferramenta === 'estudio' || ferramenta === 'pensa')
      ? { versoes: (i % 3) + 1 }
      : {}),
    ...(ferramenta === 'pinta' ? { grupo: i < 3 ? DO_JOGO : AVULSOS } : {}),
    ...(ferramenta === 'estudio' && i === 6
      ? {
          antiga: {
            frase: 'Jogo antigo, guardado inteiro. Peça ajuda para abrir.',
            titulo: 'Este jogo é antigo e não abriu',
            opcoes: [
              {
                id: 'baixar',
                icone: Download,
                cor: 'teal',
                nome: 'Baixar o que está guardado',
                aoEscolher: () => {},
              } as const,
            ],
          },
        }
      : {}),
  }
})

const COMECOS: Record<FerramentaDeCriar, readonly (readonly [string, string, string])[]> = {
  estudio: [
    ['Começar do zero', 'Palco vazio, você monta', 'v-palco'],
    ['Mudar um pronto', 'Já funciona. Troque uma parte', 'v-luz'],
  ],
  pinta: [
    ['Um personagem', 'Para andar no seu jogo', 'd-gatoheroi'],
    ['Um lugar', 'O fundo do seu jogo', 'd-castelo'],
    ['Mudar um pronto', 'Troque cores e partes', 'd-monstro'],
  ],
  molda: [
    ['Começar do zero', 'Você junta as formas', 'm-mesa3d'],
    ['Mudar um pronto', 'Troque peças e cores', 'm-castelo'],
  ],
  pensa: [
    ['Do começo', 'Três quadros: começo, meio e fim', 'p-sapo'],
    ['Mudar uma pronta', 'A história já tem começo', 'p-foguete'],
  ],
  sonora: [
    ['Começar do zero', 'Você escolhe cada som', 's-xilofone'],
    ['Mudar uma pronta', 'Troque as notas e o som', 's-xilofone'],
  ],
}
const nada = () => {}
const comecos: ComecoDaGaleria[] = COMECOS[ferramenta]
  .filter((_, i, tudo) => faixa !== 'faisca' || tudo.length < 3 || i !== 1)
  .map(([nome, frase, arte], i, tudo) => {
    const claro = i === tudo.length - 1
    return {
      id: nome,
      nome:
        faixa === 'faisca'
          ? claro
            ? 'Começar de um modelo'
            : ASSUNTO[ferramenta].novo.faisca
          : nome,
      frase,
      icone: claro ? Copy : Plus,
      claro,
      arte: claro
        ? CRIACOES[ferramenta]
            .slice(0, 3)
            .map(([, figura]) => (
              <img key={figura} src={`/ilustra/explorador/${figura}.svg`} alt="" />
            ))
        : desenho(arte),
      aoEscolher: nada,
    }
  })

function Tela() {
  const [itens, setItens] = useState(cena === 'caixa' ? todos.slice(0, 6) : todos)
  const [tirados, setTirados] = useState<string[]>(
    cena === 'vazia' ? [] : cena === 'caixa' ? ['c6', 'c7'] : ['c7'],
  )
  const falhou = cena === 'falha'
  return (
    <Galeria
      ferramenta={ferramenta}
      faixa={faixa}
      alto={{
        back: { label: 'Voltar para Criar', href: '/criar', onNavigate: nada },
        status: { tone: 'ok', label: 'Guardado', text: 'Guardado na sua conta' },
      }}
      itens={cena === 'espera' || falhou ? null : itens}
      falhou={falhou}
      aoTentar={nada}
      comecos={comecos}
      aoComecar={nada}
      trazer={
        ferramenta === 'pinta' && faixa !== 'construtor' ? (
          <Botao papel="outro" icone={Image}>
            Trazer foto
          </Botao>
        ) : null
      }
      arte={desenho(CRIACOES[ferramenta][0]?.[1] ?? '')}
      aoContinuar={() =>
        ferramenta === 'pensa' ? null : (
          <Botao papel="outro" icone={Blocks} grande>
            Usar num jogo
          </Botao>
        )
      }
      filtros={
        ferramenta === 'pinta'
          ? [
              {
                id: 'tipo',
                rotulo: 'Tipo',
                opcoes: [
                  { id: '', nome: 'Todos' },
                  {
                    id: 'mapa',
                    nome: 'Mapa',
                    mostra: (id) => todos.find((t) => t.id === id)?.selo === 'Mapa',
                  },
                ],
              },
            ]
          : []
      }
      aoAbrir={nada}
      aoRenomear={async (id, nome) =>
        setItens((lista) => lista.map((item) => (item.id === id ? { ...item, nome } : item)))
      }
      aoCopiar={async () => {
        if (cena === 'copia') throw Error('sem internet')
        return 'copia'
      }}
      aoTirar={async (id) => {
        setItens((lista) => lista.filter((item) => item.id !== id))
        setTirados((ids) => [...ids, id])
      }}
      caixa={{
        marcas: tirados.map((itemId, i) => ({
          id: itemId,
          itemId,
          expiresAt: new Date(Date.now() + (12 + i) * DIA).toISOString(),
        })),
        itens: todos,
        aoTrazer: async (id) => {
          setTirados((ids) => ids.filter((outro) => outro !== id))
          setItens((lista) => [...lista, ...todos.filter((item) => item.id === id)])
        },
      }}
      nomesEmUso={new Set(itens.map((item) => item.nome))}
      baixarVarias={ferramenta === 'pinta' ? nada : undefined}
      arquivos={
        ferramenta === 'pinta' || ferramenta === 'molda' ? (
          <>
            <Botao papel="outro" icone={Download}>
              Baixar tudo
            </Botao>
            <Botao papel="outro" icone={Upload}>
              Trazer um arquivo
            </Botao>
          </>
        ) : null
      }
      aoLado={
        ferramenta === 'pensa' && faixa !== 'explorador' ? (
          <Botao papel="outro" icone={Upload}>
            Abrir cópia de um quadro
          </Botao>
        ) : null
      }
      sumiu={cena === 'sumiu' ? { aoEsquecer: nada } : null}
    />
  )
}

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
document.documentElement.dataset.szFaixaPlataforma = faixa
const router = {
  bfcacheId: 'galerias-qa',
  back: nada,
  forward: nada,
  refresh: nada,
  hmrRefresh: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
}
createRoot(root).render(
  <Providers>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId="11111111-1111-4111-8111-111111111111" readOnly>
        <main data-sz-pagina data-tela={ferramenta} className="min-h-dvh bg-background">
          <ExploradorHostDaFerramenta
            viewerId="11111111-1111-4111-8111-111111111111"
            enabled
            voice={false}
            context="Prova"
          >
            <Tela />
          </ExploradorHostDaFerramenta>
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </Providers>,
)
