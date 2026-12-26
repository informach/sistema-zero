import { CENA_READY_MODELS } from './readyModels.generated'
import { CENA_VIVA_3D_VARIANT, cenaVivaRuntimeVariant } from './variant'

/**
 * Arrumar o palco sem recarregar a prévia (24/12/2026, pedido dela: "a tela toda pisca"). Mudar a
 * casa de alguém, escolher, pôr, tirar ou trocar o cenário só muda o CABEÇALHO da cena no
 * script.js (`inicio`, `escolhido`, `fora`, `elenco`); os programas são os mesmos. Aqui o Estúdio
 * separa o cabeçalho do resto e manda só ele ao palco que já está aberto.
 *
 * O documento da prévia tem CSP por hash (código novo não entra num documento aberto), por isso só
 * dados atravessam: mudança nos programas continua montando um documento novo.
 */
export interface CenaArrumacaoDoPalco {
  inicio: string
  escolhido: string
  elenco: { quem: string; coluna: number; linha: number }[]
}

export interface CenaPartes {
  /** O script.js sem o que é arrumação: igual em dois códigos, os programas são os mesmos. */
  programa: string
  arrumacao: CenaArrumacaoDoPalco
  /** Em que linha do script.js os programas começam (o bloco aceso conta por linha). */
  linha: number
}

const CENA_OPEN = /^\s*SZCenaViva\.cena\(\{$/
const TEXT_LINE = /^\s*(inicio|escolhido): ("(?:[^"\\]|\\.)*"),$/
const OUT_LINE = /^\s*fora: \[[^\]]*\],$/
const MEMBER_LINE =
  /^\s*\{ quem: ("(?:[^"\\]|\\.)*"), coluna: (\d+), linha: (\d+)(?:, auto: true)? \},$/

/** As duas partes do código que os blocos geram, ou `null` se ele não tem exatamente esse formato. */
export function separarArrumacao(code: string): CenaPartes | null {
  // O "Rodar de novo" do motor refaz a cena pelo runProject: sem ele não há onde trocar.
  if (!code.includes('SZCenaViva.runProject(')) return null
  if (code.split('SZCenaViva.cena(').length !== 2) return null
  const lines = code.split('\n')
  const open = lines.findIndex((line) => CENA_OPEN.test(line))
  if (open < 0 || !/^\s*palco: "(2d|3d)",$/.test(lines[open + 1] ?? '')) return null
  const arrumacao: CenaArrumacaoDoPalco = { inicio: '', escolhido: '', elenco: [] }
  let at = open + 2
  for (; at < lines.length; at++) {
    const line = lines[at] ?? ''
    const text = TEXT_LINE.exec(line)
    if (text) arrumacao[text[1] as 'inicio' | 'escolhido'] = JSON.parse(text[2] ?? '""')
    else if (!OUT_LINE.test(line)) break
  }
  if (/^\s*elenco: \[\],$/.test(lines[at] ?? '')) at++
  else {
    if (!/^\s*elenco: \[$/.test(lines[at] ?? '')) return null
    for (at++; at < lines.length; at++) {
      const member = MEMBER_LINE.exec(lines[at] ?? '')
      if (!member) break
      arrumacao.elenco.push({
        quem: JSON.parse(member[1] ?? '""'),
        coluna: Number(member[2]),
        linha: Number(member[3]),
      })
    }
    if (!/^\s*\],$/.test(lines[at] ?? '')) return null
    at++
  }
  if (!arrumacao.inicio || !/^\s*roteiros: \[/.test(lines[at] ?? '')) return null
  // O comentário do alto entra na primeira edição do projeto da aula e não muda o jogo.
  let first = 0
  while (first < open && /^\s*(\/\/.*)?$/.test(lines[first] ?? '')) first++
  return {
    programa: [...lines.slice(first, open + 2), ...lines.slice(at)].join('\n'),
    arrumacao,
    linha: at + 1,
  }
}

/** Os modelos prontos que o código pede na mesa 3D: o documento leva só os que ele cita. */
function modelosProntos(code: string): string[] {
  if (cenaVivaRuntimeVariant({ code }) !== CENA_VIVA_3D_VARIANT) return []
  return Object.keys(CENA_READY_MODELS).filter((name) => code.includes(JSON.stringify(name)))
}

/**
 * O que mandar ao palco que mostra `aberto` para ele mostrar `novo`, ou `null`: só recarregando.
 * `modelosDe` é o código que escolheu os modelos do documento, quando não é o próprio `aberto`.
 */
export function arrumacaoAoVivo(
  aberto: string,
  novo: string,
  modelosDe = aberto,
): { arrumacao: CenaArrumacaoDoPalco; desvio: number } | null {
  const from = separarArrumacao(aberto)
  const to = from && separarArrumacao(novo)
  if (!from || !to || from.programa !== to.programa) return null
  const loaded = modelosProntos(modelosDe)
  if (modelosProntos(novo).some((name) => !loaded.includes(name))) return null
  return { arrumacao: to.arrumacao, desvio: to.linha - from.linha }
}

/** O palco arrumado é o mesmo nos dois códigos: o que mudou, se mudou, foram os programas. */
export function mesmaArrumacao(aberto: string, novo: string): boolean {
  const from = separarArrumacao(aberto)
  const to = from && separarArrumacao(novo)
  return !!from && !!to && JSON.stringify(from.arrumacao) === JSON.stringify(to.arrumacao)
}

/**
 * O código sem o que não muda o jogo: quem está escolhido no palco e o comentário do alto, que a
 * primeira edição acrescenta ao projeto da aula.
 */
export const codigoDoJogo = (code: string): string =>
  code.replace(/^(?:\/\/.*\n|\s*\n)+/, '').replace(/^ *escolhido: ".*",\n/m, '')

/**
 * O Estúdio do Explorador monta com o jogo parado (26/12/2026): a prévia conta ao palco aberto se o
 * programa dele ficou velho, se há mudança por testar e se é para parar (`palcoExplorador.ts`).
 */
export const CENA_MONTAGEM = 'sz:cena-viva-montagem'

export const CENA_ARRUMAR = 'sz:cena-viva-arrumar'
export const CENA_ARRUMADO = 'sz:cena-viva-arrumado'

/** O número do pedido que o palco acabou de atender. */
export function readCenaArrumado(value: unknown): number | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  return data.type === CENA_ARRUMADO && typeof data.id === 'number' ? data.id : null
}

/**
 * O script que o Estúdio põe na prévia de um projeto da Cena Viva (como as dicas do
 * `stageHint.ts`): recebe a arrumação e refaz a cena com ela pelo mesmo caminho do Rodar do palco.
 * Embrulha o `cena` do motor só no primeiro pedido, porque o motor 3D é módulo e chega depois.
 * Sem palco para arrumar não responde, e o Estúdio recarrega.
 */
export function buildCenaArrumarRuntime(parentOrigin: string): string {
  return `;(function () {
  var nova = null, desvio = 0, pronto = false;
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data, CV = window.SZCenaViva;
    if (!d || d.type !== '${CENA_ARRUMAR}' || !d.arrumacao || !CV || !CV.__palco) return;
    if (!pronto) {
      pronto = true;
      var cena = CV.cena, passos = window.__szCenaVivaPassos;
      CV.cena = function (def) { return cena(Object.assign({}, def, nova)); };
      if (typeof passos === 'function') window.__szCenaVivaPassos = function (linhas) {
        passos(linhas.map(function (n) { return n + desvio; }));
      };
    }
    nova = d.arrumacao;
    desvio = d.desvio;
    window.__szCenaVivaParado = d.parado === true;
    CV.restart();
    window.parent.postMessage({ type: '${CENA_ARRUMADO}', id: d.id }, ${JSON.stringify(parentOrigin)});
  });
})();`
}
