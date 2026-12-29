import {
  type Estudo,
  estudos,
  type Versao,
} from '../../../packages/core/src/activity-games/explorador/simulador/estudos'
import {
  estatistico,
  geometrico,
} from '../../../packages/core/src/activity-games/explorador/simulador/laboratorios'
import type { Missao, Programa } from './missao'

export function ensaio(
  estudo: Estudo,
  nome: string,
  dados: Versao['dados'],
  demonstracao: string,
  fala: string,
  dica: string,
  pergunta: string,
  certa: string,
  outra: string,
  nota = '',
): Missao {
  const modelo = estudos[estudo]
  const profissional = ['agendaTurno', 'escalaTurno', 'muralOficina'].includes(estudo)
  const primeiro = profissional
    ? 'Confira o pedido, monte a mensagem e envie a primeira proposta simulada.'
    : 'Confira os valores iniciais e use Registrar início.'
  const segundo = profissional
    ? 'Leia a resposta recebida. Revise os dados e a mensagem e envie a nova versão.'
    : `${fala} Salve a revisão.`
  const pos = nome.length % 2
  return {
    estudo,
    nome,
    demonstracao,
    apps: 'Laboratório',
    fala,
    dica,
    passos: [
      ['Registrar o ponto de partida', 'Laboratório', primeiro, dica, 'referencia'],
      ['Revisar o cenário', 'Laboratório', segundo, dica, 'revisou'],
      ['Justificar a decisão', '', pergunta, dica, 'respondeu'],
    ],
    faz: [modelo.inicio, dados].map(
      (d, i) =>
        `documentar ${JSON.stringify({ dados: d, texto: i ? nota : profissional ? 'Envio minha primeira versão.' : '' })}`,
    ),
    confere: [['revisou', 'sim', dica]],
    perguntas: [
      { texto: pergunta, opcoes: pos ? [outra, certa] : [certa, outra], certa: pos, dica },
    ],
    fim: `${certa}. ${dica}`,
  }
}
type Tema = NonNullable<Missao['lab']>

/** A segunda etapa explicita o que manter constante. Os dois valores são só um percurso de teste. */
export function comparar(
  lab: Tema,
  nome: string,
  demonstracao: string,
  [primeiro, segundo, dica]: [string, string, string],
  [a, b]: [unknown, unknown],
  [texto, correta, outra]: [string, string, string],
): Missao {
  const app: Programa = geometrico(lab)
    ? 'Geometria'
    : estatistico(lab)
      ? 'Planilha'
      : 'Laboratório'
  const certa = nome.length % 2
  return {
    nome,
    lab,
    comparacaoOrientada: true,
    demonstracao,
    apps: app,
    fala: `${primeiro} ${segundo}`,
    dica,
    passos: [
      ['Primeira medida', app, `${primeiro} Use Registrar versão.`, dica, 'laboratorio'],
      ['Teste de comparação', app, `${segundo} Registre a nova versão.`, dica, 'comparou'],
      [
        'Explicar a diferença',
        app,
        'Abra Minhas versões. Compare os resultados, escolha ou escreva uma explicação e use Salvar explicação.',
        dica,
        'explicou',
      ],
      ['Concluir', '', 'Responda à pergunta com base nas duas versões.', dica, 'respondeu'],
    ],
    faz: [a, b]
      .map((x) => `investigar ${JSON.stringify(x)}`)
      .concat(`revisarLab V1 → V2 · ${correta}`),
    confere: [
      ['comparou', 'sim', dica],
      ['explicou', 'sim', 'Compare as versões e salve sua explicação.'],
    ],
    perguntas: [{ texto, opcoes: certa ? [outra, correta] : [correta, outra], certa, dica }],
    fim: `${correta}. ${dica}`,
  }
}
