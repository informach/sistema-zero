'use client'
import { iniciar, type SimConfig } from '@sistemazero/core/activity-games/simulador'
import {
  AltoDoComputador,
  BarraDoComputador,
  Comando,
  Computador,
  Programa,
  ProgramasDaMesa,
} from '@sistemazero/ui/kids/computador'
import { Check, Copy, FolderOpen, Images, Plus, Redo2, Save, Undo2 } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Campo, Ladrilho } from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import type { Tela } from '../comum'
import type { AltoDoLivre } from '../index'
import { chaveLivre } from '../livre'
import { Oficina } from '../oficina'
import { programaDe } from '../programas'
import { aplicativos } from '../suite/modelo'
import { Arquivos } from './arquivos'
import { Calculadora } from './calculadora'
import { type App, atalhos, catalogo, nivel, nome } from './catalogo'
import { iguais, vazio } from './conciliar'
import { Desenho } from './desenho'
import { Slides, Texto } from './editores'
import { Matematica } from './matematica'
import {
  type Arquivo,
  copia,
  criar,
  type Dados,
  type Disco,
  type Ferramenta,
  rotulo,
} from './modelo'
import { Planilha } from './planilha'
import { sincronizador } from './sincronizar'

const DigitacaoPessoal = lazy(async () => ({
  default: (await import('./digitacao/programa')).DigitacaoPessoal,
}))
const SuitePessoal = lazy(() => import('../suite/pessoal'))
export function MesaPessoal({
  config: c,
  perfil,
  voltar,
  apoios,
}: AltoDoLivre & { config: SimConfig; perfil: string }) {
  const faixa = c.band,
    n = nivel[faixa]
  const chave = chaveLivre(perfil, faixa)
  const atualizador = useRef<ReturnType<typeof sincronizador> | null>(null)
  const [disco, exibir] = useState(vazio)
  const local = useRef(vazio)
  const [situacao, status] = useState('Abrindo seus arquivos…')
  const [pronto, iniciarMesa] = useState(false)
  const [erro, falhou] = useState('')
  const [aviso, avisar] = useState('')
  const [menu, mostrar] = useState(false)
  const [ampliado, ampliar] = useState(false)
  const reduzir = useCallback(() => ampliar(false), [])
  const [abertos, definir] = useState<App[]>([])
  const [ativos, ativar] = useState<Partial<Record<App, string>>>({})
  const [atual, focar] = useState<App | null>(null)
  const [voltarA, origem] = useState<App | null>(null)
  const posicoes = useRef(new Map<string, number>())
  const area = useRef<HTMLDivElement>(null)
  const memoria = useMemo(() => iniciar(c), [c])
  const apps = catalogo(faixa)
  const rosto = (app: App) => ({
    ...programaDe(faixa, app),
    id: app,
    nome: nome(faixa, app),
    ...(app === 'Arquivos' && !n ? { icone: Images } : {}),
  })
  useEffect(() => {
    const sync = sincronizador(
      c,
      perfil,
      chave,
      (d, conflitos) => {
        if (!iguais(local.current, d)) {
          local.current = d
          exibir(d)
        }
        if (conflitos.size) {
          ativar((ids) =>
            Object.fromEntries(
              Object.entries(ids).map(([app, id]) => [app, conflitos.get(id) ?? id]),
            ),
          )
          avisar('Duas edições encontradas. Guardamos as duas em Arquivos.')
        }
        iniciarMesa(true)
      },
      status,
      falhou,
    )
    atualizador.current = sync
    return () => {
      atualizador.current = null
      sync.fechar()
    }
  }, [c, perfil, chave])
  function registrar(atualizar: Disco | ((d: Disco) => Disco)) {
    const antes = local.current
    const novo = typeof atualizar === 'function' ? atualizar(antes) : atualizar
    local.current = novo
    exibir(novo)
    atualizador.current?.editar(antes, novo)
  }
  useEffect(() => {
    if (!menu && atual)
      area.current?.querySelector<HTMLElement>('[data-em-uso=true]')?.focus({ preventScroll: true })
  }, [atual, menu])
  const { arquivos } = disco
  function gravar(f: Arquivo) {
    registrar((d) => ({ ...d, arquivos: [f, ...d.arquivos.filter((x) => x.id !== f.id)] }))
  }
  function abrir(app: App, doc?: Arquivo) {
    if (!apps.includes(app)) return
    if (!pronto && !['Digitação', 'Oficina de Ideias', 'Calculadora'].includes(app)) {
      avisar('Abrindo os arquivos…')
      return
    }
    mostrar(false)
    avisar('')
    if (app === 'Arquivos') origem(atual)
    if (
      app !== 'Arquivos' &&
      app !== 'Calculadora' &&
      app !== 'Digitação' &&
      app !== 'Oficina de Ideias'
    ) {
      const existente = arquivos.find((x) => x.id === ativos[app] && !x.lixo)
      const f = doc ?? existente ?? criar(app, arquivos)
      if (doc && !arquivos.some((x) => x.id === f.id)) gravar(f)
      ativar((a) => ({ ...a, [app]: f.id }))
      if (!doc && !existente) rascunhos.current.set(f.id, f)
    }
    definir((a) => (a.includes(app) ? a : [...a, app]))
    focar(app)
  }
  const rascunhos = useRef(new Map<string, Arquivo>())
  function fechar(app: App) {
    const resto = abertos.filter((x) => x !== app)
    definir(resto)
    focar(
      app === 'Arquivos' && voltarA && resto.includes(voltarA) ? voltarA : (resto.at(-1) ?? null),
    )
    avisar('')
  }
  const frase = atual ? '' : 'Escolha um programa para começar.'
  const recado = erro || aviso
  function render(app: App) {
    const emUso = app === atual
    const janela = {
      emUso,
      escondida: !emUso,
      onFechar: () => fechar(app),
      onMinimizar: () => focar(null),
    }
    const programa = rosto(app)
    const tela: Tela = {
      c,
      s: memoria,
      faixa,
      perfilLivre: perfil,
      janela,
      programa,
      bloqueada: menu || !emUso,
      act: () => false,
      abrir: () => {},
      ler: () => false,
      marcas: new Set(),
      dizer: avisar,
    }
    if (app === 'Oficina de Ideias') return <Oficina key={app} {...tela} />
    if (app === 'Digitação')
      return (
        <Suspense
          key={app}
          fallback={
            <Programa programa={programa} {...janela}>
              <span role="status">Abrindo Digitação…</span>
            </Programa>
          }
        >
          <DigitacaoPessoal
            faixa={faixa}
            n={n}
            perfil={perfil}
            chave={chave}
            ativo={emUso && !menu}
            janela={{ programa, ...janela }}
          />
        </Suspense>
      )
    const id = ativos[app] ?? ''
    const arquivo = arquivos.find((x) => x.id === id) ?? rascunhos.current.get(id)
    if (faixa === 'realizador' && aplicativos.some((a) => a === app)) {
      return (
        <section
          key={app}
          tabIndex={-1}
          className="kz-programa kz-suite-janela"
          data-em-uso={emUso}
          hidden={!emUso}
          aria-label={app}
        >
          <Suspense fallback={<span role="status">Abrindo {app}…</span>}>
            <SuitePessoal
              app={app}
              arquivo={arquivo}
              disco={disco}
              abrir={abrir}
              registrar={registrar}
              ativo={emUso && !menu}
              perfil={perfil}
              situacao={erro || situacao}
              avisar={avisar}
              fechar={janela.onFechar}
              minimizar={janela.onMinimizar}
              maximizar={() => ampliar(!ampliado)}
              ampliado={ampliado}
              sincronizar={() => atualizador.current?.atualizar()}
              posicoes={posicoes.current}
            />
          </Suspense>
        </section>
      )
    }
    const ir = (f: Arquivo) => abrir(f.tipo, f)
    return (
      <Programa key={app} programa={programa} {...janela}>
        {app === 'Arquivos' ? (
          <Arquivos
            n={n}
            situacao={situacao}
            sincronizar={() => atualizador.current?.atualizar()}
            disco={disco}
            registrar={registrar}
            abrir={ir}
            avisar={avisar}
          />
        ) : app === 'Calculadora' ? (
          <Calculadora n={n} ativo={emUso && !menu} />
        ) : arquivo && !arquivo.lixo ? (
          <EditorPessoal
            key={id}
            tela={tela}
            arquivo={arquivo}
            arquivos={arquivos}
            abrir={ir}
            n={n}
            gravar={gravar}
            avisar={avisar}
            galeria={() => abrir('Arquivos')}
            erro={erro}
            situacao={situacao}
          />
        ) : (
          <Comando icone={FolderOpen} onClick={() => abrir('Arquivos')}>
            Ver meus arquivos
          </Comando>
        )}
      </Programa>
    )
  }
  return (
    <div className="kz-missao-do-pc kz-pessoal" data-band={faixa}>
      {!ampliado && (
        <AltoDoComputador
          nome="Meu Computador"
          frase={frase}
          recado={recado}
          fica={!!erro}
          voltar={voltar}
          apoios={apoios}
          ouvir={
            voltar && atual !== 'Digitação' && atual !== 'Oficina de Ideias' ? (
              <ZappyOuvirButton
                textos={['Meu Computador', recado || frase].filter(Boolean)}
                textoLivre
              />
            ) : undefined
          }
        />
      )}
      <Computador
        faixa={faixa}
        rotulo="Meu Computador"
        className="kz-pc-livre"
        ampliado={ampliado}
        onReduzir={reduzir}
        pedido={
          <>
            <strong>Meu Computador</strong>
            <span role="status">{recado || frase}</span>
          </>
        }
        barra={
          <BarraDoComputador
            programas={apps.map(rosto)}
            abertos={abertos}
            atual={atual}
            onAbrir={abrir}
            menuAberto={menu}
            onMenu={() => mostrar(!menu)}
            ampliado={ampliado}
            onAmpliar={() => ampliar(!ampliado)}
          />
        }
      >
        <div ref={area} className="kz-janelas" inert={menu}>
          {!atual && (
            <ProgramasDaMesa
              programas={[
                ...new Set<App>([...atalhos[faixa], 'Digitação', 'Oficina de Ideias']),
              ].map(rosto)}
              onAbrir={abrir}
            />
          )}
          {faixa === 'realizador' && atual && aplicativos.some((a) => a === atual) && !ampliado && (
            <nav className="kz-atalhos-suite" aria-label="Aplicativos">
              {aplicativos.map((app) => {
                const p = rosto(app)
                return (
                  <button
                    type="button"
                    key={app}
                    aria-current={app === atual}
                    onClick={() => abrir(app)}
                  >
                    <Ladrilho icone={p.icone} cor={p.cor} />
                    <b>{app}</b>
                  </button>
                )
              })}
            </nav>
          )}
          {abertos.map(render)}
        </div>
        {menu && <ProgramasDaMesa programas={apps.map(rosto)} onAbrir={abrir} naJanela />}
      </Computador>
    </div>
  )
}

function EditorPessoal({
  arquivo: f,
  arquivos,
  gravar,
  n,
  tela,
  abrir,
  galeria,
  avisar,
  erro,
  situacao,
}: Omit<Ferramenta, 'mudar'> & {
  gravar: (f: Arquivo) => void
  tela: Tela
  galeria: () => void
  erro: string
  situacao: string
}) {
  const [salvo, marcar] = useState(false)
  const pilha = useRef<Dados[]>([])
  const futuras = useRef<Dados[]>([])
  const mudar = (d: Dados) => {
    futuras.current = []
    pilha.current = [...pilha.current.slice(-39), f.dados]
    gravar({ ...f, data: Date.now(), dados: { ...f.dados, ...d } })
    marcar(false)
  }
  function desfazer() {
    const dados = pilha.current.pop()
    if (dados) {
      futuras.current.push(f.dados)
      gravar({ ...f, dados, data: Date.now() })
      marcar(false)
    }
  }
  function salvar() {
    const data = Date.now()
    gravar({
      ...f,
      data,
      nome: rotulo(f),
      versoes: [{ dados: f.dados, data }, ...f.versoes].slice(0, 12),
    })
    marcar(true)
    avisar(erro || 'Versão criada em Arquivos.')
  }
  useEffect(() => {
    if (!tela.janela.emUso || tela.bloqueada) return
    function tecla(e: KeyboardEvent) {
      if (!e.ctrlKey && !e.metaKey) return
      if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        salvar()
      }
      if (
        e.key.toLowerCase() === 'z' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault()
        desfazer()
      }
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  })
  const props = { n, arquivo: f, arquivos, abrir, avisar, mudar }
  return (
    <div className="kz-pc-projeto">
      <div className="kz-pc-linha kz-pc-principal">
        {n > 0 ? (
          <Campo
            rotulo="Nome do arquivo"
            value={f.nome}
            maxLength={80}
            onChange={(e) => {
              gravar({ ...f, nome: e.target.value })
              marcar(false)
            }}
          />
        ) : null}
        <Comando compacto icone={salvo && !erro ? Check : Save} destaque onClick={salvar}>
          {salvo && !erro ? 'Guardado' : n ? 'Salvar' : 'Guardar'}
        </Comando>
        <Comando compacto icone={FolderOpen} onClick={galeria}>
          {n ? 'Arquivos' : 'Meus desenhos'}
        </Comando>
        <Comando compacto icone={Plus} onClick={() => abrir(criar(f.tipo, arquivos))}>
          {n ? 'Novo' : 'Fazer outro'}
        </Comando>
        {n > 0 && (
          <Comando compacto icone={Copy} onClick={() => abrir(copia(f, arquivos))}>
            Fazer cópia
          </Comando>
        )}
        <Comando compacto icone={Undo2} disabled={!pilha.current.length} onClick={desfazer}>
          Desfazer
        </Comando>
        {n > 0 && (
          <Comando
            compacto
            icone={Redo2}
            disabled={!futuras.current.length}
            onClick={() => {
              const dados = futuras.current.pop()
              if (dados) {
                pilha.current.push(f.dados)
                gravar({ ...f, dados, data: Date.now() })
                marcar(false)
              }
            }}
          >
            Refazer
          </Comando>
        )}
      </div>
      {f.tipo === 'Desenho' ? (
        <Desenho {...props} />
      ) : f.tipo === 'Texto' ? (
        <Texto {...props} />
      ) : f.tipo === 'Slides' ? (
        <Slides {...props} />
      ) : f.tipo === 'Planilha' ? (
        <Planilha {...props} />
      ) : (
        <Matematica {...props} tela={tela} />
      )}
      <small className="kz-apoio">
        <span role="status">{situacao}</span>{' '}
        {erro || 'Salvamento automático. Recupere versões em Arquivos.'}
      </small>
    </div>
  )
}
