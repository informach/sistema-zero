import {
  casasDoDesenho,
  coresDaMissao,
  marcados,
  painelDoTipo,
  papelEmBranco,
  quantosSlides,
} from '@sistemazero/core/activity-games/simulador'
import {
  Comando,
  FolhaDoPc,
  LugarVazio,
  PecaDoPc,
  Quadradinhos,
  SlideDoPc,
} from '@sistemazero/ui/kids/computador'
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  Circle,
  Cloud,
  Eraser,
  FileImage,
  Folder,
  Minus,
  Monitor,
  Play,
  Pointer,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { type ChangeEvent, Fragment, type ReactNode, useEffect, useRef, useState } from 'react'
import { Campo, CampoDeLista, desde, Desenho as Icone, Numero } from '../kids'
import { useLearningEntry } from '../learning-entry'
import { useLearningExecution } from '../learning-execution-context'
import { abertoEm, Janela, semInternet, type Tela, tintasDe, useAtalhos } from './comum'
import { Figura } from './figura'

type NomeDoEditor = 'Texto' | 'Desenho' | 'Slides'
const TIPO = { Texto: 'texto', Desenho: 'projeto', Slides: 'slides' } as const

/** O nome, o lugar e o que está no editor. `salvar` é o mesmo no botão e no Ctrl S. */
function useSalvar(tela: Tela, editor: NomeDoEditor, body: string, sugerido = '') {
  const { s, act } = tela
  const [escolhido, escolher] = useState('')
  const lugares = [
    { id: 'pc', nome: 'Este PC', icone: Monitor },
    ...(semInternet(s) ? [] : [{ id: 'nuvem', nome: 'Nuvem', icone: Cloud }]),
    ...s.files
      .filter((f) => f.kind === 'pasta' && f.folder === 'pc')
      .map((f) => ({ id: f.id, nome: f.name, icone: Folder })),
  ]
  // Quem abriu um arquivo guarda de volta no lugar dele.
  const meu = s.values[`aberto:${editor}`] ?? s.values.aberto
  const aberto = s.files.find((f) => f.id === meu && f.kind === TIPO[editor])
  const lugar =
    lugares.find((l) => l.id === (escolhido || aberto?.folder)) ??
    (lugares[0] as (typeof lugares)[number])
  const nome = s.values[`nomeEditor:${editor}`] ?? sugerido
  const salvar = (tipo: string = TIPO[editor], como = nome, corpo = body) => {
    if (!como.trim()) {
      tela.dizer('Dê um nome ao arquivo antes de salvar.')
      return false
    }
    // O projeto e a imagem dele têm nomes diferentes: um continua editável, a outra vai para fora.
    const arquivo = tipo === 'imagem' ? `${como.trim().slice(0, 40)}.png` : como.trim()
    return act(`salvar:${lugar.id}`, [tipo, arquivo, corpo].join('|'), `Salvo em ${lugar.nome}.`)
  }
  useAtalhos(!!tela.janela.emUso && desde(tela.faixa, 'construtor'), (tecla) => {
    if (tecla !== 'Ctrl S') return false
    salvar()
    return true
  })
  return {
    salvar,
    pe: (palavra = 'Salvar', fim?: ReactNode) => (
      <form
        className="kz-programa__pe"
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <Campo
          rotulo="Nome do arquivo"
          value={nome}
          maxLength={40}
          onChange={(e) => act('nome', `${editor}|${e.target.value.replaceAll('|', '')}`)}
        />
        <CampoDeLista
          rotulo="Guardar em"
          value={lugar.id}
          onChange={(e) => escolher(e.target.value)}
        >
          {lugares.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </CampoDeLista>
        {fim}
        <Comando
          icone={Save}
          tipo="submit"
          tecla={desde(tela.faixa, 'arquiteto') ? 'Ctrl S' : undefined}
        >
          {palavra}
        </Comando>
      </form>
    ),
  }
}

/** No Explorador, guardar é tocar em um nome pronto. */
function GuardarComNome({ tela, aoGuardar }: { tela: Tela; aoGuardar: (nome: string) => void }) {
  const nomes = tela.c.names ?? []
  const [nome, escolher] = useState('')
  if (!nomes.length) return null
  return (
    <div className="kz-programa__pe" data-em-linha>
      <b className="kz-nome">Nome:</b>
      {nomes.map((n) => (
        <button
          key={n}
          type="button"
          className="kz-resposta-do-pc"
          aria-pressed={n === nome}
          onClick={() => escolher(n)}
        >
          {n}
        </button>
      ))}
      <Comando icone={Save} disabled={!nome} destaque={!!nome} onClick={() => aoGuardar(nome)}>
        Guardar
      </Comando>
    </div>
  )
}

/* ══ Texto ══ */
// O simulador também roda em navegadores ES2022. A ordem dos arquivos é a
// da máquina do aluno e precisa permanecer intacta ao localizar a última versão.
export function ultimoAvisoDaFeira(arquivos: Tela['s']['files']) {
  for (let i = arquivos.length - 1; i >= 0; i--) {
    const f = arquivos[i]
    if (f?.kind === 'texto' && f.id !== 'antigo' && f.folder === 'pc') return f.body
  }
  return undefined
}

export function Texto(tela: Tela) {
  const { c, s, act, faixa } = tela
  const comecos = c.write?.lines
  const pessoa = useLearningEntry()?.viewerId
  const aula = useLearningExecution()
  const perfil = tela.perfilLivre ?? pessoa ?? aula?.viewerId
  const chave = perfil ? `sz:aviso-feira:${perfil}` : null
  const [publico, divulgar] = useState(0)
  const [leitura, retomar] = useState<{ chave: string; texto: string } | null>(null)
  const aviso = leitura?.chave === chave ? leitura.texto : null
  useEffect(() => {
    if (!chave || c.id !== 'aq-0-12-4') return
    const texto = ultimoAvisoDaFeira(s.files)
    if (!texto) return
    try {
      localStorage.setItem(chave, texto)
    } catch {
      /* A prévia também funciona sem armazenamento. */
    }
  }, [chave, c.id, s.files])
  useEffect(() => {
    if (!chave || c.id !== 'aq-0-13-3') return
    try {
      retomar({ chave, texto: localStorage.getItem(chave) ?? '' })
    } catch {
      retomar(null)
    }
  }, [chave, c.id])
  const body = s.values['rascunho:Texto'] ?? ''
  const forte = s.values.formato === 'forte'
  const { pe, salvar } = useSalvar(tela, 'Texto', body, c.write?.name)
  const negrito = () => act('formato', forte ? 'normal' : 'forte')
  useAtalhos(!!tela.janela.emUso && desde(faixa, 'construtor'), (tecla) => {
    if (tecla !== 'Ctrl B') return false
    negrito()
    return true
  })

  const blocos = c.write?.blocks
  if (blocos) {
    const postos = marcados(s.values, 'blocos')
    const frase = postos.map((i) => blocos[Number(i)] ?? '').join(' ')
    return (
      <Janela tela={tela}>
        <FolhaDoPc titulo={c.write?.title}>
          <div className="kz-frase-do-pc" aria-live="polite">
            {postos.map((i) => (
              <button
                key={i}
                type="button"
                aria-label={`Tirar ${blocos[Number(i)]}`}
                onClick={() => act('bloco', i)}
              >
                {blocos[Number(i)]}
              </button>
            ))}
            {postos.length < blocos.length ? (
              <p>{postos.length ? 'Falta uma parte' : 'Toque nas palavras'}</p>
            ) : null}
          </div>
        </FolhaDoPc>
        <div className="kz-palavras-para-montar" role="group" aria-label="Palavras">
          {blocos.map((t, i) => (
            <button
              key={t}
              type="button"
              className="kz-resposta-do-pc"
              data-usada={postos.includes(String(i)) || undefined}
              disabled={postos.includes(String(i))}
              onClick={() => act('bloco', i)}
            >
              {t}
            </button>
          ))}
        </div>
        {postos.length === blocos.length ? (
          <GuardarComNome
            tela={tela}
            aoGuardar={(nome) => {
              // A frase vai junto: o rascunho desta tela só chega no próximo desenho dela.
              if (act('rascunho:Texto', frase)) salvar('texto', nome, frase)
            }}
          />
        ) : null}
      </Janela>
    )
  }

  const lendo = abertoEm(s, 'lendo:Texto')
  // Um arquivo de outra pessoa pode não ter os começos: aí a folha é uma só.
  const linhas = body.split('\n')
  const emLinhas =
    comecos && (!body || comecos.every((k, i) => (linhas[i] ?? '').startsWith(k))) ? comecos : null
  return (
    <Janela
      tela={tela}
      titulo={s.values['nomeEditor:Texto'] ? `Texto, ${s.values['nomeEditor:Texto']}` : undefined}
      comandos={
        <Comando
          icone={Bold}
          ligado={forte}
          tecla={desde(faixa, 'arquiteto') ? 'Ctrl B' : undefined}
          onClick={negrito}
        >
          Negrito
        </Comando>
      }
    >
      {lendo ? (
        <section className="kz-carta kz-carta--cheia" aria-label={lendo.name}>
          <b className="kz-nome">{lendo.name}</b>
          <p>{lendo.body}</p>
        </section>
      ) : null}
      {c.id === 'aq-0-13-3' && (
        <aside className="kz-carta">
          <strong>Aviso da feira</strong>
          <p>
            {aviso ||
              'Dia 18, portão sul, das 9 às 16 horas. Organização da feira e administração do prédio.'}
          </p>
          <small>
            IBGE · PNAD Contínua TIC · usuários de internet · variação entre 2019 e 2024 · Norte
            +18,2 p.p. · Nordeste +17,2 p.p.
          </small>
        </aside>
      )}
      {c.id === 'aq-0-12-4' && (
        <aside className="kz-carta">
          <strong>Prévia local · {publico ? 'duas turmas' : 'uma equipe'}</strong>
          <p>{body || 'Escreva a correção para visualizar.'}</p>
          <label>
            Simular alcance
            <select value={publico} onChange={(e) => divulgar(+e.target.value)}>
              <option value="0">Equipe · 4 leitores</option>
              <option value="1">Mural · 48 leitores</option>
            </select>
          </label>
        </aside>
      )}
      {emLinhas && c.write?.sugestoes && (
        <details>
          <summary>Usar trechos editáveis</summary>
          {c.write.sugestoes.map((frase, i) => (
            <button
              type="button"
              className="kz-resposta-do-pc"
              disabled={tela.bloqueada}
              key={frase}
              onClick={() =>
                act(
                  'rascunho:Texto',
                  emLinhas
                    .map((rotulo, j) => (j === i ? `${rotulo} ${frase}` : linhas[j] || rotulo))
                    .join('\n'),
                )
              }
            >
              {frase}
            </button>
          ))}
        </details>
      )}
      <FolhaDoPc titulo={c.write?.title} forte={forte}>
        {emLinhas ? (
          emLinhas.map((comeco, i) => (
            <label key={comeco}>
              {comeco}
              <textarea
                rows={2}
                value={(linhas[i] ?? '').slice(comeco.length).replace(/^ /, '')}
                maxLength={Math.floor(300 / emLinhas.length)}
                onChange={(e) =>
                  act(
                    'rascunho:Texto',
                    emLinhas
                      .map((k, n) =>
                        n === i
                          ? `${k} ${e.target.value.replaceAll('\n', ' ')}`
                          : (linhas[n] ?? '') || k,
                      )
                      .join('\n'),
                  )
                }
              />
            </label>
          ))
        ) : (
          <textarea
            aria-label="Texto"
            placeholder="Escreva aqui"
            rows={6}
            value={body}
            maxLength={320}
            onChange={(e) => act('rascunho:Texto', e.target.value)}
          />
        )}
      </FolhaDoPc>
      {pe()}
    </Janela>
  )
}

/* ══ Desenho ══ */
const FAIXA = Array.from({ length: 32 }, (_, i) => i + 16)
const CIRCULO = [11, 12, 18, 21, 25, 30, 33, 38, 42, 45, 51, 52]

export function Desenho(tela: Tela) {
  const { c, s, act, faixa } = tela
  const cores = coresDaMissao(c)
  const tintas = tintasDe(cores)
  const lado = Math.sqrt(casasDoDesenho(c))
  const pintura = s.values['rascunho:Desenho'] ?? papelEmBranco(c)
  const [cor, escolher] = useState(1)
  const { pe, salvar } = useSalvar(tela, 'Desenho', pintura, c.names?.[0])
  const formas = desde(faixa, 'construtor') && lado === 8
  const mudar = (casas: readonly number[]) =>
    act(
      'rascunho:Desenho',
      [...pintura].map((n, i) => (casas.includes(i) ? String(cor) : n)).join(''),
    )
  return (
    <Janela tela={tela}>
      <div className="kz-programa__centro">
        {c.draw?.model ? (
          <figure className="kz-modelo-do-desenho">
            <Quadradinhos
              rotulo="O desenho para copiar"
              pintura={c.draw.model}
              tintas={tintas}
              lado={lado}
              pequeno
            />
            <figcaption className="kz-nome">Faça igual</figcaption>
          </figure>
        ) : null}
        <Quadradinhos
          rotulo="A sua folha"
          pintura={pintura}
          tintas={tintas}
          lado={lado}
          onPintar={(i) => act('traco', i.toString(16).padStart(2, '0') + cor)}
        />
        <div className="kz-cores-e-formas">
          {faixa === 'faisca' ? null : <b className="kz-nome">Cores</b>}
          <div className="kz-tintas-do-pc" role="group" aria-label="Cores">
            {tintas.map((t, i) => (
              <button
                key={t.nome}
                type="button"
                className="kz-comando"
                aria-pressed={cor === i + 1}
                onClick={() => escolher(i + 1)}
              >
                <i style={{ background: t.cor }} aria-hidden />
                {t.nome}
              </button>
            ))}
            <Comando icone={Eraser} ligado={cor === 0} onClick={() => escolher(0)}>
              {faixa === 'faisca' ? 'Apagar' : 'Borracha'}
            </Comando>
          </div>
          {formas ? (
            <>
              <b className="kz-nome">Formas</b>
              <div className="kz-tintas-do-pc" role="group" aria-label="Formas">
                <Comando icone={Minus} onClick={() => mudar(FAIXA)}>
                  Faixa
                </Comando>
                <Comando icone={Circle} onClick={() => mudar(CIRCULO)}>
                  Círculo
                </Comando>
                <Comando
                  icone={Trash2}
                  disabled={!/[1-9]/.test(pintura)}
                  onClick={() => act('rascunho:Desenho', papelEmBranco(c), 'Folha limpa.')}
                >
                  Limpar
                </Comando>
              </div>
            </>
          ) : null}
        </div>
      </div>
      {desde(faixa, 'construtor') ? (
        pe(
          'Salvar o projeto',
          <Comando icone={FileImage} onClick={() => salvar('imagem')}>
            Exportar imagem
          </Comando>,
        )
      ) : faixa === 'explorador' ? (
        <GuardarComNome tela={tela} aoGuardar={(nome) => salvar('projeto', nome)} />
      ) : null}
    </Janela>
  )
}

/* ══ Slides ══ */
export function Slides(tela: Tela) {
  const historia = painelDoTipo(tela.c, 'historia')
  if (historia) return <Historia tela={tela} quadros={historia.quadros} />
  return tela.c.slides?.choices ? <Cartazes {...tela} /> : <Apresentador {...tela} />
}

const textosDosSlides = ({ c, s }: Tela) => {
  const rascunho = s.values['rascunho:Slides']?.split('~')
  return Array.from(
    { length: quantosSlides(c) },
    (_, i) => rascunho?.[i] ?? c.slides?.ready?.[i] ?? '',
  )
}
const figuraDoSlide = ({ c }: Tela, i: number) => {
  const nome = c.slides?.art?.[i]
  return nome ? <Figura nome={nome} /> : undefined
}

function Apresentador(tela: Tela) {
  const { c, s, act, faixa } = tela
  const textos = textosDosSlides(tela)
  const body = textos.join('~')
  const [qual, ir] = useState(() => Math.max(0, textos.indexOf('')))
  const [passando, passar] = useState(false)
  const { pe } = useSalvar(tela, 'Slides', body, c.slides?.name)
  const pedidos = c.slides?.asks ?? ['O assunto', 'Sua ideia']
  if (passando)
    return (
      <Apresentacao total={textos.length} aoSair={() => passar(false)} sair="Sair da apresentação">
        {(i) => (
          <SlideDoPc texto={textos[i] ?? ''} numero={i + 1} figura={figuraDoSlide(tela, i)} />
        )}
      </Apresentacao>
    )
  const nome = s.values['nomeEditor:Slides'] ?? c.slides?.name
  return (
    <Janela tela={tela} titulo={nome ? `Slides, ${nome}` : undefined}>
      <div className="kz-slides-do-pc">
        <ol aria-label="Slides">
          {textos.map((t, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número do slide.
            <li key={i}>
              <button type="button" aria-pressed={i === qual} onClick={() => ir(i)}>
                <b>{i + 1}</b>
                <SlideDoPc texto={t} numero={i + 1} figura={figuraDoSlide(tela, i)} />
              </button>
            </li>
          ))}
        </ol>
        <SlideDoPc
          texto={textos[qual] ?? ''}
          numero={qual + 1}
          figura={figuraDoSlide(tela, qual)}
          vazio={pedidos[qual]}
        />
        <Campo
          key={qual}
          rotulo={pedidos[qual] ?? `Slide ${qual + 1}`}
          linhas={desde(faixa, 'arquiteto') ? 5 : 4}
          maxLength={100}
          value={textos[qual] ?? ''}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
            act(
              'rascunho:Slides',
              textos
                .map((t, i) => (i === qual ? e.target.value.replace(/[~\n]/g, ' ') : t))
                .join('~'),
            )
          }
        />
      </div>
      {pe(
        'Salvar',
        <Comando
          icone={Play}
          onClick={() => {
            if (act('apresentar', body)) passar(true)
          }}
        >
          Apresentar
        </Comando>,
      )}
    </Janela>
  )
}

/** No Explorador: os cartazes lado a lado e as frases para escolher. */
function Cartazes(tela: Tela) {
  const { c, act } = tela
  const textos = textosDosSlides(tela)
  const prontos = c.slides?.ready ?? []
  const livres = textos.flatMap((_, i) => (prontos[i] ? [] : [i]))
  const [mexido, mexer] = useState(livres[0] ?? 0)
  const [passando, passar] = useState(false)
  const agora = livres.find((i) => !textos[i]) ?? mexido
  if (passando)
    return (
      <Apresentacao total={textos.length} aoSair={() => passar(false)} sair="Voltar">
        {(i) => (
          <SlideDoPc texto={textos[i] ?? ''} numero={i + 1} figura={figuraDoSlide(tela, i)} />
        )}
      </Apresentacao>
    )
  return (
    <Janela tela={tela}>
      <div className="kz-cartazes-do-pc">
        {textos.map((t, i) =>
          prontos[i] ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número do cartaz.
            <SlideDoPc key={i} texto={t} numero={i + 1} figura={figuraDoSlide(tela, i)} />
          ) : (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número do cartaz.
              key={i}
              type="button"
              aria-pressed={i === agora}
              onClick={() => mexer(i)}
            >
              <SlideDoPc
                texto={t}
                numero={i + 1}
                figura={figuraDoSlide(tela, i)}
                vazio="Escolha a frase"
              />
            </button>
          ),
        )}
      </div>
      <div className="kz-palavras-para-montar" role="group" aria-label="Frases">
        {c.slides?.choices?.map((t) => (
          <button
            key={t}
            type="button"
            className="kz-resposta-do-pc"
            aria-pressed={textos[agora] === t}
            onClick={() => {
              mexer(agora)
              act('rascunho:Slides', textos.map((x, i) => (i === agora ? t : x)).join('~'))
            }}
          >
            {t}
          </button>
        ))}
        {textos.every(Boolean) ? (
          <Comando
            icone={Play}
            destaque
            onClick={() => {
              if (act('apresentar', textos.join('~'))) passar(true)
            }}
          >
            Ver os cartazes
          </Comando>
        ) : null}
      </div>
    </Janela>
  )
}

/** Na Faísca, os slides são quadros de uma história: tocar na figura e tocar no quadro. */
function Historia({
  tela,
  quadros,
}: {
  tela: Tela
  quadros: readonly { nome: string; art: string }[]
}) {
  const { s, act } = tela
  const [naMao, pegar] = useState('')
  const [passando, passar] = useState(false)
  const postos = quadros.map((_, n) => s.values[`quadro:${n}`])
  const figura = (i: string | undefined) => (i === undefined ? undefined : quadros[Number(i)])
  if (passando)
    return (
      <Apresentacao total={quadros.length} aoSair={() => passar(false)} sair="Voltar">
        {(i) => {
          const q = figura(postos[i])
          return q ? (
            <div className="kz-quadro-da-historia" role="img" aria-label={q.nome}>
              <Figura nome={q.art} />
            </div>
          ) : null
        }}
      </Apresentacao>
    )
  return (
    <Janela tela={tela}>
      <ol className="kz-historia-do-pc">
        {postos.map((i, n) => {
          const q = figura(i)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número do quadro.
            <Fragment key={n}>
              {n ? (
                <li aria-hidden data-seta>
                  <Icone icone={ArrowRight} traco={3} />
                </li>
              ) : null}
              <li>
                <Numero numero={n + 1} />
                {q && !naMao ? (
                  <PecaDoPc
                    figura={<Figura nome={q.art} rotulo={`Tirar ${q.nome}`} />}
                    onClick={() => act(`quadro:${n}`, i ?? '')}
                  />
                ) : (
                  <LugarVazio
                    onClick={
                      naMao
                        ? () => {
                            if (i === naMao || act(`quadro:${n}`, naMao)) pegar('')
                          }
                        : undefined
                    }
                  >
                    {q ? (
                      <Figura nome={q.art} rotulo={q.nome} />
                    ) : naMao ? (
                      <>
                        <Icone icone={Pointer} />
                        <span className="kz-so-leitor">Pôr no quadro {n + 1}</span>
                      </>
                    ) : (
                      <span className="kz-so-leitor">Quadro {n + 1} vazio</span>
                    )}
                  </LugarVazio>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
      <div className="kz-palavras-para-montar" role="group" aria-label="Figuras">
        {quadros.map((q, i) =>
          postos.includes(String(i)) ? null : (
            <PecaDoPc
              key={q.nome}
              figura={<Figura nome={q.art} rotulo={q.nome} />}
              escolhida={naMao === String(i)}
              onClick={() => pegar(naMao === String(i) ? '' : String(i))}
            />
          ),
        )}
        {postos.every((i) => i !== undefined) ? (
          <Comando
            icone={Play}
            destaque
            onClick={() => {
              if (act('apresentar', 'historia')) passar(true)
            }}
          >
            Ver a história
          </Comando>
        ) : null}
      </div>
    </Janela>
  )
}

/** Ocupa o computador inteiro, com os controles sempre à vista. As setas do teclado também passam. */
function Apresentacao({
  total,
  sair,
  aoSair,
  children,
}: {
  total: number
  sair: string
  aoSair: () => void
  children: (i: number) => ReactNode
}) {
  const [i, ir] = useState(0)
  const caixa = useRef<HTMLElement>(null)
  useEffect(() => {
    caixa.current?.focus({ preventScroll: true })
  }, [])
  const andar = (para: number) => ir(Math.min(total - 1, Math.max(0, para)))
  return (
    <section
      ref={caixa}
      tabIndex={-1}
      className="kz-apresentacao-do-pc"
      aria-label="Apresentação"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') andar(i + 1)
        else if (e.key === 'ArrowLeft') andar(i - 1)
        else if (e.key === 'Escape') aoSair()
        else return
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <div>{children(i)}</div>
      <footer>
        <Comando icone={ArrowLeft} disabled={!i} onClick={() => andar(i - 1)}>
          Anterior
        </Comando>
        <span role="status">
          {i + 1} de {total}
        </span>
        <Comando icone={ArrowRight} disabled={i === total - 1} onClick={() => andar(i + 1)}>
          Próximo
        </Comando>
        <Comando icone={X} onClick={aoSair}>
          {sair}
        </Comando>
      </footer>
    </section>
  )
}
