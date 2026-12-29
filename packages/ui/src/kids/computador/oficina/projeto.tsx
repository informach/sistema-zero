import { desafio, type FaixaProjeto, opiniao } from '@sistemazero/core/activity-games/oficina'
import {
  BriefcaseBusiness,
  Check,
  CircleCheck,
  ClipboardList,
  FlaskConical,
  Lightbulb,
  NotebookPen,
  Play,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import { Botao } from '../../botao'
import { Avancar, Linha } from './pecas'
import type { Rodada } from './tipos'

export const perfis = {
  inventor: {
    icone: FlaskConical,
    marca: 'Teste com usuários',
    acao: 'Testar protótipo',
    proxima: 'Próxima ideia',
    aceite: 'Protótipo aprovado!',
    fim: 'Você testou três soluções com quem vai usá-las.',
  },
  arquiteto: {
    icone: NotebookPen,
    marca: 'Encomenda',
    acao: 'Conferir produção',
    proxima: 'Próxima encomenda',
    aceite: 'Produção planejada!',
    fim: 'Você conciliou custo, prazo e lucro nas três encomendas.',
  },
  realizador: {
    icone: BriefcaseBusiness,
    marca: 'Solicitação de orçamento',
    acao: 'Avaliar proposta',
    proxima: 'Próxima proposta',
    aceite: 'Proposta aceita!',
    fim: 'Você negociou três serviços com caixa suficiente e margem de lucro.',
  },
}
export function Projeto({
  dados,
  faixa,
  atualiza,
  bip,
  ouvir,
  imagens,
  proximo,
  tarefa,
}: Rodada & { faixa: FaixaProjeto }) {
  const { dia, etapa, escolhas } = dados
  const perfil = perfis[faixa]
  const caso = desafio(faixa, dia)
  const [testou, testar] = useState(false)
  const pronto = escolhas.every((x) => x !== -1)
  const relatorio = pronto ? caso.testar(...escolhas) : null
  const aceito = etapa === 'resultado'
  const teste = faixa === 'inventor'
  const resposta = teste && aceito ? opiniao(dia) : perfil.aceite
  const Icone = perfil.icone
  function escolher(grupo: number, indice: number) {
    if (aceito) return
    const novas: [number, number] = [...escolhas]
    novas[grupo] = indice
    testar(false)
    bip(500 + indice * 45)
    atualiza({ escolhas: novas })
  }
  function verificar() {
    if (!relatorio) return
    const ok = !relatorio.recado
    bip(ok ? 620 : 280, ok)
    testar(true)
    atualiza({ tentativas: dados.tentativas + 1, etapa: ok ? 'resultado' : 'plano' })
  }
  return (
    <div className="jogo estrategia projeto">
      <section className="caixa mercado">
        <div className="evento">
          <div className="etiqueta">
            <Icone />
            {perfil.marca}
          </div>
          <h2>{caso.titulo}</h2>
          {teste ? (
            <img
              src={imagens[aceito ? 'celebrating' : testou ? 'thinking' : 'speaking']}
              alt="Zappy"
            />
          ) : (
            <Icone className="emblema" />
          )}
        </div>
        <div className="briefing">
          <h3>{teste ? 'Quem vai usar diz' : 'Pedido do cliente'}</h3>
          <p>{caso.pedido}</p>
          {faixa === 'arquiteto' && (
            <p>
              O material regional chega em um dia. Os demais chegam na hora. Conte apenas dias
              inteiros de produção.
            </p>
          )}
          <div className="missao">
            <Target />
            <div>
              <h3>Seu objetivo</h3>
              <p>{caso.meta}</p>
            </div>
            {teste &&
              ouvir(
                aceito
                  ? resposta
                  : testou && relatorio
                    ? relatorio.recado
                    : `${caso.pedido} ${caso.meta}`,
              )}
          </div>
          {relatorio && (!teste || testou || aceito) && (
            <div className="contas">
              {relatorio.dados.map(([nome, valor]) => (
                <Linha key={nome} nome={nome} valor={valor} />
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="caixa painel">
        <h2>
          <ClipboardList />
          {teste
            ? 'Monte o protótipo'
            : faixa === 'arquiteto'
              ? 'Planeje a produção'
              : 'Monte a proposta'}
        </h2>
        {caso.grupos.map((g, i) => (
          <fieldset key={g} disabled={aceito}>
            <legend>{g}</legend>
            <div className="alternativas">
              {caso.opcoes[i]!.map((opcao, j) => (
                <button
                  type="button"
                  key={opcao}
                  aria-pressed={escolhas[i] === j}
                  onClick={() => escolher(i, j)}
                >
                  {opcao}
                  {escolhas[i] === j && <Check />}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <div role="status">
          {aceito ? (
            <p className="sucesso">
              <CircleCheck />
              {resposta}
            </p>
          ) : testou && relatorio ? (
            <p className="rever">
              <Lightbulb />
              {relatorio.recado}
            </p>
          ) : (
            <p className="analise">
              {pronto
                ? 'Confira as escolhas e veja o resultado.'
                : 'Escolha uma opção de cada grupo.'}
            </p>
          )}
        </div>
        {aceito ? (
          <Avancar acao={proximo}>
            {tarefa
              ? tarefa.naAula
                ? 'Concluir rodada'
                : 'Voltar à atividade'
              : dia === 2
                ? 'Ver resultado final'
                : perfil.proxima}
          </Avancar>
        ) : (
          <Botao cheio grande papel="seguir" icone={Play} onClick={verificar} disabled={!pronto}>
            {perfil.acao}
          </Botao>
        )}
      </section>
    </div>
  )
}
