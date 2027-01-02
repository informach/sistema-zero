/** As frases das três ferramentas, prontas. É a fonte dos textos: copie daqui, sem reescrever.
    {masculino/feminino} escolhe pelo filho; {nome} é o primeiro nome. As funções mostram como cada frase é montada.
    node ferramentas/conferir.mjs monta todas as combinações e aponta defeito. */
import { readFileSync } from 'node:fs'

export const FIGURAS = Object.fromEntries(
  readFileSync(new URL('./figuras.txt', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => {
      const [id, dia, depois, fez, em, paradas, boas] = l.split('|').map((x) => x.trim())
      return [
        id,
        {
          dia,
          depois,
          fez,
          em,
          paradas: paradas
            ? paradas.split(';').map((p) => {
                const [rotulo, aviso, fim] = p.split(' / ').map((x) => x.trim())
                return { rotulo, aviso, fim }
              })
            : [],
          boas: boas
            ? boas.split(';').map((b) => {
                const [d, texto] = b.split(':').map((x) => x.trim())
                return { desenho: d.replace('*', ''), texto, pequeno: d.startsWith('*') }
              })
            : [],
        },
      ]
    }),
)
/** Troca {ele/ela} e {nome}. */
export const fala = (t, filho) =>
  t
    .replaceAll('{nome}', filho.nome)
    .replace(/\{([^{}/]*)\/([^{}/]*)\}/g, (_, m, f) => (filho.ela ? f : m))
const DEZ = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez']
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1)

/* ── Agora e depois ── */
/** Serve para figura sem ponto de parada e para foto de casa. */
export const PARADA_LIVRE = {
  rotulo: 'Terminar o que tá fazendo',
  aviso: 'Você termina isso',
  fim: 'Você parou na hora combinada',
}
export const aviso = (min, parada, depois) =>
  `“Mais ${DEZ[min] ?? min} ${min === 1 ? 'minuto' : 'minutos'}. ${parada.aviso}, e depois ${depois}.”`
export const conseguiu = (parada, fez) => `“${parada.fim} e ${fez}!”`
export const oDia = (figuras) => `“${figuras.map((f) => `${f.dia}.`).join(' ')}”`
export const MOTIVOS = {
  Choveu: 'Choveu.',
  Fechou: 'Tá fechado.',
  'Ficou tarde': 'Ficou tarde.',
  Outro: 'O plano mudou.',
}
export const mudou = (motivo, sai, entra, continua) =>
  `“${MOTIVOS[motivo]} ${sai.dia}, não. Hoje ${entra.depois}.${continua ? ` Depois ${continua.depois}, igualzinho.` : ''}”`
/** Foto de casa: o nome que a família escreveu entra no lugar das palavras da figura. */
export const daFoto = (nome) => ({
  dia: nome,
  depois: `é ${nome}`,
  fez: 'conseguiu parar',
  em: 'nessa hora',
  paradas: [],
  boas: [],
})
/** As figuras que dá pra receber numa espera, com o nome do objeto. */
export const ESPERA = {
  carrinhos: ['o carrinho', 'É seu!'],
  agua: ['a água', 'É sua!'],
  lanche: ['o lanche', 'É seu!'],
  blocos: ['os blocos', 'São seus!'],
  boneca: ['a boneca', 'É sua!'],
  massinha: ['a massinha', 'É sua!'],
  desenhar: ['os lápis', 'São seus!'],
  bola: ['a bola', 'É sua!'],
  quebra: ['a peça', 'É sua!'],
  ler: ['o livro', 'É seu!'],
  jogar: ['o controle', 'É seu!'],
  celular: ['o celular', 'É sua vez!'],
}
/** Os tamanhos da espera, em segundos. "Ficou fácil" sobe um, "Ficou difícil" desce um. */
export const TAMANHOS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60]
/** O que a pessoa marcou na atividade da aula 4. */
export const COMECO = { 'Quase nada': 1, 'Uns segundos': 3, 'Um minutinho': 30 }
export const espera = (id, s) => ({
  mostre: `Mostre ${ESPERA[id][0]} e fale`,
  frase:
    s === 1
      ? `“${ESPERA[id][1]} Vamos contar um?”`
      : s <= 10
        ? `“${ESPERA[id][1]} Vamos contar até ${DEZ[s]}?”`
        : `“${ESPERA[id][1]} Quando as bolas encherem, eu te dou.”`,
  fim:
    s <= 10
      ? '“Você esperou eu contar! Agora é a sua vez.”'
      : '“Você esperou as bolas encherem! Agora é a sua vez.”',
  parou: 'Entregue agora, com calma. A espera é que tava grande.',
})
export const DIFICIL = {
  agora:
    'Fique perto e fale pouco. O combinado continua valendo, sem sermão e sem mais dez minutos.',
  mudar: [
    ['Avisar mais cedo', 'Dez minutos, em vez de cinco.'],
    ['Escolher outro ponto de parada', 'Um que chegue mais rápido.'],
  ],
}

/* ── Diário das crises ── */
/** id: nome, pista que aparece no ajuste, o ajuste e a ferramenta que ele abre. */
export const CORPO = {
  bem: ['Tava bem'],
  sono: ['Dormiu mal', 'Nos dias de sono ruim, pedir menos e deixar o treino pra depois'],
  fome: ['Com fome', 'Oferecer um lanche antes da hora que costuma ser difícil'],
  dor: ['Com dor'],
  diferente: [
    'Dia diferente',
    'Nos dias diferentes, mostrar o dia com duas ou três figuras',
    'agora:dia',
  ],
  cansado: ['{Cansado/Cansada}', 'Dar um tempo quieto antes de pedir qualquer coisa'],
}
export const ANTES = {
  barulho: ['Barulho', 'Desligar a televisão antes de chamar pro jantar ou pro banho'],
  parar: ['Hora de parar', 'Mostrar quanto falta antes de parar', 'agora:parar'],
  mudou: ['Mudança de planos', 'Mostrar a mudança com figura, assim que você souber', 'agora:dia'],
  espera: ['Espera', 'Treinar uma espera pequena nos dias bons', 'agora:espera'],
  nao: ['Ouviu um não', 'Falar o não e mostrar quando vai ser a vez', 'agora:dia'],
  tarefa: ['Tarefa difícil', 'Diminuir a tarefa e ensinar a pedir ajuda'],
  errou: ['Errou ou perdeu', 'Ficar perto quando {ele/ela} erra e oferecer duas ajudas curtas'],
  dizer: ['Não conseguiu dizer', 'Treinar um pedido só, brincando, nos dias calmos'],
  gente: ['Muita gente', 'Ir num horário mais vazio e ficar menos tempo'],
  luz: ['Luz ou cheiro', 'Diminuir a luz ou o cheiro antes de {ele/ela} chegar'],
}
export const FEZ = {
  grito: 'Gritou ou chorou',
  chao: 'Foi pro chão',
  ouvido: 'Tapou os ouvidos',
  bateu: 'Bateu ou jogou',
  correu: 'Saiu correndo',
  travou: 'Travou e ficou {quieto/quieta}',
  machucou: 'Se machucou',
}
export const TEMPO = ['Até 5 min', '5 a 20 min', 'Mais de 20']
export const DEPOIS = {
  saiu: 'Saiu do lugar',
  acabou: 'A tarefa acabou',
  ganhou: 'Ganhou o que queria',
  perto: 'Alguém chegou perto',
  sozinho: 'Ficou {sozinho/sozinha}',
  nada: 'Nada mudou',
}
export const AJUDOU = {
  quieto: 'Lugar quieto',
  pouco: 'Falar pouco',
  som: 'Desligar o som',
  colo: 'Colo ou abraço',
  fone: 'Fone',
  tempo: 'Dar tempo',
}
/** O que deu certo: nome e frase. Em "pediu", a frase segue o jeito de pedir do combinado. */
export const PEDIU = {
  palavra: '“Você me falou, e eu entendi!”',
  figura: '“Você me deu a figura, e eu entendi!”',
  gesto: '“Você fez o sinal, e eu entendi!”',
  aparelho: '“Você usou o aparelho, e eu entendi!”',
  nao: '“Você me pediu, e eu entendi!”',
}
export const CERTO = {
  pediu: ['Pediu do jeito {dele/dela}', null],
  esperou: ['Esperou', '“Você esperou a sua vez!”'],
  parou: ['Parou na hora combinada', '“Você parou na hora que a gente combinou!”'],
  mudou: ['Aceitou a mudança', '“O plano mudou, e você conseguiu vir junto!”'],
  voltou: ['Errou e voltou', '“Você ficou {bravo/brava} e voltou!”'],
  outra: ['Outra coisa', 'Fale exatamente o que você viu, do seu jeito.'],
}
export const FIM_DO_TESTE = {
  menos: [
    '{pista} apareceu menos',
    'Pode ter sido o ajuste, e pode ter sido outra coisa também. Se tá ajudando, vale continuar.',
  ],
  igual: [
    'Ainda não mudou',
    'Então o caminho não era esse, e agora você já sabe. Vocês não fizeram nada de errado.',
  ],
  mais: [
    '{pista} apareceu mais vezes',
    'Pare esse ajuste por enquanto e converse com quem acompanha {o/a} {nome}. Leve o resumo, que ele ajuda.',
  ],
  poucos: [
    'Ainda é cedo pra saber',
    'Vocês fizeram em poucos dias, e tudo bem. Dá pra tentar por mais duas semanas ou escolher um ajuste mais fácil.',
  ],
}

/* ── Na hora da crise ── */
export const AJUDA = {
  quarto: 'ir pro quarto',
  fone: 'usar o fone',
  perto: 'ficar perto',
  apertar: 'apertar a almofada',
  agua: 'beber água',
}
/** Na rua não tem quarto nem almofada. */
export const SO_EM_CASA = ['quarto', 'apertar']
export const ajuda = (ids, rua) => {
  const l = ids.filter((x) => !rua || !SO_EM_CASA.includes(x)).map((x) => AJUDA[x] ?? x)
  if (!l.length) return ''
  return `${maiuscula(l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0])}.`
}
export const ABRACO = {
  gosta: 'Ofereça um abraço. Se {ele/ela} quiser, dê.',
  vier: 'Abraço, só se {ele/ela} vier.',
  nao: 'Sem abraço. Ficar perto já ajuda.',
  vazio: 'Não abrace de surpresa. Espere {ele/ela} vir.',
}
/** x: o que a pessoa escreveu (a palavra, o que tem na figura ou o gesto). */
export const PEDIDO = {
  palavra: (x) => `{Ele/Ela} fala ${x ? `“${x}”` : 'uma palavra'}. Atenda na hora.`,
  figura: (x) => `{Ele/Ela} entrega a figura${x ? `: ${x}` : ''}. Atenda na hora.`,
  gesto: (x) => `{Ele/Ela} faz um gesto${x ? `: ${x}` : ''}. Atenda na hora.`,
  aparelho: () => `{Ele/Ela} pede pelo aparelho. Atenda na hora.`,
  nao: () => `{Ele/Ela} ainda não tem um pedido combinado. Dê uma pausa mesmo sem {ele/ela} pedir.`,
}
export const CAMPO_DO_PEDIDO = {
  palavra: 'Qual palavra?',
  figura: 'O que tem na figura?',
  gesto: 'Como é o gesto?',
}
/** Depois da crise: acolher, pela dificuldade. As chaves são as do Diário. */
export const ACOLHER = {
  barulho: '“Tava muito barulho, né? Foi difícil pra você.”',
  parar: '“Você queria continuar, e a gente teve que parar. Foi difícil, né?”',
  mudou: '“O plano mudou de repente. Foi difícil, né?”',
  espera: '“Demorou muito, né? Esperar foi difícil pra você.”',
  nao: '“Você queria muito, e eu falei que não. Foi difícil, né?”',
  tarefa: '“Aquilo tava difícil, né? Cansa mesmo.”',
  errou: '“Não saiu do jeito que você queria. Deu raiva, né?”',
  dizer: '“Você queria me mostrar uma coisa, e eu não entendi. Foi difícil, né?”',
  gente: '“Tinha muita gente, né? Foi difícil pra você.”',
  luz: '“Tinha uma coisa te incomodando lá, né? Foi difícil pra você.”',
  naosei: '“Foi difícil pra você, né? Eu tô aqui.”',
}
/** E mostrar outro jeito, pelo pedido que a família combinou. */
export const OUTRO_JEITO = {
  palavra: (x) => `“Da próxima vez, me fala ${x ? `‘${x}’` : '‘pausa’'}.” E fale junto, uma vez.`,
  figura: () => '“Da próxima vez, me dá essa.” E mostre a figura.',
  gesto: () => '“Da próxima vez, faz assim.” E mostre o gesto.',
  aparelho: () => '“Da próxima vez, me mostra aqui.” E aponte no aparelho.',
  nao: () => '“Da próxima vez, me puxa pela mão.” E mostre como é.',
  naoTeen: () => '“Da próxima vez, o que te ajuda?” E espere a resposta, sem pressa.',
}
/** Os três lembretes usam o mesmo e-mail. O assunto não fala em crise: outra pessoa pode ver a tela do celular. */
export const EMAIL = {
  assunto: 'O lembrete que você pediu',
  texto: 'Oi! Você pediu pra gente te lembrar hoje. Quando der, é só tocar no botão.',
  botao: 'Abrir',
  sair: 'Não quero mais este lembrete',
}
