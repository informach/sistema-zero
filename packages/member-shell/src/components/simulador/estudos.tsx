import {
  estudos,
  executarReceita,
  experiencias,
  lerVersao,
  projeto,
  projetos,
  type Versao,
  validarEntrega,
} from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { BookOpenCheck, Download, Pause, Play, RotateCcw, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Janela, type Tela } from './comum'
import { PainelRealizador } from './painel-de-projetos'
import { Visual } from './visual-estudo'

function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${nome}.txt`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function EstudoNaMesa(tela: Tela) {
  const { c, s, act } = tela
  const tipo = c.estudo!
  const modelo = estudos[tipo]
  const tarefa = projeto(tipo) ? projetos[tipo] : null
  const v = s.values
  const primeiro = v.referencia ? lerVersao(tipo, v.referencia) : null
  const ultimo = v.producao ? lerVersao(tipo, v.producao) : null
  const rascunho = v.rascunhoEstudo ? lerVersao(tipo, v.rascunhoEstudo) : null
  const pontoDePartida: Versao['dados'] =
    tipo === 'agendaTurno'
      ? [5, 7, 0]
      : tipo === 'escalaTurno'
        ? [8, 1, 0]
        : tipo === 'muralOficina'
          ? [10, 0, 0]
          : modelo.inicio
  const [dados, mudar] = useState<Versao['dados']>(
    rascunho?.dados ?? ultimo?.dados ?? primeiro?.dados ?? pontoDePartida,
  )
  const [texto, escrever] = useState(rascunho?.texto ?? ultimo?.texto ?? '')
  const [apoio, abrir] = useState(false)
  const [rodando, animar] = useState(false)
  useEffect(() => {
    if (!rodando || tela.bloqueada) return
    if (tipo === 'giroNivel') {
      if (dados[0] >= 24) {
        animar(false)
        return
      }
      const id = window.setTimeout(() => mudar([dados[0] + 1, dados[1], dados[2]]), 300)
      return () => window.clearTimeout(id)
    }
    if (dados[2] >= dados[1]) {
      animar(false)
      return
    }
    const id = window.setTimeout(() => mudar([dados[0], dados[1], dados[2] + 0.5]), 240)
    return () => window.clearTimeout(id)
  }, [rodando, dados, tela.bloqueada, tipo])
  const [aviso, avisar] = useState('')
  const resultado = modelo.medir(...dados)
  const explicar = (item: Versao) =>
    modelo.controles
      .map((c, i) => `${c.nome} · ${c.opcoes?.[item.dados[i]!] ?? item.dados[i]}`)
      .join(' / ')
  const versoes = [primeiro, ultimo].filter((item): item is Versao => !!item)
  const mudou =
    ultimo && (ultimo.texto !== texto.trim() || ultimo.dados.some((x, i) => dados[i] !== x))
  const exportar = () =>
    baixar(
      c.title,
      [
        c.title,
        ...versoes.map((it, i) =>
          [`Versão ${i + 1}`, explicar(it), modelo.medir(...it.dados), it.texto].join('\n'),
        ),
        v['campo:fim'] ?? '',
      ].join('\n\n'),
    )
  return (
    <Janela tela={tela}>
      <div className="kz-lab">
        {rascunho && <small>Rascunho disponível · confira os dados antes de enviar.</small>}
        {tarefa && (
          <article className="kz-recado" aria-live="polite">
            <strong>
              Oficina do Bairro · {primeiro ? 'Resposta à primeira entrega' : 'Mensagem recebida'}
            </strong>
            <p>{primeiro ? tarefa.retorno : tarefa.pedido}</p>
            <small>Simulação privada · {tarefa.fonte} · Nenhum envio externo</small>
          </article>
        )}
        <div className="kz-oficina">
          <fieldset disabled={tela.bloqueada}>
            <legend>{c.title}</legend>
            <p>
              {tarefa
                ? 'Edite os dados e confira a prévia antes de enviar.'
                : primeiro
                  ? c.goal
                  : 'Observe o cenário inicial e registre a primeira versão antes de mudar os controles.'}
            </p>
            <Comando icone={BookOpenCheck} ligado={apoio} onClick={() => abrir(!apoio)}>
              {apoio ? 'Fechar pista' : 'Ver uma pista'}
            </Comando>
            {apoio && <p>{c.help}</p>}
            {modelo.controles.map(({ nome, opcoes, min, max, passo }, i) => {
              const aplicar = (x: number) => {
                avisar('')
                const d: Versao['dados'] = [...dados]
                animar(false)
                d[i] = x
                mudar(d)
              }
              return (
                <label key={nome}>
                  {nome}
                  {opcoes ? (
                    <select
                      disabled={!primeiro && !tarefa}
                      value={dados[i]}
                      onChange={(e) => aplicar(+e.target.value)}
                    >
                      {opcoes.map((o, j) => (
                        <option value={j} key={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <b>{dados[i]?.toLocaleString('pt-BR')}</b>
                      <input
                        type="range"
                        disabled={!primeiro && !tarefa}
                        aria-label={nome}
                        value={dados[i]}
                        min={min}
                        max={max}
                        step={passo}
                        onChange={(e) => aplicar(+e.target.value)}
                      />
                    </>
                  )}
                </label>
              )
            })}
            {(tipo === 'ciclos' || tipo === 'giroNivel') && primeiro && (
              <Comando
                icone={rodando ? Pause : Play}
                ligado={rodando}
                onClick={() => {
                  if (tipo === 'giroNivel') {
                    if (dados[0] >= 24) mudar([0, dados[1], dados[2]])
                  } else if (dados[2] >= dados[1]) mudar([dados[0], dados[1], 0])
                  animar(!rodando)
                }}
              >
                {rodando
                  ? 'Pausar a roda'
                  : tipo === 'giroNivel'
                    ? 'Animar 24 segundos'
                    : 'Mover até completar a volta'}
              </Comando>
            )}
            <Comando
              icone={RotateCcw}
              onClick={() => {
                animar(false)
                avisar('')
                mudar(primeiro?.dados ?? pontoDePartida)
              }}
            >
              Repor início
            </Comando>
          </fieldset>
          <article>
            <strong>{tarefa ? `Prévia · ${tarefa.destino}` : 'Teste em tempo real'}</strong>
            {Object.hasOwn(experiencias, tipo) ? (
              <PainelRealizador tipo={tipo} dados={dados} revisao={!!primeiro} />
            ) : (
              <Visual tipo={tipo} dados={dados} />
            )}
            {!tarefa && <output aria-live="polite">{resultado}</output>}
            {tarefa && (
              <Comando
                icone={BookOpenCheck}
                disabled={tela.bloqueada}
                onClick={() =>
                  escrever(
                    primeiro ? tarefa.motivo : 'Encaminho a primeira versão para conferência.',
                  )
                }
              >
                Montar mensagem editável
              </Comando>
            )}
            {(primeiro || tarefa) && (
              <label>
                {tarefa && !primeiro
                  ? `Mensagem para ${tarefa.destino}`
                  : (modelo.escrita ?? 'O que mudou? Anotação opcional')}
                <textarea
                  rows={3}
                  disabled={tela.bloqueada}
                  maxLength={240}
                  value={texto}
                  placeholder={
                    tipo === 'codigo' ? 'Uma operação por linha' : 'Use só os dados fictícios.'
                  }
                  onChange={(e) => {
                    avisar('')
                    escrever(e.target.value)
                  }}
                />
              </label>
            )}
            {tipo === 'codigo' && dados[1] === 1 ? (
              <table>
                <thead>
                  <tr>
                    <th>Entrada</th>
                    <th>Volta</th>
                    <th>Refazer a ida</th>
                  </tr>
                </thead>
                <tbody>
                  {(dados[2] ? [0, 3, 6, 9, 12, 15, 18, 21, 24] : [dados[0]]).map((x) => {
                    const y = executarReceita(texto, x)
                    return (
                      <tr key={x}>
                        <td>{x}</td>
                        <td>{y ?? 'Revise a linha'}</td>
                        <td>{y === null ? '…' : `${y * 3 - 6} ${y * 3 - 6 === x ? '✓' : '×'}`}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              texto && <p>{texto}</p>
            )}
            {(primeiro || tarefa) && (
              <Comando
                icone={BookOpenCheck}
                disabled={tela.bloqueada || rodando}
                onClick={() => {
                  if (act('rascunhoEstudo', JSON.stringify({ dados, texto })))
                    avisar('Rascunho guardado nesta tentativa. O envio ainda está pendente.')
                }}
              >
                Guardar rascunho
              </Comando>
            )}
            <Comando
              icone={Save}
              disabled={tela.bloqueada || rodando || (!!ultimo && !mudou)}
              onClick={() => {
                const item = { dados, texto: primeiro || tarefa ? texto : '' }
                avisar('')
                if (projeto(tipo)) {
                  const erro = validarEntrega(tipo, item, !!primeiro)
                  avisar(erro)
                  if (erro) return
                }
                if (act('documentar', JSON.stringify(item)) && tarefa && !primeiro) escrever('')
              }}
            >
              {tarefa
                ? primeiro
                  ? 'Enviar revisão simulada'
                  : 'Enviar proposta simulada'
                : !primeiro
                  ? 'Registrar início'
                  : ultimo
                    ? 'Atualizar revisão'
                    : 'Salvar revisão'}
            </Comando>
            {aviso && <output>{aviso}</output>}
            {mudou && <small>A prévia mudou. Salve para substituir a versão revisada.</small>}
          </article>
        </div>
        {primeiro && (
          <section>
            <strong>Meu portfólio · {c.title}</strong>
            <div className="kz-oficina">
              {versoes.map((it, i) => (
                <article key={it === primeiro ? 'base' : 'revisao'}>
                  <strong>{i ? 'Revisão' : 'Ponto de partida'}</strong>
                  <small>{explicar(it)}</small>
                  <output>{modelo.medir(...it.dados)}</output>
                  {it.texto && <p>{it.texto}</p>}
                </article>
              ))}
            </div>
            {ultimo && (
              <Comando icone={Download} onClick={exportar}>
                Baixar comparação
              </Comando>
            )}
          </section>
        )}
      </div>
    </Janela>
  )
}
