import { Comando } from '@sistemazero/ui/kids/computador'
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  Copy,
  Download,
  List,
  Play,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { Arte } from './desenho'
import { type Arquivo, type Ferramenta, type Pagina, pagina, rotulo } from './modelo'
import { Grafico } from './planilha'
import { png } from './saida'
export function PDF({
  itens,
  arquivos,
  avisar,
}: {
  itens: Arquivo[]
  arquivos: Arquivo[]
  avisar: (s: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [gerando, iniciar] = useState(false)
  async function gerar() {
    iniciar(true)
    try {
      const { imprimir } = await import('./pdf')
      await imprimir(
        itens,
        arquivos,
        async (f) => {
          const el = ref.current?.querySelector<SVGSVGElement>(`[data-id="${f.id}"] svg`)
          if (!el) throw Error('Imagem ausente')
          return png(el, f.dados.largura ?? 640, f.dados.altura ?? 400)
        },
        itens.length === 1 ? rotulo(itens[0]!) : 'Entrega',
      )
    } catch {
      avisar('Não foi possível criar o PDF. Confira o conteúdo e tente de novo.')
    } finally {
      iniciar(false)
    }
  }
  return (
    <>
      <Comando icone={Download} disabled={!itens.length || gerando} onClick={gerar}>
        {gerando ? 'Gerando PDF…' : 'Exportar PDF'}
      </Comando>
      <div hidden ref={ref}>
        {arquivos
          .filter(
            (a) =>
              a.tipo === 'Desenho' &&
              itens.some(
                (i) =>
                  i.id === a.id ||
                  i.dados.imagem === a.id ||
                  i.dados.paginas?.some((p) => p.imagem === a.id),
              ),
          )
          .map((a) => (
            <div key={a.id} data-id={a.id}>
              <Arte dados={a.dados} />
            </div>
          ))}
      </div>
    </>
  )
}
function Inserir({
  arquivos,
  id,
  tipo = 'Desenho',
  mudar,
}: {
  arquivos: Arquivo[]
  id?: string
  tipo?: 'Desenho' | 'Planilha'
  mudar: (v: string) => void
}) {
  return (
    <CampoDeLista
      rotulo={tipo === 'Desenho' ? 'Ilustração' : 'Gráfico da planilha'}
      value={id ?? ''}
      onChange={(e) => mudar(e.target.value)}
    >
      <option value="">Nenhum</option>
      {arquivos
        .filter((f) => f.tipo === tipo && (!f.lixo || f.id === id))
        .map((f) => (
          <option key={f.id} value={f.id}>
            {rotulo(f)}
          </option>
        ))}
    </CampoDeLista>
  )
}
export function Texto({ n, arquivo: f, mudar, arquivos, avisar }: Ferramenta) {
  const d = f.dados,
    t = d.texto ?? ''
  const imagem = arquivos.find((a) => a.id === d.imagem)
  const [modelos, modelo] = useState('')
  const [ver, alternar] = useState(false)
  const linhas = t.split('\n')
  const guia =
    n === 1
      ? 'Escreva seu bilhete. Você pode ilustrar com um desenho que guardou.'
      : 'Escreva livremente. Use # no início da linha para criar um subtítulo.'
  return (
    <>
      <div className="kz-pc-linha">
        {n >= 2 && (
          <Comando icone={Bold} ligado={d.negrito} onClick={() => mudar({ negrito: !d.negrito })}>
            Negrito
          </Comando>
        )}
        {n >= 3 && (
          <Comando icone={List} onClick={() => mudar({ texto: t + (t ? '\n' : '') + '• ' })}>
            Lista
          </Comando>
        )}
        <Inserir arquivos={arquivos} id={d.imagem} mudar={(imagem) => mudar({ imagem })} />
        <Comando icone={Play} ligado={ver} onClick={() => alternar(!ver)}>
          {ver ? 'Editar' : 'Ler'}
        </Comando>
        {t.trim() && (
          <ZappyOuvirButton
            key={t}
            textoLivre
            textos={[d.titulo ?? '', t].filter(Boolean)}
            rotulo="Ouvir meu texto"
          />
        )}
        {n >= 5 && <PDF itens={[f]} arquivos={arquivos} avisar={avisar} />}
      </div>
      {!ver ? (
        <>
          <p className="kz-apoio">{guia}</p>
          {n >= 5 && (
            <div className="kz-pc-linha">
              <CampoDeLista
                rotulo="Estrutura opcional"
                value={modelos}
                onChange={(e) => modelo(e.target.value)}
              >
                <option value="">Livre</option>
                <option>Proposta</option>
                <option>Relatório</option>
                {n >= 6 && <option>Currículo</option>}
              </CampoDeLista>
              <Comando
                icone={Plus}
                disabled={!modelos}
                onClick={() =>
                  mudar({
                    texto:
                      t +
                      (t ? '\n' : '') +
                      (modelos === 'Proposta'
                        ? '# Objetivo\n\n# Entregas\n\n# Prazo e custo\n'
                        : modelos === 'Relatório'
                          ? '# Introdução\n\n# Resultados\n\n# Conclusão\n'
                          : '# Perfil\n\n# Experiência\n\n# Formação\n'),
                  })
                }
              >
                Inserir estrutura
              </Comando>
              {n >= 6 && (
                <>
                  <Campo
                    rotulo="Cabeçalho"
                    value={d.cabecalho ?? ''}
                    onChange={(e) => mudar({ cabecalho: e.target.value })}
                  />
                  <CampoDeLista
                    rotulo="Estilo"
                    value={d.estilo ?? 'sans-serif'}
                    onChange={(e) => mudar({ estilo: e.target.value })}
                  >
                    <option value="sans-serif">Moderno</option>
                    <option value="serif">Clássico</option>
                    <option value="monospace">Técnico</option>
                  </CampoDeLista>
                </>
              )}
            </div>
          )}
          <Campo
            rotulo="Título"
            maxLength={160}
            value={d.titulo ?? ''}
            onChange={(e) => mudar({ titulo: e.target.value })}
          />
          <Campo
            rotulo="Meu texto"
            className={d.negrito ? 'kz-pc-negrito' : ''}
            linhas={n === 1 ? 4 : 9}
            maxLength={n === 1 ? 1200 : 40000}
            value={t}
            onChange={(e: import('react').ChangeEvent<HTMLTextAreaElement>) =>
              mudar({ texto: e.target.value })
            }
          />
          {imagem && <Arte dados={imagem.dados} />}
          {n >= 4 && (
            <details>
              <summary>Legenda, tabela e referências</summary>
              <Campo
                rotulo="Legenda da imagem"
                value={d.legenda ?? ''}
                onChange={(e) => mudar({ legenda: e.target.value })}
              />
              <Campo
                rotulo="Tabela · separe colunas com | e linhas com Enter"
                linhas={3}
                value={d.tabela ?? ''}
                onChange={(e) => mudar({ tabela: e.target.value })}
              />
              <Campo
                rotulo="Referências"
                value={d.fonte ?? ''}
                onChange={(e) => mudar({ fonte: e.target.value })}
              />
            </details>
          )}
          {n >= 5 && (
            <Campo
              rotulo="Comentário privado · fora do PDF"
              value={d.comentario ?? ''}
              onChange={(e) => mudar({ comentario: e.target.value })}
            />
          )}
        </>
      ) : (
        <article className="kz-pc-painel kz-pc-leitura" style={{ fontFamily: d.estilo }}>
          <small>{d.cabecalho}</small>
          <h2>{d.titulo}</h2>
          {linhas.map((l, i) =>
            l.startsWith('# ') ? (
              <h3 key={'s' + String(i)}>{l.slice(2)}</h3>
            ) : (
              <p key={'p' + String(i)}>{d.negrito ? <b>{l}</b> : l}</p>
            ),
          )}
          {imagem && (
            <figure>
              <Arte dados={imagem.dados} />
              <figcaption>{d.legenda}</figcaption>
            </figure>
          )}
          {d.tabela && (
            <div className="kz-pc-tabela">
              <table>
                <tbody>
                  {d.tabela.split('\n').map((l, i) => (
                    <tr key={'l' + String(i)}>
                      {l.split('|').map((v, j) => (
                        <td key={'c' + String(j)}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <small>{d.fonte}</small>
        </article>
      )}
    </>
  )
}
function Quadro({
  p,
  arquivos,
  tema,
  cor,
}: {
  p: Pagina
  arquivos: Arquivo[]
  tema?: number
  cor?: string
}) {
  const im = arquivos.find((f) => f.id === p.imagem),
    gr = arquivos.find((f) => f.id === p.grafico)
  return (
    <article
      className="kz-pc-painel kz-pc-slide"
      data-tema={tema}
      style={cor ? { borderColor: cor, borderTopWidth: 12 } : undefined}
    >
      <h2>{p.titulo}</h2>
      <p>{p.texto}</p>
      {im && <Arte dados={im.dados} />}
      {gr?.dados.grade && <Grafico grade={gr.dados.grade} coluna={gr.dados.coluna} />}
    </article>
  )
}
export function Slides({ n, arquivo: f, mudar, arquivos, avisar }: Ferramenta) {
  const d = f.dados,
    lista = d.paginas ?? [pagina()]
  const [indice, ir] = useState(0),
    [apresentando, ver] = useState(false),
    [ensaio, ensaiar] = useState(false),
    [tempo, tique] = useState(0)
  const i = Math.min(indice, lista.length - 1),
    p = lista[i]!
  const palco = useRef<HTMLDivElement>(null)
  const trocar = (alteracao: Partial<Pagina>) =>
    mudar({ paginas: lista.map((x, j) => (j === i ? { ...x, ...alteracao } : x)) })
  function mover(k: number) {
    const a = lista.slice()
    a.splice(i, 1)
    a.splice(k, 0, p)
    mudar({ paginas: a })
    ir(k)
  }
  function incluir(p: Pagina) {
    const a = lista.slice()
    a.splice(i + 1, 0, p)
    mudar({ paginas: a })
    ir(i + 1)
  }
  useEffect(() => {
    if (!apresentando) return
    const id = ensaio ? setInterval(() => tique((t) => t + 1), 1000) : undefined
    const el = palco.current
    el?.showPopover?.()
    const sair = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        ver(false)
      }
      if (e.key === 'ArrowRight') ir((j) => Math.min(j + 1, lista.length - 1))
      if (e.key === 'ArrowLeft') ir((j) => Math.max(j - 1, 0))
    }
    document.addEventListener('keydown', sair, true)
    return () => {
      clearInterval(id)
      if (el?.isConnected && el.popover) el.hidePopover?.()
      document.removeEventListener('keydown', sair, true)
    }
  }, [apresentando, ensaio, lista.length])
  const controle = (
    <div className="kz-pc-linha">
      <Comando icone={ArrowLeft} disabled={!i} onClick={() => ir(i - 1)}>
        Anterior
      </Comando>
      <b>
        {i + 1} / {lista.length}
      </b>
      <Comando icone={ArrowRight} disabled={i === lista.length - 1} onClick={() => ir(i + 1)}>
        Próximo
      </Comando>
    </div>
  )
  const quadro = <Quadro p={p} arquivos={arquivos} tema={d.tema} cor={d.acento} />
  if (apresentando)
    return (
      <div ref={palco} popover="manual" className="kz-pc-palco">
        {quadro}
        {ensaio && (
          <p>
            {tempo}s · {p.notas}
          </p>
        )}
        {controle}
        <Comando icone={X} onClick={() => ver(false)}>
          Encerrar
        </Comando>
      </div>
    )
  return (
    <>
      {controle}
      <div className="kz-pc-linha">
        <Comando icone={Plus} onClick={() => incluir(pagina())}>
          Adicionar slide
        </Comando>
        {n >= 3 && (
          <Comando
            icone={Plus}
            onClick={() =>
              incluir({
                ...pagina(),
                titulo: 'Como funciona',
                texto: 'Objetivo\nMateriais\nEtapas\nResultado',
              })
            }
          >
            Modelo de projeto
          </Comando>
        )}
        <Comando icone={Copy} onClick={() => incluir({ ...p })}>
          Duplicar
        </Comando>
        <Comando
          icone={Trash2}
          disabled={lista.length < 2}
          onClick={() => {
            mudar({ paginas: lista.filter((_, j) => i !== j) })
            ir(Math.max(i - 1, 0))
          }}
        >
          Excluir slide
        </Comando>
        <Comando icone={ArrowLeft} disabled={!i} onClick={() => mover(i - 1)}>
          Mover antes
        </Comando>
        <Comando icone={ArrowRight} disabled={i === lista.length - 1} onClick={() => mover(i + 1)}>
          Mover depois
        </Comando>
      </div>
      <div className="kz-pc-grade">
        <div className="kz-pc-painel">
          <Campo
            rotulo="Título do slide"
            value={p.titulo}
            onChange={(e) => trocar({ titulo: e.target.value })}
          />
          <Campo
            rotulo="Texto do slide"
            linhas={3}
            value={p.texto}
            onChange={(e) => trocar({ texto: e.target.value })}
          />
          <Inserir arquivos={arquivos} id={p.imagem} mudar={(imagem) => trocar({ imagem })} />
          {n >= 3 && (
            <>
              <CampoDeLista
                rotulo="Tema"
                value={d.tema ?? 0}
                onChange={(e) => mudar({ tema: +e.target.value })}
              >
                {['Papel', 'Oceano', 'Folha'].map((t, i) => (
                  <option key={t} value={i}>
                    {t}
                  </option>
                ))}
              </CampoDeLista>
              {n >= 5 && (
                <Campo
                  type="color"
                  rotulo="Cor de destaque"
                  value={d.acento ?? '#195c87'}
                  onChange={(e) => mudar({ acento: e.target.value })}
                />
              )}
              <Campo
                rotulo="Notas privadas"
                value={p.notas}
                onChange={(e) => trocar({ notas: e.target.value })}
              />
            </>
          )}
          {n >= 4 && (
            <Inserir
              arquivos={arquivos}
              tipo="Planilha"
              id={p.grafico}
              mudar={(grafico) => trocar({ grafico })}
            />
          )}
        </div>
        {quadro}
      </div>
      <div className="kz-pc-linha">
        <Comando
          icone={Play}
          destaque
          onClick={() => {
            ir(0)
            ensaiar(false)
            ver(true)
          }}
        >
          Apresentar
        </Comando>
        {n >= 3 && (
          <Comando
            icone={Timer}
            onClick={() => {
              ir(0)
              ensaiar(true)
              tique(0)
              ver(true)
            }}
          >
            Ensaiar com notas
          </Comando>
        )}
        {n >= 5 && <PDF itens={[f]} arquivos={arquivos} avisar={avisar} />}
      </div>
    </>
  )
}
