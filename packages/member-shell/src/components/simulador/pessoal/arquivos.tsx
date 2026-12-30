import { Comando } from '@sistemazero/ui/kids/computador'
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  FolderPlus,
  History,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { type Dispatch, type SetStateAction, useState } from 'react'
import { Campo, CampoDeLista } from '../../kids'
import { Arte } from './desenho'
import { PDF } from './editores'
import { type Arquivo, copia, type Disco, dependentes, rotulo } from './modelo'
import { baixar } from './saida'
export function Arquivos({
  n,
  disco,
  situacao,
  sincronizar,
  registrar,
  abrir,
  avisar,
}: {
  n: number
  disco: Disco
  situacao: string
  sincronizar: () => void
  registrar: Dispatch<SetStateAction<Disco>>
  abrir: (f: Arquivo) => void
  avisar: (s: string) => void
}) {
  const { arquivos, pastas } = disco
  const [lixo, alternar] = useState(false),
    [pasta, filtrar] = useState(''),
    [nova, escrever] = useState(''),
    [termo, buscar] = useState(''),
    [tipo, trocar] = useState(''),
    [editar, ver] = useState('')
  const [itens, selecionar] = useState<string[]>([])
  const itensPDF = arquivos.filter((a) => itens.includes(a.id) && !a.lixo)
  const tipos = [...new Set(arquivos.map((a) => a.tipo))]
  const visiveis = arquivos.filter(
    (a) =>
      !!a.lixo === lixo &&
      (!tipo || a.tipo === tipo) &&
      (!pasta || a.pasta === pasta) &&
      a.nome.toLowerCase().includes(termo.toLowerCase()),
  )
  function mudar(f: Arquivo) {
    registrar((d) => ({ ...d, arquivos: d.arquivos.map((x) => (x.id === f.id ? f : x)) }))
  }
  function criar() {
    const t = nova.trim()
    if (t && !pastas.includes(t)) {
      registrar((d) => ({ ...d, pastas: [...d.pastas, t] }))
      escrever('')
      avisar('Pasta criada. Abra as opções de um arquivo para movê-lo.')
    }
  }
  return (
    <div className="kz-pc-projeto">
      <div className="kz-pc-linha">
        <Comando
          icone={Trash2}
          ligado={lixo}
          onClick={() => {
            alternar(!lixo)
            filtrar('')
            buscar('')
            trocar('')
            ver('')
          }}
        >
          {lixo ? 'Voltar aos arquivos' : 'Lixeira'}
        </Comando>
        {n > 0 && (
          <Campo rotulo="Buscar por nome" value={termo} onChange={(e) => buscar(e.target.value)} />
        )}
        {n >= 2 && (
          <CampoDeLista rotulo="Pasta" value={pasta} onChange={(e) => filtrar(e.target.value)}>
            <option value="">Todas</option>
            {pastas.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </CampoDeLista>
        )}
        {n >= 3 && (
          <CampoDeLista rotulo="Tipo" value={tipo} onChange={(e) => trocar(e.target.value)}>
            <option value="">Todos</option>
            {tipos.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </CampoDeLista>
        )}
      </div>
      {n >= 2 && !lixo && (
        <details>
          <summary>Nova pasta</summary>
          <div className="kz-pc-linha">
            <Campo
              rotulo="Nome da pasta"
              value={nova}
              maxLength={50}
              onChange={(e) => escrever(e.target.value)}
            />
            <Comando
              icone={FolderPlus}
              disabled={!nova.trim() || pastas.includes(nova.trim())}
              onClick={criar}
            >
              Criar pasta
            </Comando>
          </div>
        </details>
      )}
      {n >= 6 && !lixo && itensPDF.length > 0 && (
        <div className="kz-pc-linha">
          Entrega com {itensPDF.length} arquivo(s), sem notas privadas.
          <PDF itens={itensPDF} arquivos={arquivos} avisar={avisar} />
        </div>
      )}
      {!visiveis.length && (
        <div className="kz-pc-painel">
          {lixo
            ? 'A Lixeira está vazia.'
            : arquivos.length
              ? 'Nenhum arquivo encontrado.'
              : n
                ? 'Seus trabalhos vão aparecer aqui. Escolha um editor em Programas para começar.'
                : 'Abra Pintar e faça um desenho. Ele ficará aqui!'}
        </div>
      )}
      <div className="kz-pc-grade">
        {visiveis.map((f) => {
          const usado = dependentes(f, arquivos)
          return (
            <article className="kz-pc-painel" key={f.id}>
              <b>{rotulo(f)}</b>
              {f.tipo === 'Desenho' ? (
                <Arte dados={f.dados} />
              ) : (
                <p>
                  {f.dados.titulo ||
                    f.dados.texto?.slice(0, 100) ||
                    f.dados.paginas?.[0]?.titulo ||
                    f.dados.grade?.[0]?.join(' · ')}
                </p>
              )}
              {n > 0 && (
                <small>
                  {f.tipo} · {f.pasta || 'Meus arquivos'} ·{' '}
                  {new Date(f.data).toLocaleString('pt-BR')}
                </small>
              )}
              {lixo ? (
                <Comando
                  icone={RotateCcw}
                  onClick={() => {
                    mudar({ ...f, lixo: false })
                    avisar('Recuperado em ' + (f.pasta || (!n ? 'Meus desenhos' : 'Arquivos')))
                  }}
                >
                  Recuperar
                </Comando>
              ) : (
                <>
                  <div className="kz-pc-linha">
                    <Comando icone={FolderOpen} destaque onClick={() => abrir(f)}>
                      {n ? 'Abrir' : 'Continuar'}
                    </Comando>
                    <Comando icone={Copy} onClick={() => abrir(copia(f, arquivos))}>
                      Duplicar
                    </Comando>
                    <Comando
                      icone={History}
                      ligado={editar === f.id}
                      onClick={() => ver(editar === f.id ? '' : f.id)}
                    >
                      Opções
                    </Comando>
                    {n >= 6 && ['Texto', 'Slides', 'Planilha', 'Desenho'].includes(f.tipo) && (
                      <Comando
                        icone={Check}
                        ligado={itens.includes(f.id)}
                        onClick={() =>
                          selecionar(
                            itens.includes(f.id)
                              ? itens.filter((x) => x !== f.id)
                              : [...itens, f.id],
                          )
                        }
                      >
                        Incluir na entrega
                      </Comando>
                    )}
                  </div>
                  {editar === f.id && (
                    <>
                      {n > 0 && (
                        <Campo
                          rotulo="Renomear"
                          maxLength={80}
                          value={f.nome}
                          onChange={(e) => mudar({ ...f, nome: e.target.value })}
                        />
                      )}
                      {n >= 2 && (
                        <CampoDeLista
                          rotulo="Mover para"
                          value={f.pasta}
                          onChange={(e) => mudar({ ...f, pasta: e.target.value })}
                        >
                          <option value="">Meus arquivos</option>
                          {pastas.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </CampoDeLista>
                      )}
                      {usado.length > 0 && (
                        <p>
                          Usado em {usado.map(rotulo).join(', ')}. Retire o vínculo antes de
                          remover.
                        </p>
                      )}
                      <div className="kz-pc-linha">
                        <Comando
                          icone={Trash2}
                          disabled={!!usado.length}
                          onClick={() => {
                            mudar({ ...f, lixo: true })
                            ver('')
                            avisar('Você pode recuperar pela Lixeira.')
                          }}
                        >
                          Levar à Lixeira
                        </Comando>
                        <Comando
                          icone={Download}
                          onClick={() =>
                            baixar(
                              rotulo(f) + '.json',
                              JSON.stringify({ nome: f.nome, tipo: f.tipo, dados: f.dados }),
                              'application/json',
                            )
                          }
                        >
                          Baixar original
                        </Comando>
                      </div>
                      {f.versoes.length > 0 && (
                        <details>
                          <summary>Versões guardadas</summary>
                          {f.versoes.map((v) => (
                            <Comando
                              key={v.data}
                              icone={RotateCcw}
                              onClick={() => abrir(copia(f, arquivos, v.dados))}
                            >
                              {'Recuperar cópia · ' + new Date(v.data).toLocaleString('pt-BR')}
                            </Comando>
                          ))}
                        </details>
                      )}
                    </>
                  )}
                </>
              )}
            </article>
          )
        })}
      </div>
      <div className="kz-pc-linha">
        <small role="status">{situacao}</small>
        <Comando icone={RotateCcw} onClick={sincronizar}>
          Sincronizar agora
        </Comando>
      </div>
    </div>
  )
}
