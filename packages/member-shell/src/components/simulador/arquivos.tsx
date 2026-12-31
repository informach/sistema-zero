import type { MachineFile } from '@sistemazero/core/activity-games/simulador'
import {
  ArquivosEmFiguras,
  Comando,
  type ComandoDaLinha,
  Comandos,
  DetalhesDoArquivo,
  FiguraDeArquivo,
  FolhaDoPc,
  LadoALado,
  ListaDeArquivos,
  Lugares,
  LugarVazio,
  NaMao,
  NOME_DO_TIPO,
  PecaDoPc,
  PerguntaDoPc,
} from '@sistemazero/ui/kids/computador'
import {
  ArrowLeft,
  Check,
  ClipboardPaste,
  Cloud,
  CloudOff,
  Copy,
  FolderOpen,
  FolderPlus,
  History,
  ListChecks,
  Monitor,
  PackageOpen,
  PenLine,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Share2,
  Trash2,
  Undo2,
  Wifi,
  X,
} from 'lucide-react'
import { type FormEvent, type ReactNode, useState } from 'react'
import { usePedidoDaVez } from '../activity-library/games/explorador/pedido-da-vez'
import { Botao, Campo, desde, Janela as JanelaDeAviso, Ladrilho } from '../kids'
import {
  imagemDe,
  Janela,
  naTela,
  nomeDoLugar,
  semInternet,
  type Tela,
  tintasDe,
  useAtalhos,
  useFocoAoNascer,
} from './comum'
import { Figura } from './figura'
import { tocarSom } from './som'

type Modo = 'nova' | 'renomear' | 'compartilhar' | 'versoes' | null

/** Os passos da missão falam desta ação? Decide o que aparece para quem ainda tem poucos comandos. */
const pede = ({ c }: Tela, acao: RegExp) =>
  !!c.steps?.some((p) => p.done.some((d) => acao.test(d.key)))

/** As colunas da lista, do Arquiteto em diante. Só entram as que têm o que mostrar. */
function colunasDe({ s, faixa }: Tela, lugar: string) {
  const alguem = (k: 'size' | 'when' | 'who' | 'status') =>
    s.files.some((f) => f.folder === lugar && f.info?.[k])
  const todas: [string, (f: MachineFile) => string, boolean][] = [
    ['Tipo', (f) => (f.kind === 'pasta' ? undefined : f.note) ?? NOME_DO_TIPO[f.kind], true],
    ['Tamanho', (f) => f.info?.size ?? '', desde(faixa, 'visionario') && alguem('size')],
    ['Quando mudou', (f) => f.info?.when ?? '', alguem('when')],
    ['Quem mudou', (f) => f.info?.who ?? '', desde(faixa, 'visionario') && alguem('who')],
    ['Situação', (f) => f.info?.status ?? '', alguem('status')],
  ]
  return todas.filter(([, , vale]) => vale)
}

export function Arquivos(tela: Tela) {
  if (tela.faixa === 'faisca') return <CaixaDeDesenhos {...tela} />
  return <Pastas {...tela} />
}

function Pastas(tela: Tela) {
  const { c, s, faixa, act, dizer, janela } = tela
  const [ido, irPara] = useState(() => (c.files.some((f) => f.folder === 'pc') ? 'pc' : 'nuvem'))
  const [ids, escolher] = useState<string[]>([])
  const [modo, mudar] = useState<Modo>(null)
  const [aberto, mostrar] = useState('')
  const [varios, juntar] = useState(false)
  const [ondeColar, levarPara] = useState('')
  const [repetido, perguntar] = useState<string | null>(null)
  const [mao, segurar] = useState<'cheia' | 'vazia' | null>(null)

  const pasta = s.files.find((f) => f.id === ido && f.kind === 'pasta' && f.folder !== 'lixo')
  const lugar = pasta || ido === 'nuvem' ? ido : 'pc'
  const raiz = pasta ? pasta.folder : lugar
  const aqui = s.files.filter((f) => f.folder === lugar)
  const escolhidos = aqui.filter((f) => ids.includes(f.id))
  const um = escolhidos.length === 1 ? escolhidos[0] : undefined
  const visto = aqui.find((f) => f.id === aberto)
  const fechado = raiz === 'nuvem' && semInternet(s)
  const comPastas = desde(faixa, 'construtor')
  const emLista = desde(faixa, 'arquiteto')
  const tecla = (t: string) => (emLista ? t : undefined)

  const ir = (para: string) => {
    if (para === 'lixo') return tela.abrir('Lixeira')
    irPara(para)
    escolher([])
    mostrar('')
    mudar(null)
  }
  const abrir = (f: MachineFile) => {
    if (f.kind === 'pasta') return ir(f.id)
    if (!act('abrir', f.id, `${f.name} aberto.`)) return
    if (f.kind === 'som') tocarSom(f.art, s.values.saida)
    if (!tela.ler(f)) mostrar(f.id)
  }
  const pegar = (acao: 'copiar' | 'recortar', qual = escolhidos.map((f) => f.id)) => {
    if (!act(acao, qual.join(','), 'Na mão. Escolha o lugar e cole.')) return
    segurar('cheia')
    levarPara('')
    escolher([])
    mudar(null)
  }
  const excluir = () => {
    if (act('excluir', escolhidos.map((f) => f.id).join(','), 'Na Lixeira.')) escolher([])
  }

  /* ── o que está na mão ── */
  const levados = s.clip.flatMap((k) => s.files.find((f) => f.id === k) ?? [])
  const levando =
    levados.length > 0 &&
    mao !== 'vazia' &&
    (mao === 'cheia' || levados.some((f) => !s.values[`copiou:${f.origin}`]))
  const origem = levados[0]?.folder ?? 'pc'
  const destinos = ['pc', 'nuvem', ...s.files.filter((f) => f.kind === 'pasta').map((f) => f.id)]
    .filter((k) => k !== origem)
    .filter((k) => s.files.find((f) => f.id === k)?.folder !== 'lixo')
  const destino =
    ondeColar || (origem === 'nuvem' ? 'pc' : destinos.length === 1 ? (destinos[0] ?? '') : '')
  const chegada = (para: string, acao: 'colar' | 'trocar' = 'colar') => {
    perguntar(null)
    if (!act(acao, para, `Agora está em ${nomeDoLugar(s, para)}.`)) return
    segurar('vazia')
    irPara(para)
    escolher([])
  }
  const colar = (para: string) => {
    const nomes = s.files.filter((f) => f.folder === para).map((f) => f.name.toLowerCase())
    if (comPastas && levados.some((f) => nomes.includes(f.name.toLowerCase()))) perguntar(para)
    else chegada(para)
  }

  useAtalhos(comPastas && !!janela.emUso, (t) => {
    if (t === 'Escape') {
      if (levando) segurar('vazia')
      else if (modo) mudar(null)
      else return false
      return true
    }
    if (t === 'Ctrl V' && levando && destino) colar(destino)
    else if (levando || !escolhidos.length) return false
    else if (t === 'Ctrl C') pegar('copiar')
    else if (t === 'Ctrl X') pegar('recortar')
    else if (t === 'Delete') excluir()
    else if (t === 'F2' && um) mudar('renomear')
    else return false
    return true
  })

  /** Os arquivos de um lugar: em figuras ou, do Arquiteto em diante, em lista. */
  const listar = (
    onde: string,
    marcados: string[],
    onEscolher: (id: string) => void,
    onAbrir?: (id: string) => void,
    fim?: ReactNode,
  ) => {
    const colunas = emLista ? colunasDe(tela, onde) : []
    const arquivos = s.files
      .filter((f) => f.folder === onde)
      .map((f) => ({ ...naTela(tela, f, marcados), colunas: colunas.map(([, valor]) => valor(f)) }))
    const comum = { rotulo: `Arquivos em ${nomeDoLugar(s, onde)}`, arquivos, onEscolher, onAbrir }
    if (!emLista) return <ArquivosEmFiguras {...comum}>{fim}</ArquivosEmFiguras>
    return arquivos.length ? (
      <ListaDeArquivos {...comum} colunas={['Nome', ...colunas.map(([n]) => n)]}>
        {fim}
      </ListaDeArquivos>
    ) : (
      fim
    )
  }

  /* ══ levar de um lugar para outro ══ */
  if (levando && !fechado) {
    const primeiro = levados[0] as MachineFile
    const nome = levados.length > 1 ? `${levados.length} arquivos` : primeiro.name
    const tintas = tintasDe(c.draw?.colors ?? [])
    const naMao = (
      <NaMao tipo={primeiro.kind} imagem={imagemDe(primeiro, tintas)}>
        {nome} na mão
      </NaMao>
    )
    const largar = (
      <Comando icone={X} soFigura onClick={() => segurar('vazia')}>{`Largar ${nome}`}</Comando>
    )
    if (!comPastas)
      return (
        <Janela
          tela={tela}
          comandos={
            <>
              {naMao}
              {largar}
            </>
          }
        >
          <div className="kz-dois-lugares">
            {(['pc', 'nuvem'] as const).map((k) => (
              <PecaDoPc
                key={k}
                nome={nomeDoLugar(s, k)}
                figura={
                  <Ladrilho
                    icone={k === 'pc' ? Monitor : Cloud}
                    cor={k === 'pc' ? 'cinza' : 'azul'}
                  />
                }
                frase={
                  k === origem
                    ? `${nome} está aqui`
                    : k === 'nuvem'
                      ? 'Abre em qualquer aparelho'
                      : 'Abre mesmo sem internet'
                }
                escolhida={k !== origem}
                disabled={k === origem}
                onClick={() => colar(k)}
              >
                {k === origem ? (
                  <FiguraDeArquivo tipo={primeiro.kind} imagem={imagemDe(primeiro, tintas)} />
                ) : (
                  <span className="kz-lugar-vazio">Colar aqui</span>
                )}
              </PecaDoPc>
            ))}
          </div>
        </Janela>
      )
    // Com outro programa na frente, só o destino fica à vista: o par inteiro tomaria a tela dele.
    const par = tela.janela.emUso
    return (
      <>
        {par ? (
          <Janela
            tela={tela}
            titulo={nomeDoLugar(s, origem)}
            className="kz-programa--par"
            emUso={false}
            lado="esquerda"
          >
            {listar(origem, s.clip, (id) => pegar(s.cut ? 'recortar' : 'copiar', [id]))}
          </Janela>
        ) : null}
        <Janela
          tela={tela}
          titulo={destino ? nomeDoLugar(s, destino) : 'Para onde vai?'}
          className={par ? 'kz-programa--par' : undefined}
          lado={par ? 'direita' : tela.janela.lado}
          onFechar={() => segurar('vazia')}
          onMinimizar={undefined}
          comandos={
            <>
              {naMao}
              {destino ? (
                <Comando
                  icone={ClipboardPaste}
                  tecla={tecla('Ctrl V')}
                  destaque
                  onClick={() => colar(destino)}
                >
                  Colar
                </Comando>
              ) : null}
              {largar}
            </>
          }
        >
          {destinos.length > 1 ? (
            <Lugares
              rotulo="Para onde vai"
              emLinha
              atual={destino}
              onIr={levarPara}
              lugares={destinos.map((k) => ({
                id: k,
                nome: nomeDoLugar(s, k),
                icone: k === 'pc' ? Monitor : k === 'nuvem' ? Cloud : FolderOpen,
                desligado: k === 'nuvem' && semInternet(s),
              }))}
            />
          ) : null}
          {destino ? (
            listar(
              destino,
              [],
              (id) => {
                if (s.files.find((f) => f.id === id)?.kind === 'pasta') levarPara(id)
              },
              undefined,
              <LugarVazio
                cheio={emLista && !s.files.some((f) => f.folder === destino)}
                onClick={() => colar(destino)}
              >
                {s.cut ? `${nome} vem para cá` : 'A cópia aparece aqui'}
              </LugarVazio>,
            )
          ) : (
            <LugarVazio cheio>Toque no lugar que vai receber {nome}.</LugarVazio>
          )}
        </Janela>
        {repetido ? (
          <NomeRepetido
            nome={primeiro.name}
            onFechar={() => perguntar(null)}
            onOsDois={() => chegada(repetido)}
            onTrocar={() => chegada(repetido, 'trocar')}
          />
        ) : null}
      </>
    )
  }

  /* ══ um lugar de cada vez ══ */
  const comando = (
    nome: string,
    icone: ComandoDaLinha['icone'],
    onClick: () => void,
    atalho?: string,
  ): ComandoDaLinha => ({ nome, icone, onClick, tecla: atalho && tecla(atalho) })
  const comandos: ComandoDaLinha[] = []
  const soArquivo = escolhidos.every((f) => f.kind !== 'pasta')
  if (um) comandos.push(comando('Abrir', FolderOpen, () => abrir(um)))
  if (!comPastas) {
    if (um && c.names) comandos.push(comando('Mudar o nome', PenLine, () => mudar('renomear')))
    if (um && (!c.names || pede(tela, /^(pegou|copiou|em:.*:nuvem)/)))
      comandos.push(comando('Copiar', Copy, () => pegar('copiar')))
  } else if (escolhidos.length) {
    if (soArquivo) {
      comandos.push(comando('Copiar', Copy, () => pegar('copiar'), 'Ctrl C'))
      if (!desde(faixa, 'visionario') || pede(tela, /^moveu/))
        comandos.push(comando('Recortar', Scissors, () => pegar('recortar'), 'Ctrl X'))
    }
    if (um) comandos.push(comando('Renomear', PenLine, () => mudar('renomear'), 'F2'))
    if (um?.versions) comandos.push(comando('Versões', History, () => mudar('versoes')))
    if (
      um &&
      um.kind !== 'pasta' &&
      raiz === 'nuvem' &&
      (emLista || !c.steps || pede(tela, /^acesso/))
    )
      comandos.push(comando('Compartilhar', Share2, () => mudar('compartilhar')))
    comandos.push(comando('Excluir', Trash2, excluir, 'Delete'))
  } else if (!fechado) {
    if (!pasta)
      comandos.push(
        comando('Nova pasta', FolderPlus, () => {
          escolher([])
          mudar('nova')
        }),
      )
    if (aqui.length > 1)
      comandos.push({
        ...comando('Escolher vários', ListChecks, () => juntar(!varios)),
        ligado: varios,
      })
  }
  const linha = visto ? (
    <>
      <Comando icone={ArrowLeft} onClick={() => mostrar('')}>
        Voltar aos arquivos
      </Comando>
      {visto.kind === 'som' ? (
        <Comando icone={Play} onClick={() => tocarSom(visto.art, s.values.saida)}>
          Tocar de novo
        </Comando>
      ) : null}
    </>
  ) : modo === 'versoes' ? (
    <Comando icone={ArrowLeft} onClick={() => mudar(null)}>
      Voltar aos arquivos
    </Comando>
  ) : (
    <>
      {pasta ? (
        <Comando icone={ArrowLeft} soFigura onClick={() => ir(pasta.folder)}>
          {`Voltar para ${nomeDoLugar(s, pasta.folder)}`}
        </Comando>
      ) : null}
      {comandos.length ? (
        <Comandos rotulo="O que fazer com o arquivo" comandos={comandos} />
      ) : (
        <span className="kz-apoio">Toque em um arquivo.</span>
      )}
    </>
  )

  return (
    <Janela
      tela={{
        ...tela,
        verEmArquivos: (f) => {
          irPara(f.folder)
          mudar(null)
          mostrar(f.id)
          if (f.kind === 'som') tocarSom(f.art, s.values.saida)
        },
      }}
      titulo={visto ? visto.name : pasta ? `Arquivos, ${pasta.name}` : undefined}
      comandos={linha}
    >
      {visto ? (
        <Visto tela={tela} f={visto} />
      ) : modo === 'versoes' && um?.versions ? (
        <Versoes tela={tela} f={um} aoVoltar={() => mudar(null)} />
      ) : (
        <LadoALado
          lado={
            <Lugares
              atual={raiz}
              onIr={ir}
              lugares={[
                { id: 'pc', nome: 'Este PC', curto: 'PC', icone: Monitor },
                { id: 'nuvem', nome: 'Nuvem', icone: Cloud },
                ...(comPastas && c.apps.includes('Lixeira')
                  ? [
                      {
                        id: 'lixo',
                        nome: 'Lixeira',
                        icone: Trash2,
                        quantos: s.files.filter((f) => f.folder === 'lixo').length,
                      },
                    ]
                  : []),
              ]}
            />
          }
        >
          {fechado ? (
            <SemNuvem tela={tela} aoPc={() => ir('pc')} />
          ) : (
            <>
              {modo === 'nova' || (modo === 'renomear' && um && comPastas) ? (
                <DarNome
                  key={modo + (um?.id ?? '')}
                  rotulo={modo === 'nova' ? 'Nome da pasta' : 'Novo nome'}
                  inicio={modo === 'nova' ? '' : (um?.name ?? '')}
                  aoSair={() => mudar(null)}
                  aoDar={(nome) => {
                    const chave = modo === 'nova' ? `nova:${lugar}` : `renomear:${um?.id}`
                    if (act(chave, nome, `Agora se chama ${nome}.`)) mudar(null)
                  }}
                />
              ) : null}
              {modo === 'compartilhar' && um ? (
                <PerguntaDoPc
                  pergunta={`Quem pode abrir ${um.name}?`}
                  escolhida={
                    { 'Só eu': 'Só eu', Leitura: 'A equipe só lê', Edição: 'A equipe pode mudar' }[
                      s.values[`acesso:${um.id}`] ?? ''
                    ]
                  }
                  respostas={[
                    { texto: 'Só eu' },
                    { texto: 'A equipe só lê' },
                    { texto: 'A equipe pode mudar' },
                  ]}
                  onEscolher={(t) => {
                    const acesso = t === 'Só eu' ? t : t === 'A equipe só lê' ? 'Leitura' : 'Edição'
                    if (act(`acesso:${um.id}`, acesso, t)) mudar(null)
                  }}
                />
              ) : null}
              <div className="kz-com-detalhes">
                {aqui.length ? (
                  listar(
                    lugar,
                    ids,
                    (id) => {
                      mudar(null)
                      const resto = ids.filter((k) => k !== id)
                      escolher(!varios ? [id] : ids.includes(id) ? resto : [...ids, id])
                    },
                    (id) => {
                      const f = aqui.find((k) => k.id === id)
                      if (f) abrir(f)
                    },
                  )
                ) : (
                  <LugarVazio cheio>
                    {pasta
                      ? 'Esta pasta está vazia.'
                      : lugar === 'pc'
                        ? 'Este PC está vazio.'
                        : `A ${nomeDoLugar(s, lugar)} está vazia.`}
                  </LugarVazio>
                )}
                {faixa === 'inventor' && um ? (
                  <DetalhesDoArquivo
                    arquivo={naTela(tela, um, [])}
                    detalhes={[
                      { nome: 'Tipo', valor: NOME_DO_TIPO[um.kind] },
                      ...(
                        [
                          ['Tamanho', 'size'],
                          ['Mudou em', 'when'],
                          ['Quem fez', 'who'],
                          ['Situação', 'status'],
                        ] as const
                      ).flatMap(([nome, k]) =>
                        um.info?.[k]
                          ? [{ nome, valor: um.info[k], destaque: um.info.mark === k }]
                          : [],
                      ),
                    ]}
                  />
                ) : null}
              </div>
              {modo === 'renomear' && um && !comPastas ? (
                <NomesProntos
                  key={um.id}
                  nomes={c.names ?? []}
                  aoDar={(nome) => {
                    if (act(`renomear:${um.id}`, nome, `Agora se chama ${nome}.`)) mudar(null)
                    else dizer('Este nome não serviu. Escolha outro.')
                  }}
                />
              ) : null}
            </>
          )}
        </LadoALado>
      )}
    </Janela>
  )
}

/** O arquivo aberto aqui mesmo, quando a missão não traz o programa dele. */
function Visto({ tela, f }: { tela: Tela; f: MachineFile }) {
  if (f.kind === 'imagem' || f.kind === 'projeto' || f.kind === 'som')
    return (
      <figure className="kz-arquivo-aberto">
        {f.kind === 'som' ? (
          <Figura nome={f.art ?? 'nota'} />
        ) : (
          imagemDe(f, tintasDe(tela.c.draw?.colors ?? []))
        )}
        <figcaption className="kz-nome">{f.name}</figcaption>
        {f.kind === 'som' && f.body ? <p>{f.body}</p> : null}
      </figure>
    )
  return (
    <FolhaDoPc titulo={f.name}>
      {f.body.split(/[~\n]/).map((t, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: os parágrafos não mudam de ordem.
        <p key={i}>{t}</p>
      ))}
    </FolhaDoPc>
  )
}

function SemNuvem({ tela, aoPc }: { tela: Tela; aoPc: () => void }) {
  return (
    <div className="kz-aviso-do-pc">
      <Ladrilho icone={CloudOff} cor="cinza" />
      <b className="kz-nome">A Nuvem precisa de internet</b>
      <p>
        {desde(tela.faixa, 'construtor')
          ? 'Os arquivos dela continuam guardados. O que está em Este PC abre normalmente.'
          : 'O que está em Este PC continua aberto para você.'}
      </p>
      <span className="kz-linha">
        {tela.c.apps.includes('Ajustes') ? (
          <Comando icone={Wifi} onClick={() => tela.abrir('Ajustes')}>
            Ligar a internet
          </Comando>
        ) : null}
        <Comando icone={Monitor} onClick={aoPc}>
          Ir para Este PC
        </Comando>
      </span>
    </div>
  )
}

function DarNome({
  rotulo,
  inicio,
  aoDar,
  aoSair,
}: {
  rotulo: string
  inicio: string
  aoDar: (nome: string) => void
  aoSair: () => void
}) {
  const [nome, escrever] = useState(inicio)
  const campo = useFocoAoNascer<HTMLInputElement>()
  return (
    <form
      className="kz-programa__pe kz-programa__pe--em-cima"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (nome.trim()) aoDar(nome.trim())
      }}
    >
      <Campo
        ref={campo}
        rotulo={rotulo}
        value={nome}
        maxLength={48}
        onChange={(e) => escrever(e.target.value)}
      />
      <Comando icone={Check} tipo="submit" disabled={!nome.trim()}>
        Guardar o nome
      </Comando>
      <Comando icone={X} onClick={aoSair}>
        Cancelar
      </Comando>
    </form>
  )
}

/** "Que nome ajuda mais?": nomes prontos para tocar e um espaço para inventar outro. */
function NomesProntos({
  nomes,
  aoDar,
}: {
  nomes: readonly string[]
  aoDar: (nome: string) => void
}) {
  const [nome, escrever] = useState('')
  const pronto = nomes.includes(nome)
  return (
    <form
      className="kz-carta kz-nomes-prontos"
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (nome.trim()) aoDar(nome.trim())
      }}
    >
      <b className="kz-nome">Que nome ajuda mais?</b>
      <span className="kz-linha">
        {nomes.map((n) => (
          <button
            key={n}
            type="button"
            className="kz-resposta-do-pc"
            aria-pressed={n === nome}
            onClick={() => escrever(n)}
          >
            {n}
          </button>
        ))}
        <input
          className="kz-campo__caixa"
          aria-label="Outro nome"
          placeholder="Outro nome"
          maxLength={48}
          value={pronto ? '' : nome}
          onChange={(e) => escrever(e.target.value)}
        />
        <Comando icone={Check} tipo="submit" destaque={!!nome.trim()} disabled={!nome.trim()}>
          Guardar o nome
        </Comando>
      </span>
    </form>
  )
}

const NomeRepetido = ({
  nome,
  onFechar,
  onOsDois,
  onTrocar,
}: {
  nome: string
  onFechar: () => void
  onOsDois: () => void
  onTrocar: () => void
}) => (
  <JanelaDeAviso
    titulo={`Já existe ${nome} nesta pasta`}
    frase="Você pode ficar com os dois ou trocar o antigo por este."
    ouvir={[
      'Já existe um arquivo com este nome nesta pasta.',
      'Você pode ficar com os dois ou trocar o antigo por este.',
    ]}
    onFechar={onFechar}
    acoes={
      <>
        <Botao papel="seguir" icone={Copy} onClick={onOsDois}>
          Ficar com os dois
        </Botao>
        <Botao papel="outro" icone={RotateCw} onClick={onTrocar}>
          Trocar o antigo
        </Botao>
      </>
    }
  />
)

/** O histórico, com as páginas de cada versão à vista antes de restaurar. */
function Versoes({ tela, f, aoVoltar }: { tela: Tela; f: MachineFile; aoVoltar: () => void }) {
  const versoes = f.versions ?? []
  const atual = tela.s.values[`versao:${f.origin}`] ?? versoes[0]?.id ?? ''
  const [qual, ver] = useState(atual)
  const vista = versoes.find((v) => v.id === qual) ?? versoes[0]
  if (!vista) return null
  const paginas = vista.body.split('~')
  const deAgora = f.body.split('~')
  return (
    <div className="kz-versoes">
      <ol aria-label={`Páginas da versão de ${vista.when}`}>
        {paginas.map((texto, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número da página.
          <li key={i} data-faltava={!deAgora.includes(texto) || undefined}>
            <span>{texto}</span>
            <small>
              Página {i + 1}
              {deAgora.includes(texto) ? '' : ', falta na de agora'}
            </small>
          </li>
        ))}
      </ol>
      <aside aria-label="Versões">
        <b className="kz-nome">Versões</b>
        <ul className="kz-lista-do-pc">
          {versoes.map((v) => (
            <li key={v.id}>
              <button type="button" aria-pressed={v.id === vista.id} onClick={() => ver(v.id)}>
                <History aria-hidden strokeWidth={2.6} />
                <span>
                  <b>{v.when}</b>
                  <small>
                    {v.size}, {v.who}
                  </small>
                </span>
                {v.id === atual ? <small>Atual</small> : null}
              </button>
            </li>
          ))}
        </ul>
        <Comando
          icone={RotateCcw}
          disabled={vista.id === atual}
          onClick={() => {
            if (tela.act(`versao:${f.id}`, vista.id, `Voltou à versão de ${vista.when}.`))
              aoVoltar()
          }}
        >
          Restaurar esta versão
        </Comando>
      </aside>
    </div>
  )
}

/* ══ a Lixeira ══ */
export function Lixeira(tela: Tela) {
  const { s, faixa, act } = tela
  const [escolhido, escolher] = useState('')
  const nela = s.files.filter((f) => f.folder === 'lixo')
  const um = nela.find((f) => f.id === escolhido)
  const estava = (f: MachineFile) => nomeDoLugar(s, s.trash[f.id] ?? 'pc')
  const restaurar = (f: MachineFile) => {
    if (act('restaurar', f.id, `${f.name} voltou para ${estava(f)}.`)) escolher('')
  }
  if (faixa === 'faisca')
    return (
      <Janela tela={tela}>
        <div className="kz-programa__centro">
          <span className="kz-objeto-do-pc" aria-hidden>
            <LixeiraGrande />
          </span>
          {nela.length ? (
            <ArquivosEmFiguras
              rotulo="Desenhos na Lixeira"
              arquivos={nela.map((f) => naTela(tela, f, [escolhido]))}
              onEscolher={(id) => {
                const f = nela.find((x) => x.id === id)
                if (f) restaurar(f)
              }}
            />
          ) : (
            <b className="kz-nome">Tudo voltou!</b>
          )}
        </div>
      </Janela>
    )
  const arquivos = nela.map((f) => ({
    ...naTela(tela, f, [escolhido]),
    nota: `Estava em ${estava(f)}`,
    colunas: [estava(f), f.deleted ?? 'agora'],
  }))
  const comum = {
    rotulo: 'Arquivos na Lixeira',
    arquivos,
    onEscolher: escolher,
    onAbrir: (id: string) => {
      const f = nela.find((x) => x.id === id)
      if (f) restaurar(f)
    },
  }
  return (
    <Janela
      tela={tela}
      comandos={
        um ? (
          <Comando icone={Undo2} onClick={() => restaurar(um)}>
            {desde(faixa, 'construtor') ? 'Restaurar' : 'Trazer de volta'}
          </Comando>
        ) : (
          <span className="kz-apoio">
            {nela.length ? 'Toque no arquivo que vai voltar.' : 'A Lixeira está vazia.'}
          </span>
        )
      }
    >
      {!nela.length ? (
        <LugarVazio cheio>Nada na Lixeira.</LugarVazio>
      ) : desde(faixa, 'arquiteto') ? (
        <ListaDeArquivos {...comum} colunas={['Nome', 'Estava em', 'Excluído']} />
      ) : (
        <ArquivosEmFiguras {...comum} />
      )}
    </Janela>
  )
}

const LixeiraGrande = () => (
  <svg viewBox="0 0 220 230" aria-hidden="true">
    <path d="M34 50h152l-14 164q-2 12-14 12H62q-12 0-14-12z" fill="#c9d4e6" />
    <path d="M34 50h152l-3 34H37z" fill="#aebdd6" />
    <rect x="18" y="28" width="184" height="26" rx="12" fill="#8ea0be" />
    <rect x="80" y="6" width="60" height="26" rx="10" fill="#7486a8" />
    <path
      d="M80 102l6 92M110 102v92M140 102l-6 92"
      stroke="#8ea0be"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
)

/* ══ a caixa de desenhos, na Faísca ══ */
const CORES_DA_CAIXA = [
  ['#4c8dff', '#1343b8', '#76a8ff'],
  ['#ff9d3d', '#a34700', '#ffc07f'],
  ['#38b979', '#0b6b45', '#7ddcae'],
] as const

/** Guardar é tocar no desenho e tocar na caixa. Com nada na mão, tocar na caixa a abre. */
function CaixaDeDesenhos(tela: Tela) {
  const { s, act, dizer } = tela
  const [escolhido, escolher] = useState('')
  const [dentro, entrar] = useState('')
  const caixas = s.files.filter((f) => f.kind === 'pasta' && f.folder === 'pc')
  const soltos = s.files.filter((f) => f.kind !== 'pasta' && f.folder === 'pc')
  const um = soltos.find((f) => f.id === escolhido)
  const caixa = caixas.find((f) => f.id === dentro)
  const ouvir =
    caixa && tela.c.steps?.some((p) => p.done.some(({ key }) => key === 'saida'))
      ? s.files.find((f) => f.folder === caixa.id && f.kind === 'som' && f.art === 'passaro')
      : null
  usePedidoDaVez(
    !tela.janela.emUso || tela.bloqueada
      ? null
      : um
        ? `${um.name}. Agora toque na caixa onde quer guardar.`
        : ouvir && !s.values[`abriu:${ouvir.origin}`]
          ? 'Toque no passarinho para ouvir o canto dele.'
          : null,
  )
  if (caixa) {
    const guardados = s.files.filter((f) => f.folder === caixa.id)
    const visto = guardados.find((f) => s.values.aberto === f.id)
    return (
      <Janela
        tela={tela}
        titulo={caixa.name}
        comandos={
          <>
            <Comando icone={ArrowLeft} onClick={() => entrar('')}>
              Fechar a caixa
            </Comando>
            {visto && !ouvir ? (
              <Comando
                icone={PackageOpen}
                onClick={() => {
                  if (act('mover:pc', visto.id, `${visto.name} voltou para a mesa.`)) entrar('')
                }}
              >
                Tirar da caixa
              </Comando>
            ) : null}
          </>
        }
      >
        {guardados.length ? (
          <div className="kz-programa__centro">
            <ArquivosEmFiguras
              rotulo={`Dentro de ${caixa.name}`}
              arquivos={guardados.map((f) => ({
                ...naTela(tela, f, [visto?.id ?? '']),
                novo: false,
              }))}
              onEscolher={(id) => {
                const f = guardados.find((x) => x.id === id)
                if (!f || !act('abrir', id, f.name)) return
                if (f.kind === 'som') tocarSom(f.art, s.values.saida)
              }}
            />
          </div>
        ) : (
          <LugarVazio cheio>A caixa está vazia.</LugarVazio>
        )}
      </Janela>
    )
  }
  return (
    <Janela tela={tela}>
      <div className="kz-programa__centro">
        {soltos.length ? (
          <ArquivosEmFiguras
            rotulo="Desenhos na mesa"
            arquivos={soltos.map((f) => ({ ...naTela(tela, f, [escolhido]), novo: false }))}
            onEscolher={(id) => escolher(id === escolhido ? '' : id)}
          />
        ) : null}
        <div className="kz-caixas-do-pc">
          {caixas.map((f, i) => {
            const [frente, fundo, borda] = CORES_DA_CAIXA[i % 3] ?? CORES_DA_CAIXA[0]
            const nela = s.files.filter((x) => x.folder === f.id)
            const chegou = nela.find((x) => x.id === s.values.chegou)
            return (
              <button
                key={f.id}
                type="button"
                className="kz-objeto-do-pc"
                aria-label={um ? `Guardar ${um.name} em ${f.name}` : `Abrir ${f.name}`}
                data-caixa={f.id}
                onClick={() => {
                  if (um) {
                    if (act(`mover:${f.id}`, um.id, `${um.name} está guardado.`)) escolher('')
                  } else if (nela.length) entrar(f.id)
                  else dizer('Primeiro, toque em um desenho.')
                }}
              >
                {chegou ? (
                  <span aria-hidden data-chegou>
                    {imagemDe(chegou, tintasDe(tela.c.draw?.colors ?? []))}
                  </span>
                ) : null}
                <svg viewBox="0 0 300 230" aria-hidden="true">
                  <path d="M20 70h260l-18 146q-2 10-12 10H50q-10 0-12-10z" fill={frente} />
                  <path d="M36 70h228l-14 18H50z" fill={fundo} />
                  <rect x="10" y="52" width="280" height="30" rx="12" fill={borda} />
                  <rect x="100" y="108" width="100" height="92" rx="14" fill="#fff" />
                  {f.art ? null : (
                    <path
                      d="M150 126l9 17 19 3-14 13 4 19-18-10-18 10 4-19-14-13 19-3z"
                      fill={frente}
                    />
                  )}
                </svg>
                {f.art ? (
                  <span aria-hidden data-etiqueta>
                    <Figura nome={f.art} />
                  </span>
                ) : null}
                <b className="kz-nome">{f.name}</b>
              </button>
            )
          })}
        </div>
      </div>
    </Janela>
  )
}
