/**
 * A página de amostra: toda peça da plataforma Kids nas sete faixas, com os mesmos exemplos das
 * fichas do design system. `bun run pecas:amostra` escreve `.cache/pecas/index.html`; com
 * `--conferir`, abre o navegador, mede cada peça ao lado da ficha e aponta a diferença.
 */
import { cenaReadyArt, svgDataUrl } from '@sistemazero/core/cena-art'
import { cenaIconColour } from '@sistemazero/core/cena-art/drawers'
import { CENA_ICONS, type CenaIcon } from '@sistemazero/core/cena-art/icons'
import {
  Accessibility,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  CircleUserRound,
  Clapperboard,
  Coins,
  Copy,
  Flag,
  Folder,
  Gamepad2,
  Hand,
  Heart,
  House,
  Lightbulb,
  List,
  Lock,
  Map as Mapa,
  Play,
  Plus,
  Puzzle,
  Redo2,
  Route,
  Send,
  Smartphone,
  Smile,
  Sparkles,
  Table2,
  Target,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import {
  Abas,
  AbasDaTela,
  AvisoCurto,
  AvisoDeFalha,
  Balao,
  Barra,
  BarraDoEditor,
  Botao,
  BotaoComFigura,
  BotaoDeDesenho,
  BotaoDePainel,
  Cabecalho,
  Caixinha,
  Campo,
  Cartao,
  CartaoDeCriacao,
  Convite,
  Desenho,
  desde,
  Escolhas,
  Espera,
  EsperaCurta,
  Estrelas,
  FAIXAS,
  FaixaDeResposta,
  Fechar,
  Festa,
  Foto,
  Guardado,
  Interruptor,
  ItemDoMenu,
  Ladrilho,
  Linha,
  Lista,
  ObjetivosDoProjeto,
  OQueFalta,
  Ouvir,
  Parada,
  Passos,
  Placa,
  Porta,
  Recado,
  Selo,
  Tabela,
  Voltar,
} from '../src/kids'
import {
  ArquivosEmFiguras,
  BarraDoComputador,
  Comandos,
  Computador,
  ListaDeArquivos,
  PerguntaDoPc,
  Programa,
} from '../src/kids/computador'

type Faixa = (typeof FAIXAS)[number]
const nada = () => {}
const zappy = (
  <svg viewBox="0 0 10 10" aria-hidden>
    <circle cx="5" cy="5" r="5" fill="#6d3bf5" />
  </svg>
)
const foto = (
  <svg viewBox="0 0 4 3" aria-hidden>
    <rect width="4" height="3" fill="#bfe3ff" />
  </svg>
)

const MENU = [
  ['Início', House, 'azul'],
  ['Aprender', Route, 'verde'],
  ['Criar', Sparkles, 'roxo'],
  ['Meu espaço', CircleUserRound, 'laranja'],
] as const

export const FICHAS: Record<string, (faixa: Faixa) => ReactNode> = {
  Botao: () => (
    <>
      <Botao papel="seguir" grande>
        Continuar
      </Botao>
      <Botao papel="terminar" grande>
        Conferir
      </Botao>
      <Botao papel="outro" grande icone={Mapa}>
        Voltar ao mapa
      </Botao>
      <Botao papel="denovo">Tentar de novo</Botao>
      <Botao papel="adulto">Chamar um adulto</Botao>
      <Botao papel="seguir" disabled>
        Desligado
      </Botao>
    </>
  ),
  BotaoComFigura: (faixa) => (
    <>
      <BotaoComFigura acao="dica" />
      <BotaoComFigura acao="recomecar" />
      <BotaoComFigura acao="desfazer" />
      <BotaoComFigura acao="ajuda">
        {desde(faixa, 'construtor') ? 'Ajuda' : undefined}
      </BotaoComFigura>
      <BotaoComFigura acao="tirar" />
    </>
  ),
  Voltar: () => <Voltar href="#" para="Aprender" />,
  Fechar: () => <Fechar />,
  Ouvir: () => (
    <>
      <Ouvir />
      <Ouvir redondo />
    </>
  ),
  Abas: () => (
    <>
      <Abas
        rotulo="Como ver"
        aberta="caminho"
        onAbrir={nada}
        abas={[
          { id: 'caminho', nome: 'Caminho', icone: Mapa },
          { id: 'lista', nome: 'Lista', icone: BookOpen },
        ]}
      />
      <Abas
        rotulo="Nível"
        aberta="intermediario"
        onAbrir={nada}
        abas={[
          { id: 'basico', nome: 'Básico' },
          { id: 'intermediario', nome: 'Intermediário' },
          { id: 'avancado', nome: 'Avançado' },
        ]}
      />
    </>
  ),
  AbasDaTela: () => (
    <AbasDaTela
      rotulo="Partes do Estúdio"
      aberta="blocos"
      onAbrir={nada}
      abas={[
        { id: 'blocos', nome: 'Blocos', icone: Puzzle },
        { id: 'jogo', nome: 'Jogo', icone: Gamepad2 },
      ]}
      aoLado={<Ouvir redondo />}
    />
  ),
  Campo: () => (
    <>
      <Campo rotulo="Nome da criação" defaultValue="Meu sapinho" />
      <Campo rotulo="Nome da criação" erro="Escreva um nome." />
    </>
  ),
  Selo: () => (
    <>
      <Selo tipo="feito" icone={Check}>
        Feita
      </Selo>
      <Selo tipo="agora" icone={Play}>
        Agora
      </Selo>
      <Selo icone={Lock}>Trancada</Selo>
      <Selo tipo="novo">Novo</Selo>
      <Selo tipo="premio" icone={Coins}>
        120 moedas
      </Selo>
      <Estrelas acesas={2} />
    </>
  ),
  Guardado: () => (
    <>
      <Guardado estado="guardado" />
      <Guardado estado="guardando" />
      <Guardado estado="aqui" />
      <Guardado estado="falhou" onTentar={nada} />
    </>
  ),
  Escolha: (faixa) => {
    const figura = !desde(faixa, 'arquiteto')
    const opcoes = [
      { id: 'qr', texto: 'Ler o QR', icone: Smartphone, cor: 'azul' },
      { id: 'adulto', texto: 'Falar com um adulto', icone: Users, cor: 'verde' },
      { id: 'foto', texto: 'Apagar a foto', icone: Trash2, cor: 'laranja' },
    ] as const
    return (
      <Escolhas
        rotulo="O que fazer?"
        escolhidas={['adulto']}
        onEscolher={nada}
        opcoes={opcoes.map(({ id, texto, icone, cor }, i) =>
          figura ? { id, texto, figura: { icone, cor } } : { id, texto, letra: 'ABC'[i] },
        )}
      />
    )
  },
  EscolhaComFoto: () => (
    <Escolhas
      rotulo="Qual jogo você quer mostrar?"
      escolhidas={['sapo']}
      onEscolher={nada}
      opcoes={[
        { id: 'sapo', texto: 'Pulo do sapo', foto },
        { id: 'gato', texto: 'Gato na praia', foto: <Foto src={null} icone={Gamepad2} /> },
      ]}
    />
  ),
  Balao: () => (
    <>
      <Balao quem={zappy} ouvir={<Ouvir redondo />}>
        Escolha uma cor e desenhe.
      </Balao>
      <Balao quem={zappy} emCima>
        Escolha uma cor e desenhe.
      </Balao>
      <Balao quem={zappy} largo resposta={{ tipo: 'dica', texto: 'Conte os vagões vazios.' }}>
        Quantos vagões faltam?
      </Balao>
    </>
  ),
  Cabecalho: () => (
    <Cabecalho
      titulo="Minhas criações"
      frase="Tudo o que você fez nas ferramentas."
      voltar={<Voltar href="#" para="Criar" />}
      ouvir={<Ouvir />}
      apoios={
        <button type="button" className="kz-ouvir kz-ouvir--apoios">
          <Desenho icone={Accessibility} />
          <span>Apoios</span>
        </button>
      }
    >
      <Botao papel="outro" icone={Plus}>
        Novo projeto
      </Botao>
    </Cabecalho>
  ),
  Cartao: () => (
    <>
      <Cartao style={{ display: 'flex', flexDirection: 'column', gap: '.5em' }}>
        <h3 className="kz-nome">Meu dia</h3>
        <p className="kz-texto">Você abriu o Pinta e fez uma parada.</p>
        <p className="kz-apoio">hoje</p>
      </Cartao>
      <Cartao cor="laranja">
        <h3 className="kz-nome">Beto</h3>
        <p className="kz-apoio">Faixa Explorador</p>
      </Cartao>
    </>
  ),
  Passos: () => <Passos nomes={['Escolher', 'Combinar', 'Pedir']} atual={1} />,
  Porta: () => <Porta href="#" nome="Criar" frase="12 criações" icone={Sparkles} cor="roxo" />,
  CartaoDeCriacao: (faixa) => (
    <CartaoDeCriacao
      nome="Pega-estrela"
      quando={faixa === 'faisca' ? undefined : 'ontem'}
      foto={foto}
      tipo="Jogo"
      corDoTipo="azul"
      lado={faixa === 'faisca' ? <Ouvir redondo rotulo="Ouvir Pega-estrela" /> : undefined}
      opcoes={{ onAbrir: nada }}
      abrir={(dentro, classe, rotulo) => (
        <a href="#pega" className={classe} aria-label={rotulo}>
          {dentro}
        </a>
      )}
    />
  ),
  Tabela: () => (
    <Tabela
      rotulo="Minhas criações"
      colunas={['Ferramenta', 'Mudou', { nome: 'Situação', fica: true }]}
      grupos={[
        {
          id: 'jogo',
          nome: 'Do jogo “O gato na praia”',
          icone: Gamepad2,
          cor: 'azul',
          linhas: [
            {
              id: 'dragao',
              figura: <Foto src={null} />,
              nome: 'Dragão verde',
              resumo: 'Pinta, hoje',
              celulas: ['Pinta', 'hoje', <Selo key="s">Editável</Selo>],
              abrir: (classe, dentro) => (
                <a href="#dragao" className={classe} aria-label="Abrir Dragão verde">
                  {dentro}
                </a>
              ),
            },
          ],
        },
      ]}
    />
  ),
  TabelaComBotoes: () => (
    <Tabela
      rotulo="Meus desenhos"
      estreita="cartao"
      colunas={['Tipo', 'Mudou']}
      linhas={['Gato laranja', 'O castelo'].map((nome) => ({
        id: nome,
        figura: <Foto src={null} />,
        nome,
        resumo: 'Personagem, ontem',
        celulas: ['Personagem', 'ontem'],
        acoes: (
          <>
            <Botao papel="outro">Nome</Botao>
            <Botao papel="outro">Tirar</Botao>
          </>
        ),
      }))}
    />
  ),
  /* O mesmo cartão no Mural: quem fez, Jogar e o "Gostei". */
  CartaoDoMural: (faixa) => (
    <CartaoDeCriacao
      nome="Pulo do sapo"
      quando="de Beto"
      quem={<Ladrilho icone={CircleUserRound} cor="laranja" />}
      foto={<Foto src={null} icone={Gamepad2} />}
      lado={desde(faixa, 'construtor') ? undefined : <Ouvir redondo rotulo="Ouvir Pulo do sapo" />}
      acoes={
        <>
          <Botao papel="outro" icone={Play}>
            Jogar
          </Botao>
          <Botao papel="outro" icone={Heart} aria-pressed aria-label="Gostei: 12">
            12
          </Botao>
        </>
      }
      abrir={(dentro, classe, rotulo) => (
        <button type="button" className={classe} aria-label={rotulo}>
          {dentro}
        </button>
      )}
    />
  ),
  Janela: () => (
    /* O `<dialog>` só abre com JavaScript: aqui o mesmo miolo, dentro de uma caixa da mesma classe. */
    <div className="kz-janela" style={{ position: 'relative' }}>
      <Fechar className="kz-janela__fechar" />
      <div className="kz-janela__miolo">
        <span className="kz-figura kz-janela__figura" data-zappy="true">
          {zappy}
        </span>
        <div className="kz-janela__titulo">
          <h2 className="kz-secao">Tirar o desenho daqui?</h2>
          <Ouvir redondo />
        </div>
        <p className="kz-janela__frase">Ele fica guardado por 30 dias. Dá para trazer de volta.</p>
        <div className="kz-acoes">
          <BotaoComFigura acao="tirar" />
          <Botao papel="outro">Agora não</Botao>
        </div>
      </div>
    </div>
  ),
  Recado: (faixa) => (
    <Recado
      titulo="O Mural não abriu agora"
      figura={zappy}
      ouvir={<Ouvir redondo />}
      acoes={
        <>
          <Botao papel="denovo">Tentar de novo</Botao>
          {desde(faixa, 'construtor') ? null : <Botao papel="adulto">Chamar um adulto</Botao>}
        </>
      }
    >
      As suas criações continuam guardadas.
    </Recado>
  ),
  Espera: () => (
    <>
      <Espera titulo="Abrindo o jogo" zappy={zappy} icone={Gamepad2} cor="azul" />
      <EsperaCurta>Buscando mais jogos</EsperaCurta>
    </>
  ),
  AvisoCurto: () => (
    <AvisoCurto acao={{ nome: 'Trazer de volta', onClick: nada }}>
      Tirei o desenho daqui.
    </AvisoCurto>
  ),
  AvisoDeFalha: () => (
    <AvisoDeFalha>Não deu para enviar agora. O que você contou continua aqui.</AvisoDeFalha>
  ),
  FaixaDeResposta: () => (
    <>
      <FaixaDeResposta
        certa
        ouvir={<Ouvir redondo />}
        acao={<Botao papel="seguir">Continuar</Botao>}
      >
        O passarinho chegou ao ninho.
      </FaixaDeResposta>
      <FaixaDeResposta
        certa={false}
        ouvir={<Ouvir redondo />}
        acao={<Botao papel="denovo">Tentar de novo</Botao>}
      >
        Veja a cor do ninho e tente outra vez.
      </FaixaDeResposta>
    </>
  ),
  Parada: () => (
    <>
      <Parada nome="Acenda o farol" numero={1} icone={Lightbulb} cor="verde" estrelas={3} />
      <Parada nome="Onde guardar?" numero={2} icone={House} cor="roxo" estrelas={1} agora />
      <Parada nome="Desafio final" icone={Flag} cor="laranja" estrelas={0} />
      <Convite href="#" acao="Continuar" nome="Onde guardar?" />
    </>
  ),
  BarraDoLugar: () => (
    <Barra rotulo="Mapa">
      <Voltar href="#" para="as bibliotecas" />
      <Placa nome="Vila da Computação" lugar="Computação, nível básico" cor="roxo" icone={House} />
      <span className="kz-linha kz-solto">
        <button type="button" className="kz-ouvir kz-ouvir--apoios">
          <Desenho icone={Users} />
          Para o adulto
        </button>
        <Ouvir redondo />
      </span>
    </Barra>
  ),
  BarraDoEditor: (faixa) => (
    <BarraDoEditor
      voltar={<Voltar href="#" para="Aprender" />}
      nome="Meu sapinho"
      onMudarNome={nada}
      guardado={<Guardado estado="guardado" />}
      meio={
        <BotaoComFigura icone={Smile} cor="amarelo">
          Carinhas
        </BotaoComFigura>
      }
      fim={
        <Botao papel="terminar" type="button">
          Pronto!
        </Botao>
      }
    >
      {desde(faixa, 'construtor') && faixa !== 'realizador' ? (
        <BotaoDePainel icone={List}>Plano</BotaoDePainel>
      ) : null}
      {desde(faixa, 'arquiteto') ? null : (
        <BotaoComFigura acao="ajuda">{faixa === 'faisca' ? 'Me ajuda' : 'Ajuda'}</BotaoComFigura>
      )}
      <BotaoDeDesenho rotulo="Desfazer" icone={Undo2} />
      {faixa === 'faisca' ? null : <BotaoDeDesenho rotulo="Refazer" icone={Redo2} />}
    </BarraDoEditor>
  ),
  Festa: () => (
    <Festa
      titulo="Você completou a trilha!"
      figura={zappy}
      acoes={
        <Botao papel="seguir" grande>
          Continuar
        </Botao>
      }
    />
  ),
  TelaDoAdulto: (faixa) =>
    desde(faixa, 'arquiteto') ? null : (
      /* Como na Janela: o miolo, sem abrir o `<dialog>`. */
      <div className="kz-adulto" style={{ position: 'relative', width: 'auto', height: 'auto' }}>
        <div className="kz-adulto__miolo">
          <span className="kz-adulto__figura">{zappy}</span>
          <div className="kz-adulto__texto">
            <h2 className="kz-titulo">Preciso de um adulto aqui!</h2>
            <p>Mostre esta tela para alguém da sua família.</p>
            <div className="kz-acoes">
              <Botao papel="seguir" icone={Users}>
                Um adulto está aqui
              </Botao>
              <Botao papel="outro">Não precisa mais</Botao>
            </div>
          </div>
        </div>
      </div>
    ),
  Interruptor: () => (
    <Lista juntas>
      <Interruptor nome="Botões maiores" ligado onMudar={nada} />
      <Interruptor nome="Menos movimento" ligado={false} onMudar={nada} />
    </Lista>
  ),
  Caixinha: () => (
    <div>
      <Caixinha checked onChange={nada}>
        Não coloquei meu nome nem minha escola
      </Caixinha>
      <Caixinha checked={false} onChange={nada}>
        Quero que a turma jogue
      </Caixinha>
    </div>
  ),
  Lista: () => (
    <Lista>
      <Linha nome="Trilhas em Aprender" frase="Um caminho." icone={Route} cor="verde" />
      <Linha
        como="a"
        href="#lista"
        nome="Meus certificados"
        frase="De cada curso feito."
        icone={Award}
        cor="roxo"
      />
    </Lista>
  ),
  Menu: (faixa) => (
    <nav aria-label="Menu" className="kz-menu" style={{ maxWidth: 'var(--fx-menu)' }}>
      <div className="kz-menu__lista" style={{ padding: '22px 16px' }}>
        {MENU.map(([nome, icone, cor]) => (
          <ItemDoMenu key={nome} href="#menu" icone={icone} cor={cor} atual={nome === 'Aprender'}>
            {nome}
          </ItemDoMenu>
        ))}
        {desde(faixa, 'construtor') ? (
          <details open className="kz-menu__grupo">
            <ItemDoMenu
              como="summary"
              icone={Users}
              cor="rosa"
              lado={<Desenho icone={ChevronDown} traco={2.75} />}
            >
              Comunidade
            </ItemDoMenu>
            <ul className="kz-menu__dentro">
              <li>
                <ItemDoMenu href="#menu">Mural</ItemDoMenu>
              </li>
              <li>
                <ItemDoMenu href="#menu">Clube</ItemDoMenu>
              </li>
            </ul>
          </details>
        ) : null}
      </div>
    </nav>
  ),
  OQueFalta: (faixa) => {
    const primeiras = !desde(faixa, 'construtor')
    const ouvir = primeiras ? <Ouvir redondo /> : null
    const comConta = desde(faixa, 'inventor')
    const VIDEO = { id: 'video', icone: Clapperboard, cor: 'azul', nome: 'Assista' } as const
    const FACA = { id: 'faca', icone: Hand, cor: 'verde', nome: 'Faça você' } as const
    const ALVO = { id: 'alvo', icone: Target, cor: 'roxo', nome: 'Objetivos' } as const
    const ENVIE = { id: 'envie', icone: Send, cor: 'azul', nome: 'Envie' } as const
    return (
      <>
        <OQueFalta
          passos={[
            { ...VIDEO, estado: 'agora', quanto: 0.4 },
            { ...FACA, estado: 'depois' },
          ]}
          frase="Veja o vídeo até o fim"
          conta={comConta ? '40%' : null}
          ouvir={ouvir}
        />
        <OQueFalta
          passos={[
            { ...VIDEO, estado: 'feito', quanto: 1 },
            { ...ALVO, estado: 'agora' },
            { ...ENVIE, estado: 'depois' },
          ]}
          frase="Cumpra os objetivos e verifique o seu projeto"
          ouvir={ouvir}
        />
        <OQueFalta
          pronta
          figura={{ icone: Check, cor: 'verde' }}
          frase="Tudo pronto nesta parte. Pode seguir!"
          ouvir={ouvir}
        />
      </>
    )
  },
  Objetivos: (faixa) => {
    const primeiras = !desde(faixa, 'construtor')
    const ouvir = primeiras ? <Ouvir /> : null
    const itens = (
      [
        ['a', 'O gato chegou à estrela.', ['pronta:gato', 'encostar', 'pronta:estrela'], 'feito'],
        ['b', 'O gato pula quando você toca nele.', ['pronta:gato', 'toque', 'pular'], 'quase'],
        ['c', 'O pulo está dentro do Repetir.', ['repetir', 'pular'], 'falta'],
      ] as const
    ).map(([id, texto, nomes, estado]) => ({
      id,
      texto,
      estado,
      lido: 'estado',
      figuras: primeiras ? figuras(...nomes) : undefined,
      ouvir: primeiras ? <Ouvir redondo /> : undefined,
    }))
    const comum = {
      titulo: 'Objetivos do projeto',
      conta: '1 de 3 cumpridos',
      onAbrir: () => {},
      comSelo: !primeiras,
      comFiguras: primeiras,
      objetivos: itens,
      ouvir,
      acao: <Botao papel="projeto">Verificar projeto</Botao>,
    }
    return (
      <>
        <ObjetivosDoProjeto {...comum} aberta={false} verificado={false} />
        <ObjetivosDoProjeto {...comum} aberta verificado />
        <ObjetivosDoProjeto {...comum} cheia aberta={false} verificado />
      </>
    )
  },
  Computador: (faixa) => {
    const programas = [
      { id: 'arquivos', nome: 'Arquivos', icone: Folder, cor: 'azul' as const },
      { id: 'planilha', nome: 'Planilha', icone: Table2, cor: 'verde' as const },
    ]
    const arquivos = [
      { id: 'mapa', nome: 'Mapa', tipo: 'texto' as const, escolhido: true, colunas: ['Texto'] },
      { id: 'fotos', nome: 'Fotos', tipo: 'pasta' as const, colunas: ['Pasta'] },
    ]
    const comum = { rotulo: 'Arquivos', arquivos, onEscolher: () => {} }
    return (
      <>
        <Computador
          faixa={faixa}
          barra={
            <BarraDoComputador
              programas={programas}
              abertos={['arquivos']}
              atual="arquivos"
              onAbrir={() => {}}
              menuAberto={false}
              onMenu={() => {}}
              internet
              hora="10:20"
              ampliado={false}
              onAmpliar={() => {}}
            />
          }
        >
          <div className="kz-janelas">
            <Programa
              programa={programas[0] as (typeof programas)[number]}
              emUso
              onFechar={() => {}}
              comandos={
                <Comandos
                  rotulo="O que fazer com o arquivo"
                  comandos={[
                    { nome: 'Abrir', icone: Folder, onClick: () => {} },
                    { nome: 'Copiar', icone: Copy, onClick: () => {} },
                  ]}
                />
              }
            >
              {desde(faixa, 'arquiteto') ? (
                <ListaDeArquivos {...comum} colunas={['Nome', 'Tipo']} />
              ) : (
                <ArquivosEmFiguras {...comum} />
              )}
            </Programa>
          </div>
        </Computador>
        <PerguntaDoPc
          pergunta="Quantos votos?"
          respostas={[{ texto: '14' }, { texto: '16' }, { texto: '17' }]}
          escolhida="16"
          onEscolher={() => {}}
        />
      </>
    )
  },
  MenuDoCelular: () => (
    <nav
      aria-label="Menu"
      className="kz-menu kz-menu--barra"
      style={{ display: 'flex', gap: 4, padding: 8, maxWidth: 390 }}
    >
      {MENU.map(([nome, icone, cor]) => (
        <ItemDoMenu key={nome} href="#menu" icone={icone} cor={cor} atual={nome === 'Aprender'}>
          {nome}
        </ItemDoMenu>
      ))}
    </nav>
  ),
}

/** O objetivo em figuras: o personagem e os blocos, na cor da gaveta de cada um. */
const figuras = (...nomes: readonly string[]) =>
  nomes.map((nome) => {
    const arte = cenaReadyArt(nome)
    return arte ? (
      <img key={nome} src={svgDataUrl(arte.svg)} alt="" />
    ) : (
      <span
        key={nome}
        className="kz-ladrilho"
        style={{ background: cenaIconColour(nome as CenaIcon) }}
      >
        <img src={CENA_ICONS[nome as CenaIcon]} alt="" />
      </span>
    )
  })

export function Amostra({ so }: { so?: readonly string[] }) {
  return (
    <main>
      {Object.entries(FICHAS)
        .filter(([nome]) => !so?.length || so.includes(nome))
        .map(([nome, ficha]) => (
          <section key={nome} id={nome}>
            <h2>{nome}</h2>
            <div className="grade">
              {FAIXAS.map((faixa) => (
                <Fragment key={faixa}>
                  <div className="cel" data-band={faixa}>
                    <small>{faixa}</small>
                    <div className="exemplos">{ficha(faixa)}</div>
                  </div>
                </Fragment>
              ))}
            </div>
          </section>
        ))}
    </main>
  )
}
