import { buscar } from './busca'
import {
  type AppDoComputador,
  CORES_DE_ANTES,
  type Command,
  type SimConfig,
  type VirtualFile,
} from './contrato'
import { fraseDaDigitacao } from './digitacao'
import { lerVersao, testarVersao } from './estudos'
import { registrarTeste } from './experimentos'
import { editarFluxo } from './fluxograma'
import { ensaiarLab } from './laboratorios'
import { diaDaOficina, lerEscolhas, resolveuNoDia } from './oficina'
import { painelDe, painelDoTipo } from './painel'

/** O arquivo dentro do computador. `origin` acompanha as cópias: é o arquivo de onde ela veio. */
export type MachineFile = VirtualFile & { origin: string }

export const LIMITE_DE_ARQUIVOS = 36

export const coresDaMissao = (c: SimConfig) => c.draw?.colors ?? CORES_DE_ANTES
export const casasDoDesenho = (c: SimConfig) => (c.draw?.size ?? 8) ** 2
export const papelEmBranco = (c: SimConfig) =>
  c.draw?.start?.length === casasDoDesenho(c) ? c.draw.start : '0'.repeat(casasDoDesenho(c))
/** Os slides ficam numa linha só, separados por "~". */
export const quantosSlides = (c: SimConfig) => c.slides?.asks.length ?? 2

export function iniciar(c: SimConfig) {
  return {
    files: c.files.map((f): MachineFile => ({ ...f, origin: f.id })),
    values: (c.offline ? { net: 'off' } : {}) as Record<string, string>,
    seen: [] as string[],
    results: [] as string[],
    clip: [] as string[],
    cut: false,
    trash: Object.fromEntries(
      c.files.flatMap((f) => (f.folder === 'lixo' ? [[f.id, f.from ?? 'pc']] : [])),
    ) as Record<string, string>,
    serial: 0,
  }
}
export type Machine = ReturnType<typeof iniciar>

const nomeValido = (name: string) =>
  !!name.trim() &&
  !Array.from(name).some((ch) => ch.charCodeAt(0) < 32) &&
  name.length <= 48 &&
  !/[<>:"/\\|?*]/.test(name) &&
  !/^\.+$/.test(name)

/** O arquivo existe para a criança agora: fora da Lixeira e, na Nuvem, com internet. */
export function aoAlcance(s: Machine, f: VirtualFile) {
  let x: VirtualFile | undefined = f
  for (let n = 0; x; n++) {
    if (n > LIMITE_DE_ARQUIVOS || x.folder === 'lixo') return false
    if (x.folder === 'nuvem' && s.values.net === 'off') return false
    const dentro: string = x.folder
    x = s.files.find((k) => k.id === dentro)
  }
  return true
}
/** O lugar em que o arquivo mora, contando a pasta: `pc`, `nuvem` ou `lixo`. */
export function raizDe(s: Machine, f: VirtualFile) {
  let lugar = f.folder
  for (let n = 0; n <= LIMITE_DE_ARQUIVOS; n++) {
    const pasta = s.files.find((k) => k.id === lugar && k.kind === 'pasta')
    if (!pasta) return lugar
    lugar = pasta.folder
  }
  return lugar
}
export function lugarAberto(s: Machine, k: string) {
  return (
    k === 'pc' ||
    (k === 'nuvem' && s.values.net !== 'off') ||
    s.files.some((f) => f.id === k && f.kind === 'pasta' && aoAlcance(s, f))
  )
}
const mesmoNome = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
export const nomeEmUso = (s: Machine, nome: string, pasta: string, menos = '') =>
  s.files.some((f) => f.id !== menos && f.folder === pasta && mesmoNome(f.name, nome))
/** "Mapa de hoje (2)", na pasta que já tem um com esse nome. */
function nomeLivre(s: Machine, nome: string, pasta: string) {
  let livre = nome
  for (let n = 2; nomeEmUso(s, livre, pasta); n++) livre = `${nome.slice(0, 40)} (${n})`
  return livre
}

const EDITOR: Partial<Record<VirtualFile['kind'], AppDoComputador>> = {
  texto: 'Texto',
  projeto: 'Desenho',
  imagem: 'Desenho',
  slides: 'Slides',
  tabela: 'Planilha',
}
/**
 * O texto que se abre só para ler: a missão pede para escrever em partes, e este não tem os começos.
 * O Texto o mostra em cima da folha, e o que a criança escreve continua lá.
 */
export const soParaLer = (c: Pick<SimConfig, 'write'>, f: Pick<VirtualFile, 'kind' | 'body'>) =>
  f.kind === 'texto' && !!c.write?.lines?.[0] && !f.body.startsWith(c.write.lines[0])
const FORA = 'Essa ação não está disponível. Confira o nome e o destino.'
const inteiroAte = (v: string, max: number, min = 0) =>
  /^\d{1,6}$/.test(v) && Number(v) >= min && Number(v) <= max

/** Liga e desliga um item de uma lista marcada: as moedas, os dias de chuva, as flores. */
function alternar(v: Record<string, string>, chave: string, item: string) {
  const antes = (v[chave] ?? '').split(',').filter(Boolean)
  v[chave] = (antes.includes(item) ? antes.filter((x) => x !== item) : [...antes, item])
    .sort((a, b) => Number(a) - Number(b))
    .join(',')
}
export const marcados = (v: Record<string, string>, chave: string) =>
  (v[chave] ?? '').split(',').filter(Boolean)

type Mexida = (value: string, alvo: string, acao: string) => string

/** Tudo o que se faz neste computador. Cada ação devolve por que não deu, ou vazio quando deu. */
function acoesDe(c: SimConfig, s: Machine) {
  const v = s.values
  const find = (k: string) => s.files.find((f) => f.id === k)
  const vivo = (k: string) => {
    const f = find(k)
    return f && aoAlcance(s, f) ? f : undefined
  }
  const tem = (a: AppDoComputador) => c.apps.includes(a)
  const cheio = (mais = 1) => s.files.length + mais > LIMITE_DE_ARQUIVOS
  const novo = (f: Omit<MachineFile, 'id' | 'origin'> & { origin?: string }) => {
    const id = `novo-${++s.serial}`
    s.files.push({ ...f, id, origin: f.origin ?? id })
    return id
  }
  const paraALixeira = (f: MachineFile) => {
    s.trash[f.id] = f.folder
    f.folder = 'lixo'
  }
  const desenho = new RegExp(`^[0-${coresDaMissao(c).length}]{${casasDoDesenho(c)}}$`)

  const colar = (pasta: string, trocar: boolean) => {
    if (!lugarAberto(s, pasta) || !s.clip.length) return FORA
    if (!s.cut && cheio(s.clip.length)) return 'A pasta está cheia.'
    for (const i of s.clip) {
      const item = vivo(i)
      if (!item) return 'Copie um arquivo primeiro.'
      if (s.cut && item.folder === pasta) continue
      const antigo = s.files.find((f) => f.folder === pasta && mesmoNome(f.name, item.name))
      if (trocar && antigo && antigo.id !== item.id) paraALixeira(antigo)
      const nome = nomeLivre(s, item.name, pasta)
      if (s.cut) {
        item.folder = pasta
        item.name = nome
        v.moveu = i
        v.chegou = i
      } else {
        v.chegou = novo({ ...item, name: nome, folder: pasta })
        v.copiou = i
      }
      v[`${s.cut ? 'moveu' : 'copiou'}:${item.origin}`] = 'sim'
    }
    if (s.cut) s.clip = []
    return ''
  }
  const pegar: Mexida = (ids, _, acao) => {
    const itens = ids.split(',').map(vivo)
    if (!tem('Arquivos')) return FORA
    if (!itens.length || itens.some((x) => !x || x.kind === 'pasta'))
      return 'Selecione os arquivos.'
    s.clip = ids.split(',')
    s.cut = acao === 'recortar'
    for (const x of itens) if (x) v[`pegou:${x.origin}`] = 'sim'
    return ''
  }

  const acoes: Record<string, Mexida> = {
    rascunhoEstudo: (dado) => {
      if (!c.estudo || !lerVersao(c.estudo, dado)) return FORA
      v.rascunhoEstudo = dado
      return ''
    },
    documentar: (dado) => {
      const erro = testarVersao(c.estudo, v, dado)
      if (!erro) delete v.rascunhoEstudo
      return erro
    },
    investigar: (dado) => ensaiarLab(c.lab, v, dado, c.comparacaoOrientada),
    revisarLab: (dado) => {
      if (
        !(c.lab || c.flow || typeof c.workshop === 'string') ||
        !(v.fluxo || v.ensaio || v.laboratorio) ||
        dado.trim().length < 8 ||
        dado.length > 420
      )
        return 'Indique o que mudou e o que você observou.'
      if (c.lab && !v.comparou)
        return 'Registre duas versões que atendam ao pedido antes de concluir.'
      v.explicou = 'sim'
      v.revisaoLab = dado.trim()
      return ''
    },
    prever: (dado) => {
      const opcoes = c.fields[0]?.choices
      if (
        typeof c.workshop !== 'string' ||
        !opcoes ||
        v.ensaio ||
        v.palpite ||
        (!opcoes.includes(dado) && dado !== 'Ainda vou descobrir')
      )
        return FORA
      v.palpite = dado
      return ''
    },
    ensaiar: (dado) => {
      if (typeof c.workshop !== 'string') return FORA
      if (c.fields.length && !v.palpite)
        return 'Escolha uma hipótese antes do primeiro teste. Você pode mudar de ideia.'
      return registrarTeste(c.workshop, v, dado)
    },
    fluxo: (dado) => editarFluxo(c.flow, v, 'fluxo', dado),
    rodar: (dado) => editarFluxo(c.flow, v, 'rodar', dado),
    // Cada escolha é uma ação, certa ou não: quem diz o que falta é o Conferir.
    oficina: (valor) => {
      if (!tem('Oficina de Ideias') || typeof c.workshop !== 'object') return FORA
      const dia = diaDaOficina(c.workshop)
      if (!lerEscolhas(c.band, dia, valor)) return FORA
      v.plano = valor
      if (resolveuNoDia(c.band, dia, valor)) v.oficina = 'sim'
      else delete v.oficina
      return ''
    },
    digitar: (frase) => {
      if (!tem('Digitação') || !c.typing) return FORA
      if (frase !== fraseDaDigitacao(c.band, c.typing)) return FORA
      v.digitou = 'sim'
      return ''
    },
    /* ── arquivos ── */
    abrir: (k) => {
      const a = find(k)
      if (!a) return FORA
      if (
        !aoAlcance(s, a) ||
        a.kind === 'pasta' ||
        ((a.kind === 'link' || a.folder === 'nuvem') && v.net === 'off')
      )
        return 'Este arquivo precisa de internet.'
      v.aberto = a.id
      v.abertoDe = a.origin
      if (a.origin !== a.id) v[`reaberta:${a.id}`] = a.name
      v[`abriu:${a.origin}`] = 'sim'
      if (a.folder === 'pc' && a.id !== a.origin && v.net === 'off')
        v[`copiaLocal:${a.origin}`] = 'sim'
      const editor = a.kind === 'imagem' ? undefined : EDITOR[a.kind]
      // Cada programa lembra o seu: abrir a tabela não tira do Texto o que a criança estava lendo.
      if (editor) {
        delete v[`lendo:${editor}`]
        v[`${soParaLer(c, a) ? 'lendo' : 'aberto'}:${editor}`] = a.id
      }
      // Quem escreve em partes abre outro texto para ler: ele não ocupa a folha dela.
      if (editor && editor !== 'Planilha' && !soParaLer(c, a)) {
        v[`nomeEditor:${editor}`] = a.name
        v[`rascunho:${editor}`] = a.body
      }
      if (a.kind === 'texto' && !soParaLer(c, a)) v.formato = v[`formato:${a.name}`] ?? 'normal'
      if (a.kind === 'projeto') v.editavel = a.name
      if (v.net === 'off') {
        v.offline = a.body
        v.arquivoOffline = a.id
        v[`semRede:${a.origin}`] = a.id
      }
      return ''
    },
    copiar: pegar,
    recortar: pegar,
    colar: (pasta) => colar(pasta, false),
    /** Colar no lugar do que tinha o mesmo nome. */
    trocar: (pasta) => colar(pasta, true),
    /** Leva direto, sem copiar e colar: o desenho na caixa, a cópia na Nuvem. */
    mover: (k, pasta) => {
      const f = vivo(k)
      if (!tem('Arquivos') || !f || f.kind === 'pasta' || !lugarAberto(s, pasta)) return FORA
      if (f.folder === pasta) return 'Este arquivo já está aí.'
      f.name = nomeLivre(s, f.name, pasta)
      f.folder = pasta
      v.moveu = k
      v.chegou = k
      v[`moveu:${f.origin}`] = 'sim'
      return ''
    },
    nova: (nome, pasta) => {
      if (!nomeValido(nome)) return 'Use um nome com letras ou números, sem barras.'
      if (!tem('Arquivos') || !lugarAberto(s, pasta) || cheio()) return FORA
      if (nomeEmUso(s, nome.trim(), pasta)) return 'Já existe uma pasta com esse nome.'
      v.chegou = novo({ kind: 'pasta', name: nome.trim(), folder: pasta, body: '' })
      return ''
    },
    renomear: (nome, k) => {
      const f = vivo(k)
      if (!f) return FORA
      if (nomeEmUso(s, nome.trim(), f.folder, k)) return 'Esse nome já está em uso. Escolha outro.'
      if (!nomeValido(nome)) return 'Use um nome com letras ou números, sem barras.'
      f.name = nome.trim()
      if (v.aberto === f.id) delete v.aberto
      return ''
    },
    excluir: (ids) => {
      const lista = ids.split(',')
      const itens = lista.map(vivo)
      if (!tem('Arquivos') || new Set(lista).size !== lista.length) return FORA
      if (itens.some((x) => !x)) return 'Selecione os arquivos de novo.'
      for (const x of itens) if (x) paraALixeira(x)
      return ''
    },
    restaurar: (k) => {
      const a = find(k)
      if (a?.folder !== 'lixo') return FORA
      const casa = s.trash[a.id] ?? 'pc'
      a.folder = lugarAberto(s, casa) ? casa : 'pc'
      if (nomeEmUso(s, a.name, a.folder, a.id)) a.name = `${a.name.slice(0, 34)} (recuperado)`
      v.restaurou = a.id
      v.chegou = a.id
      v[`voltou:${a.origin}`] = 'sim'
      return ''
    },
    /** Volta a uma versão do histórico. A de hoje continua lá. */
    versao: (qual, k) => {
      const f = vivo(k)
      const escolhida = f?.versions?.find((x) => x.id === qual)
      if (!f || !escolhida) return FORA
      f.body = escolhida.body
      if (f.info) f.info = { ...f.info, size: escolhida.size }
      v[`versao:${f.origin}`] = qual
      return ''
    },
    acesso: (quem, k) => {
      if (!tem('Arquivos') || !['Só eu', 'Leitura', 'Edição'].includes(quem)) return FORA
      if (k) {
        if (vivo(k)?.folder !== 'nuvem') return 'Só o que está na Nuvem pode ser compartilhado.'
        v[`acesso:${k}`] = quem
      }
      v.acesso = quem
      return ''
    },
    /** Guarda o que está no editor. O valor traz o tipo, o nome e o conteúdo. */
    salvar: (tudo, pasta) => {
      if (!lugarAberto(s, pasta)) return 'Escolha uma pasta disponível. Sem internet, use Este PC.'
      const [kind = '', nome = '', ...resto] = tudo.split('|')
      const body = resto.join('|')
      const editor = EDITOR[kind as VirtualFile['kind']]
      if (!nomeValido(nome) || !editor) return 'Escolha outro nome.'
      if (!tem(editor)) return 'Abra o programa certo.'
      if (!body.trim()) return 'Crie o conteúdo antes de salvar.'
      if (editor === 'Desenho' && (!desenho.test(body) || !/[1-9]/.test(body)))
        return 'Pinte alguns quadradinhos antes de salvar.'
      if (kind === 'slides') {
        const telas = body.split('~')
        if (telas.length !== quantosSlides(c) || telas.some((t) => !t.trim()))
          return telas.length === 2 || quantosSlides(c) === 2
            ? 'Preencha os dois slides antes de salvar.'
            : 'Preencha todos os slides antes de salvar.'
      }
      const antigo = s.files.find((x) => x.folder === pasta && mesmoNome(x.name, nome))
      if (antigo && antigo.kind !== kind) return 'Use outro nome para manter a versão editável.'
      if (!antigo && cheio()) return 'A pasta está cheia.'
      if (kind === 'texto') v[`formato:${nome}`] = v.formato ?? 'normal'
      if (antigo) antigo.body = body
      v.chegou =
        antigo?.id ?? novo({ folder: pasta, kind: kind as VirtualFile['kind'], name: nome, body })
      v[`salvo-${kind}`] = nome
      if (v.net === 'off' && pasta === 'pc' && kind === 'texto') v.escreveuOffline = body
      if (kind === 'texto' && body.trim().length >= 8) v.escreveu = 'sim'
      return ''
    },

    /* ── navegador ── */
    busca: (q) => {
      if (!tem('Navegador') || v.net === 'off' || q.length > 80) return FORA
      s.results = buscar(c, q).map((p) => p.id)
      v.busca = q
      return ''
    },
    pagina: (k) => {
      if (!s.results.includes(k) || v.net === 'off') return FORA
      if (!s.seen.includes(k)) s.seen.push(k)
      v.pagina = k
      return ''
    },
    endereco: (k) => {
      if (!tem('Navegador') || v.net === 'off' || !c.pages.some((p) => p.id === k)) return FORA
      if (!s.seen.includes(k)) s.seen.push(k)
      v.pagina = k
      return ''
    },
    favorito: (k) => {
      if (!s.seen.includes(k)) return FORA
      v[`fav:${k}`] = v[`fav:${k}`] ? '' : 'sim'
      return ''
    },
    citar: (k) => {
      if (!s.seen.includes(k)) return FORA
      const antes = marcados(v, 'citar')
      v.citar = (antes.includes(k) ? antes.filter((a) => a !== k) : [...antes, k].slice(-2))
        .sort()
        .join(',')
      return ''
    },
    baixar: (k) => {
      const p = s.seen.includes(k) ? c.pages.find((x) => x.id === k) : undefined
      if (!p || cheio()) return FORA
      if (!nomeEmUso(s, p.title, 'pc'))
        v.chegou = novo({ kind: 'texto', folder: 'pc', name: p.title, body: p.body })
      v[`baixou:${k}`] = 'sim'
      return ''
    },

    /* ── ajustes e mensagens ── */
    net: (qual) => {
      if (!tem('Ajustes') || !['on', 'off'].includes(qual)) return FORA
      v.net = qual
      return ''
    },
    saida: (qual) => {
      if (!tem('Ajustes') || !['Caixas', 'Fones'].includes(qual)) return FORA
      v.saida = qual
      return ''
    },
    anexo: (k) => {
      const f = vivo(k)
      if (!f || f.kind === 'pasta') return FORA
      v.anexo = k
      v.anexoDe = f.origin
      return ''
    },
    enviar: (recado) => {
      if (v.net === 'off') return 'Ligue a internet em Ajustes para enviar.'
      if (!recado.trim()) return 'Escreva um recado antes de enviar.'
      const f = v.anexo ? vivo(v.anexo) : undefined
      if (!f) return 'Escolha o arquivo do anexo.'
      if (!tem('Mensagens')) return FORA
      v.enviado = recado
      v.enviadoId = f.id
      v.enviadoDe = f.origin
      v.remessa = f.body
      return ''
    },

    /* ── editores ── */
    nome: (tudo) => {
      const [editor = '', ...resto] = tudo.split('|')
      if (
        !['Texto', 'Desenho', 'Slides', 'Planilha'].includes(editor) ||
        !tem(editor as AppDoComputador) ||
        tudo.length > 60
      )
        return FORA
      v[`nomeEditor:${editor}`] = resto.join('|')
      return ''
    },
    formato: (qual) => {
      if (!tem('Texto') || !['normal', 'forte'].includes(qual)) return FORA
      v.formato = qual
      return ''
    },
    rascunho: (texto, editor) => {
      if (
        !['Texto', 'Desenho', 'Slides', 'Mensagens'].includes(editor) ||
        !tem(editor as AppDoComputador)
      )
        return FORA
      if (editor === 'Desenho' && !desenho.test(texto)) return 'Use a grade do desenho.'
      v[`rascunho:${editor}`] = texto
      return ''
    },
    /** Um quadradinho: a posição em hexadecimal e a cor. */
    traco: (ponto) => {
      const onde = Number.parseInt(ponto.slice(0, 2), 16)
      if (
        !tem('Desenho') ||
        !/^[0-9a-f]{2}[0-9]$/.test(ponto) ||
        onde >= casasDoDesenho(c) ||
        Number(ponto[2]) > coresDaMissao(c).length
      )
        return 'Use a grade do desenho.'
      const antes = v['rascunho:Desenho'] ?? papelEmBranco(c)
      v['rascunho:Desenho'] = antes.slice(0, onde) + ponto[2] + antes.slice(onde + 1)
      return ''
    },
    /** Um pedaço da frase: entra no fim ou, tocado de novo, sai. */
    bloco: (i) => {
      const blocos = c.write?.blocks
      if (!tem('Texto') || !blocos || !inteiroAte(i, blocos.length - 1)) return FORA
      const antes = marcados(v, 'blocos')
      v.blocos = (antes.includes(i) ? antes.filter((x) => x !== i) : [...antes, i]).join(',')
      return ''
    },
    /** Põe a figura no quadro da história. Tocada de novo, ela sai. */
    quadro: (i, onde) => {
      const p = painelDoTipo(c, 'historia')
      if (!p || !inteiroAte(i, p.quadros.length - 1) || !inteiroAte(onde, p.quadros.length - 1))
        return FORA
      const estava = v[`quadro:${onde}`]
      for (let n = 0; n < p.quadros.length; n++) if (v[`quadro:${n}`] === i) delete v[`quadro:${n}`]
      if (estava !== i) v[`quadro:${onde}`] = i
      delete v.apresentar
      return ''
    },
    apresentar: (body) => {
      const p = painelDoTipo(c, 'historia')
      if (p) {
        if (p.quadros.some((_, n) => v[`quadro:${n}`] === undefined))
          return 'Ponha uma figura em cada quadro.'
      } else if (
        !s.files.some(
          (x) =>
            x.kind === 'slides' &&
            x.body === body &&
            body.split('~').filter((t) => t.trim()).length >= 2 &&
            aoAlcance(s, x),
        ) &&
        // Onde a criança escolhe a frase, os cartazes passam sem precisar salvar.
        !(
          c.slides?.choices &&
          body === v['rascunho:Slides'] &&
          body.split('~').every((t) => t.trim())
        )
      )
        return 'Salve os slides antes de apresentar.'
      v.apresentar = 'sim'
      v.apresentado = body
      return ''
    },

    /* ── perguntas ── */
    campo: (resposta, k) => {
      if (!c.fields.some((t) => t.id === k && t.choices.includes(resposta))) return FORA
      v[`campo:${k}`] = resposta
      return ''
    },

    /* ── laboratórios ── */
    canteiro: (i) => {
      const p = painelDoTipo(c, 'canteiro')
      if (p?.modo !== 'medir' || !inteiroAte(i, 99)) return FORA
      const lado = (Number(i) % 10) + 1
      const altura = Math.floor(Number(i) / 10) + 1
      if (lado > p.colunas || altura > p.linhas) return FORA
      v.lado = String(lado)
      v.altura = String(altura)
      return ''
    },
    lado: (n) => {
      const p = painelDoTipo(c, 'canteiro')
      if (p?.modo !== 'medir' || !inteiroAte(n, p.colunas, 1)) return FORA
      v.lado = n
      return ''
    },
    altura: (n) => {
      const p = painelDoTipo(c, 'canteiro')
      if (p?.modo !== 'medir' || !inteiroAte(n, p.linhas, 1)) return FORA
      v.altura = n
      return ''
    },
    /** Guarda o formato de agora na lista "Já testei". */
    teste: () => {
      if (!painelDoTipo(c, 'canteiro')?.testes) return FORA
      const formato = formatoDoCanteiro(v)
      const antes = marcados(v, 'testes')
      if (antes.includes(formato)) return 'Este formato já está na lista.'
      v.testes = [...antes, formato].slice(-6).join(',')
      v[`testou:${formato}`] = 'sim'
      return ''
    },
    planta: (i) => {
      const p = painelDoTipo(c, 'canteiro')
      if (p?.modo !== 'plantar' || !inteiroAte(i, p.colunas * p.linhas - 1)) return FORA
      alternar(v, 'flores', i)
      return ''
    },
    marca: (i) => {
      const p = painelDoTipo(c, 'clima')
      if (p?.modo !== 'semana' || !inteiroAte(i, p.dias.length - 1)) return FORA
      alternar(v, 'marcas', i)
      return ''
    },
    moeda: (i) => {
      const p = painelDoTipo(c, 'cofre')
      if (!p || !inteiroAte(i, p.moedas - 1)) return FORA
      alternar(v, 'moedas', i)
      return ''
    },
    nota: (i) => {
      const p = painelDoTipo(c, 'notas')
      if (!p || !inteiroAte(i, p.notas.length - 1)) return FORA
      alternar(v, 'notas', i)
      return ''
    },
    voto: (i) => {
      const p = painelDoTipo(c, 'votos')
      const agora = Number(v.total || 0)
      if (!p || agora >= p.fila.length || String(p.fila[agora]?.opcao) !== i)
        return p?.modo === 'figuras'
          ? 'Olhe o desenho da escolha. Ele mora em outra fila.'
          : 'Procure a opção com o nome da resposta.'
      v.total = String(agora + 1)
      return ''
    },
    porcento: (liga) => {
      if (!painelDoTipo(c, 'votos')?.porcento) return FORA
      v.porcento = liga ? 'sim' : ''
      return ''
    },
    linha: (i) => {
      const p = painelDe(c)
      const total =
        p?.tipo === 'clima' && p.modo === 'faixas'
          ? p.dias.length
          : p?.tipo === 'jornal'
            ? p.edicoes.length
            : 0
      if (!inteiroAte(i, total - 1)) return FORA
      v.linha = i
      v[`linha:${i}`] = 'sim'
      return ''
    },
    produto: (i) => {
      const p = painelDoTipo(c, 'carrinhos')
      if (!p || !inteiroAte(i, p.lojas.length - 1)) return FORA
      v.produto = i
      v[`somou:${i}`] = 'sim'
      if (Number(v.quantidade ?? 1) === 1) v[`comparou:${i}`] = 'sim'
      v.caixas = v.quantidade ?? '1'
      return ''
    },
    quantidade: (n) => {
      const p = painelDoTipo(c, 'carrinhos')
      if (!p?.quantidade || !inteiroAte(n, p.quantidade.max, 1)) return FORA
      v.quantidade = n
      v.caixas = n
      return ''
    },
    contato: (i) => {
      const p = painelDoTipo(c, 'pix')
      if (!p || v.pix || !inteiroAte(i, p.contatos.length - 1)) return FORA
      v.contato = i
      return ''
    },
    pago: (quanto) => {
      if (!painelDoTipo(c, 'pix') || (quanto && !/^\d{1,6}$/.test(quanto))) return FORA
      if (quanto) v.pago = quanto
      else delete v.pago
      return ''
    },
    pix: (quanto) => {
      const p = painelDoTipo(c, 'pix')
      if (!p || !tem('Banco') || v.pix) return FORA
      if (p.contatos.length > 1 && v.contato === undefined) return 'Escolha quem vai receber.'
      if (!Number(quanto) || Number(quanto) > p.saldo)
        return 'Digite um valor maior que zero e que caiba no saldo.'
      if (quanto !== String(Number(v.pago))) return FORA
      v.pix = quanto
      v.recebeu = v.contato ?? '0'
      return ''
    },
    /** O comprovante sai da tela e a criança testa outro pagamento. */
    outroPix: () => {
      if (!v.pix) return FORA
      for (const k of ['pix', 'pago', 'recebeu', 'contato']) delete v[k]
      return ''
    },
    periodos: (n) => {
      const p = painelDe(c)
      const max = p?.tipo === 'periodos' || p?.tipo === 'semanas' ? p.max : -1
      if (!inteiroAte(n, max)) return FORA
      v.periodos = n
      return ''
    },
    mes: (i) => {
      const p = painelDoTipo(c, 'momentos')
      if (!p || !inteiroAte(i, p.itens.length, 1)) return FORA
      v.mes = i
      v[`mes:${i}`] = 'sim'
      return ''
    },

    /* ── planilha ── */
    cel: (n, onde) => {
      const p = painelDoTipo(c, 'tabela')
      if (
        !p?.preencher ||
        !tem('Planilha') ||
        !inteiroAte(onde, p.linhas.length - 1) ||
        !/^-?[0-9]{0,6}([,.][0-9]{0,2})?$/.test(n)
      )
        return FORA
      v[`cel:${onde}`] = n.replace(',', '.')
      return ''
    },
    grafico: (qual) => {
      if (!tem('Planilha') || !(qual === '' || inteiroAte(qual, 3, 1))) return FORA
      if (qual) v.grafico = qual
      else delete v.grafico
      return ''
    },
    ordem: (liga) => comandoDaTabela('ordem', liga),
    filtro: (liga) => comandoDaTabela('filtro', liga),
    soma: (liga) => comandoDaTabela('soma', liga),
    media: (liga) => comandoDaTabela('media', liga),
  }
  function comandoDaTabela(qual: 'ordem' | 'filtro' | 'soma' | 'media', liga: string) {
    if (!painelDoTipo(c, 'tabela')?.comandos.includes(qual)) return FORA
    if (liga) {
      v[qual] = 'sim'
      v[`${qual}:usou`] = 'sim'
    } else delete v[qual]
    return ''
  }

  return acoes
}
const COM_ALVO: ReadonlySet<string> = new Set([
  'mover',
  'nova',
  'renomear',
  'versao',
  'acesso',
  'salvar',
  'rascunho',
  'campo',
  'cel',
  'quadro',
])

function fazer(acoes: Record<string, Mexida>, [key, value]: Command): string {
  const corte = key.indexOf(':')
  const acao = corte < 0 ? key : key.slice(0, corte)
  const alvo = corte < 0 ? '' : key.slice(corte + 1)
  if (alvo.includes(':') || !Object.hasOwn(acoes, acao)) return FORA
  // As ações com alvo pedem um, e as sem alvo não aceitam sobra.
  if (COM_ALVO.has(acao) ? !alvo && acao !== 'acesso' : alvo) return FORA
  return acoes[acao]?.(value, alvo, acao) ?? FORA
}

/** Faz uma ação. Devolve a frase que explica por que não deu, ou vazio quando deu. */
export const executar = (c: SimConfig, s: Machine, passo: Command): string =>
  fazer(acoesDe(c, s), passo)

/** "6x4", sempre com o lado maior na frente: 4 por 6 é o mesmo formato. */
export function formatoDoCanteiro(v: Record<string, string>) {
  const lados = [Number(v.lado ?? 1), Number(v.altura ?? 1)].sort((a, b) => b - a)
  return lados.join('x')
}

export function reproduzir(c: SimConfig, steps: readonly Command[]) {
  const s = iniciar(c)
  const acoes = acoesDe(c, s)
  for (const cmd of steps) if (fazer(acoes, cmd)) return null
  return s
}
