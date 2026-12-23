// Gera as pranchas da proposta "Multiplayer na escola: a sala da turma" (23/12/2026).
// Saída em ./project (uma .dc.html por prancha + canvas.json).
// Alturas: `node medir.mjs` mede cada prancha a 1:1 e grava ./alturas.json; rode este script de novo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const saida = join(aqui, 'project')
mkdirSync(saida, { recursive: true })
const alturas = existsSync(join(aqui, 'alturas.json'))
  ? JSON.parse(readFileSync(join(aqui, 'alturas.json'), 'utf8'))
  : {}

const CSS = `body{margin:0;font-family:Nunito,system-ui,sans-serif;color:#0f1a33;background:#eef3fa}
a{color:#1b5cf3}a:hover{color:#164cca}
.card{border:1px solid #d6deea;border-radius:20px;background:#fff;box-shadow:0 1px 2px rgba(15,26,51,.06),0 4px 14px rgba(15,26,51,.06)}
.kicker{font-weight:800;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#46536e}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border-radius:12px;border:1.5px solid transparent;font:inherit;font-size:15px;font-weight:800;cursor:pointer;white-space:nowrap}
.cta{background:#1b5cf3;color:#fff}.out{background:#fff;border-color:#c3cedf;color:#0f1a33}.perigo{background:#fff;border-color:#e6b3af;color:#b42f27}.quieto{background:transparent;color:#1b5cf3;padding:0 10px}
.flat{border-radius:14px;background:#e3eaf4}.muted{color:#46536e}
.sw{position:relative;flex:none;width:44px;height:26px;border-radius:99px;background:#c3cedf}.sw.on{background:#157a45}.sw i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff}.sw.on i{left:21px}
.kb{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 24px;border-radius:16px;border:2px solid #c3cedf;background:#fff;color:#0f1a33;font:inherit;font-size:17px;font-weight:800;box-shadow:0 4px 0 #c3cedf;cursor:pointer;white-space:nowrap}
.kb.cta{background:#1b5cf3;border-color:#1b5cf3;color:#fff;box-shadow:0 4px 0 #0f3fb0}
.kb.perigo{border-color:#e6b3af;color:#b42f27;box-shadow:0 4px 0 #e6b3af}
.sb{min-height:36px;padding:0 14px;border-radius:12px;border:2px solid #d6deea;background:#fff;color:#0f1a33;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}
.sb.cta{border-color:#1b5cf3;background:#1b5cf3;color:#fff}
.campo{box-sizing:border-box;width:100%;min-height:52px;border-radius:14px;border:2px solid #c3cedf;background:#fff;padding:0 16px;font:inherit;font-size:16px;color:#0f1a33}
.mono{font-family:ui-monospace,Consolas,monospace}
.cn{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}`

const FONTES =
  '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet">'

const pranchas = []
function prancha(arquivo, titulo, largura, corpo) {
  const altura = alturas[arquivo] ?? 700
  pranchas.push({ arquivo, titulo, largura, altura })
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${FONTES}
<style>
${CSS}
</style>
</helmet>
${corpo}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${largura},"height":${altura}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`
  writeFileSync(join(saida, arquivo), html)
}

// ---------- ícones (traço, 24×24) ----------
const ic = (d, t = 20) =>
  `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const I = {
  controle:
    '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><path d="M16 12h.01M18 14h.01"/>',
  ajuda:
    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.3-2.5 3.6"/><path d="M12 17h.01"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>',
  bandeira: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  wifi: '<path d="M2 8.8a15 15 0 0 1 20 0"/><path d="M5 12.6a10 10 0 0 1 14 0"/><path d="M8.5 16.3a5 5 0 0 1 7 0"/><path d="M12 20h.01"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  porta:
    '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><path d="M15 12h.01"/>',
  chave:
    '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.2-8.2"/><path d="m17 6 2 2"/><path d="m15 8 2 2"/>',
  estrela: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  escudo: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
}

// ---------- jogadores: número, forma e cor ----------
const COR = ['#1b5cf3', '#b4235f', '#00727a', '#a64b00']
const FORMA = [
  '<circle cx="12" cy="12" r="7"/>',
  '<path d="M12 5l7 13H5z"/>',
  '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  '<path d="M12 4l8 8-8 8-8-8z"/>',
]
const selo = (n, t = 40) => {
  const r = Math.max(14, Math.round(t * 0.42))
  return `<span aria-hidden="true" style="position:relative;flex:none;width:${t}px;height:${t}px;border-radius:${Math.round(t * 0.28)}px;background:${COR[n - 1]};display:grid;place-items:center"><svg width="${Math.round(t * 0.6)}" height="${Math.round(t * 0.6)}" viewBox="0 0 24 24" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round">${FORMA[n - 1]}</svg><b style="position:absolute;right:-${Math.round(r * 0.3)}px;bottom:-${Math.round(r * 0.3)}px;width:${r}px;height:${r}px;border-radius:50%;background:#fff;border:2px solid ${COR[n - 1]};color:${COR[n - 1]};display:grid;place-items:center;font-size:${Math.round(r * 0.62)}px;font-weight:900;line-height:1">${n}</b></span>`
}

// ---------- moldura do Estúdio (criança) ----------
const topoEstudio = (titulo, direita = '') =>
  `<header style="height:64px;flex:none;background:#012c73;color:#fff;display:flex;align-items:center;gap:12px;padding:0 24px"><strong style="font-size:19px;font-weight:900">Estúdio</strong><span style="color:#9fb4de;font-weight:700">${titulo}</span><span style="flex:1"></span>${direita}</header>`
const topoSala = (jogo) =>
  topoEstudio(
    `Sala de jogo · ${jogo}`,
    `<button type="button" style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:12px;border:0;background:transparent;color:#dce6fa;font:inherit;font-size:15px;font-weight:800">${ic(I.ajuda)}Ajuda</button><button type="button" style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:12px;border:2px solid #4d6aa6;background:#0a3a8c;color:#fff;font:inherit;font-size:15px;font-weight:800">${ic(I.sair)}Sair da sala</button>`,
  )
const janela = (id, iconeCor, icone, titulo, corpo) =>
  `<div role="dialog" aria-modal="true" aria-labelledby="${id}" style="width:540px;box-sizing:border-box;border-radius:24px;background:#fff;border:2px solid #d6deea;box-shadow:0 6px 0 #c3cedf;padding:32px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">
<span style="width:72px;height:72px;border-radius:50%;background:${iconeCor};color:#fff;display:grid;place-items:center">${ic(icone, 36)}</span>
<h2 id="${id}" style="margin:0;font-size:28px;font-weight:900;letter-spacing:-.015em">${titulo}</h2>
${corpo}
</div>`
const p1 = (t) => `<p style="margin:0;font-size:19px;line-height:1.5">${t}</p>`
const p2 = (t) => `<p style="margin:0;font-size:16px;line-height:1.5;color:#46536e">${t}</p>`

// a cena do jogo (o jogo da criança; aqui, um Jogo 2D de coleta)
const cena = (
  extra = '',
) => `<div aria-label="Jogo" style="position:relative;flex:1;min-width:0;border-radius:20px;overflow:hidden;background:linear-gradient(#7cc7f2 0 58%,#6fbf5a 58% 100%);border:2px solid #0f1a33">
<div style="position:absolute;left:6%;top:12%;width:120px;height:44px;border-radius:99px;background:#fff;opacity:.9"></div>
<div style="position:absolute;left:58%;top:8%;width:160px;height:52px;border-radius:99px;background:#fff;opacity:.85"></div>
<div style="position:absolute;left:10%;top:44%;width:90px;height:120px;border-radius:44px 44px 8px 8px;background:#2f7d3a"></div>
<div style="position:absolute;left:74%;top:40%;width:110px;height:140px;border-radius:52px 52px 8px 8px;background:#2a6f34"></div>
<div style="position:absolute;left:30%;top:66%;width:26px;height:26px;border-radius:50%;background:#f6c343;border:3px solid #a46a00"></div>
<div style="position:absolute;left:55%;top:76%;width:26px;height:26px;border-radius:50%;background:#f6c343;border:3px solid #a46a00"></div>
<div style="position:absolute;left:66%;top:63%;width:26px;height:26px;border-radius:50%;background:#f6c343;border:3px solid #a46a00"></div>
<div style="position:absolute;left:24%;top:72%">${selo(1, 46)}</div>
<div style="position:absolute;left:46%;top:60%">${selo(2, 46)}</div>
<div style="position:absolute;left:62%;top:78%">${selo(3, 46)}</div>
<div style="position:absolute;right:16px;top:14px;border-radius:12px;background:rgba(15,26,51,.78);color:#fff;padding:8px 14px;font-weight:900;font-size:18px">Moedas: 7</div>
${extra}
</div>`

// ==================== 0. Mapa ====================
const etapa = (n, t, d) =>
  `<li style="display:flex;gap:14px;align-items:flex-start"><span style="flex:none;width:34px;height:34px;border-radius:50%;background:#1b5cf3;color:#fff;display:grid;place-items:center;font-weight:900">${n}</span><div style="display:flex;flex-direction:column;gap:2px"><strong style="font-size:17px">${t}</strong><span class="muted" style="font-size:15px;line-height:1.45">${d}</span></div></li>`
const bloco = (titulo, etapas) =>
  `<section class="card" style="padding:24px 26px;display:flex;flex-direction:column;gap:16px"><h2 style="margin:0;font-size:22px;font-weight:900">${titulo}</h2><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">${etapas.join('')}</ol></section>`
prancha(
  'Main.dc.html',
  'Mapa',
  1440,
  `<div style="width:1440px;box-sizing:border-box;background:#eef3fa;padding:56px 64px;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;flex-direction:column;gap:8px"><span class="kicker">Multiplayer · Escola</span><h1 style="margin:0;font-size:40px;font-weight:900;letter-spacing:-.02em">Multiplayer na escola: a sala da turma</h1><p class="muted" style="margin:0;font-size:18px;line-height:1.5;max-width:1000px">Na escola, o aluno joga online só com colegas da mesma turma, cada um no próprio tablet, entrando com o crachá. Quem cuida das salas é o professor da turma, para as turmas dele, e a coordenação, para a escola inteira. A sala, a partida, as reações, denunciar e sair são as telas já aprovadas; aqui aparecem só o que muda na escola.</p></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px">
${bloco('Aluno que abre a sala', [
  etapa(
    1,
    'Estúdio, aba "Jogar com a turma"',
    'O aluno abre a sala do próprio jogo. Não há link: a sala aparece para os colegas da turma.',
  ),
  etapa(
    2,
    'Aprova os pedidos',
    'Cada pedido mostra o colega pelo nome do crachá ("Bruno T."), com "da sua turma".',
  ),
  etapa(
    3,
    'Começa a partida',
    'Como na sala da família: quando todo mundo está pronto, quem abriu começa.',
  ),
])}
${bloco('Colega da turma', [
  etapa(
    1,
    'Salas da turma',
    'Uma página com as salas que os colegas abriram agora, cada uma com "Pedir para entrar".',
  ),
  etapa(2, 'Espera a resposta', 'As janelas já aprovadas: "Pedido enviado" e "Desta vez não deu".'),
  etapa(
    3,
    'Sala e partida',
    'As telas já aprovadas. Se a escola encerrar a sala ou tirar o aluno, ele vê o aviso e volta ao Estúdio.',
  ),
])}
${bloco('Professor da turma, no Escola', [
  etapa(
    1,
    'Turma, aba "Salas de jogo"',
    'As salas abertas agora, quem está em cada uma e o que foi encerrado hoje.',
  ),
  etapa(
    2,
    'Encerrar ou tirar',
    'Com motivo. O motivo fica no registro da turma, com o nome de quem fez e a hora.',
  ),
  etapa(3, 'Combinados', 'Liga ou desliga as salas de jogo da turma. Começa desligado.'),
])}
${bloco('Coordenação, no Escola', [
  etapa(1, 'Visão da unidade', 'Um cartão com as salas abertas agora em todas as turmas.'),
  etapa(2, 'Na turma', 'A mesma aba "Salas de jogo" de cada turma, com encerrar e tirar.'),
])}
</div>
</div>`,
)

// ==================== Aluno: quem abre a sala ====================
prancha(
  'Aluno-JogarComATurma.dc.html',
  'Aluno: aba Jogar com a turma',
  1200,
  `<div style="width:1200px;box-sizing:border-box;background:#e9eef6;padding:24px;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;gap:4px;border-bottom:1px solid #d6deea"><span style="padding:10px 14px;font-weight:800;font-size:14px;color:#46536e">Problemas</span><span style="padding:10px 14px;font-weight:800;font-size:14px;color:#0f1a33;border-bottom:3px solid #0f1a33;margin-bottom:-1px">Jogar com a turma</span></div>
<section aria-label="Jogar com a turma" style="border:2px solid #d6deea;border-radius:16px;background:#fff;padding:16px;display:flex;flex-direction:column;gap:12px">
<h3 style="margin:0;font-size:15px;font-weight:800">Jogar com a turma</h3>
<p style="margin:0;font-size:13px;line-height:1.45;color:#46536e">Abra uma sala com este jogo. Os colegas da sua turma veem a sala e pedem para entrar, e você aprova. Cada pessoa joga no próprio tablet. A sala usa a última versão salva do seu projeto.</p>
<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px">
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px">
<strong style="font-size:14px">Quem vê a sala</strong>
<p style="margin:0;font-size:13px;line-height:1.45;color:#46536e">A sala aparece em "Salas da turma" para os colegas do 5º A. Ninguém de fora da turma entra.</p>
</div>
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px">
<strong style="font-size:14px">Pedidos para entrar (1)</strong>
<div style="display:flex;align-items:center;gap:8px"><span style="flex:1;font-size:14px"><strong>Júlia M.</strong> <span style="color:#46536e">da sua turma, pediu agora</span></span><button type="button" class="sb cta">Aprovar</button><button type="button" class="sb">Recusar</button></div>
</div>
</div>
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px">
<strong style="font-size:14px">Na sala</strong>
<div style="display:flex;align-items:center;gap:10px;font-size:14px">${selo(1, 28)}<span style="flex:1">Você (abriu a sala)</span><span style="color:#157a45;font-weight:800">Pronto</span></div>
<div style="display:flex;align-items:center;gap:10px;font-size:14px">${selo(2, 28)}<span style="flex:1">Pedro A.</span><span style="color:#46536e">Ainda não está pronto</span><button type="button" class="sb" style="color:#b42f27">Tirar da sala</button></div>
</div>
<p role="status" style="margin:0;font-weight:800;font-size:14px">Na sala: 2 de 4. Prontos: 1. Você começa a partida quando quiser.</p>
<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="sb">Estou pronto</button><button type="button" class="sb cta">Começar a partida</button><button type="button" class="sb">Encerrar a sala</button></div>
</section>
</div>`,
)

// ==================== Aluno: colega da turma ====================
const salaDaTurma = (_n, quem, jogo, lugares, cheia) =>
  `<div class="card" style="padding:20px;display:flex;align-items:center;gap:16px;border-width:2px"><span style="flex:none;width:52px;height:52px;border-radius:16px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle, 28)}</span><div style="flex:1;display:flex;flex-direction:column;gap:4px"><strong style="font-size:19px">Sala de ${quem}</strong><span class="muted" style="font-size:15px">${jogo}</span><span style="font-weight:800;font-size:15px;color:${cheia ? '#46536e' : '#157a45'}">${lugares}</span></div>${cheia ? '<button type="button" class="kb" disabled style="opacity:.55">Sala cheia</button>' : '<button type="button" class="kb cta">Pedir para entrar</button>'}</div>`
prancha(
  'Aluno-SalasDaTurma.dc.html',
  'Aluno: salas da turma',
  1024,
  `<div style="width:1024px;box-sizing:border-box;background:#e9eef6;display:flex;flex-direction:column">
${topoEstudio('Salas da turma')}
<main style="padding:40px 56px 48px;display:flex;flex-direction:column;gap:22px">
<div style="display:flex;flex-direction:column;gap:6px"><h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:-.015em">Salas da turma 5º A</h1><p style="margin:0;font-size:18px;color:#46536e">Os colegas que abriram uma sala agora. Peça para entrar, e quem abriu a sala aprova.</p></div>
${salaDaTurma(1, 'Bruno T.', 'Corrida no espaço', 'Na sala: 2 de 4', false)}
${salaDaTurma(3, 'Lia S.', 'Coleta na floresta', 'Na sala: 4 de 4', true)}
</main>
</div>`,
)

const veu = (conteudo) =>
  `<div style="position:absolute;inset:64px 0 0;background:rgba(15,26,51,.55);display:grid;place-items:center">${conteudo}</div>`
prancha(
  'Aluno-Tirado.dc.html',
  'Aluno: a escola tirou da sala',
  1024,
  `<div style="position:relative;width:1024px;height:640px;box-sizing:border-box;background:#e9eef6;display:flex;flex-direction:column">
${topoSala('Corrida no espaço')}
<div style="flex:1;display:flex;padding:20px">${cena()}</div>
${veu(
  janela(
    't',
    '#46536e',
    I.porta,
    'Você não está mais nesta sala',
    `${p1('A escola tirou você desta sala.')}
${p2('Se tiver dúvida, fale com quem cuida da sua turma.')}
<button type="button" class="kb cta" style="margin-top:6px">Voltar para o Estúdio</button>`,
  ),
)}
</div>`,
)

// ==================== Escola ====================
const itensProfessor = [['Turmas', true], ['Atividades'], ['Oficinas'], ['Trilhas'], ['Formação']]
const itensCoordenacao = [
  ['Visão da unidade', true],
  ['Turmas'],
  ['Alunos e famílias'],
  ['Atividades'],
  ['Oficinas'],
  ['Trilhas'],
  ['Formação'],
]
const itemMenu = ([t, ativo]) =>
  `<a href="#"${ativo ? ' aria-current="page"' : ''} style="display:flex;align-items:center;min-height:42px;padding:0 12px;border-radius:12px;color:${ativo ? '#fff' : '#dce6fa'};background:${ativo ? '#1b5cf3' : 'transparent'};font-weight:800;font-size:15px;text-decoration:none">${t}</a>`
const menuEscola = (
  itens,
  unidade,
  pessoa,
  papel,
) => `<aside style="width:248px;flex:none;box-sizing:border-box;background:#012c73;color:#dce6fa;padding:22px 14px;display:flex;flex-direction:column;gap:6px">
<div style="margin:4px 10px 14px;font-weight:900;font-size:19px;color:#fff;letter-spacing:-.01em">Sistema Zero <span style="font-weight:700;color:#9fb4de">Escola</span></div>
<div style="margin:0 2px 10px;border-radius:14px;background:#0a3a8c;padding:12px 14px;color:#fff;font-weight:800;font-size:14px;line-height:1.35">Escola Horizonte<span style="display:block;color:#9fb4de;font-weight:700">Unidade Centro</span></div>
<nav aria-label="Menu do Escola" style="display:flex;flex-direction:column;gap:4px">${itens.map(itemMenu).join('')}</nav>
${unidade ? `<p class="kicker" style="color:#9fb4de;margin:14px 12px 4px">Unidade</p><nav aria-label="Unidade" style="display:flex;flex-direction:column;gap:4px">${unidade.map((t) => itemMenu([t])).join('')}</nav>` : ''}
<div style="flex:1"></div>
<div style="margin-top:18px;border-radius:14px;background:#0a3a8c;padding:10px 12px;display:flex;align-items:center;gap:10px"><span style="width:32px;height:32px;border-radius:50%;background:#1b5cf3;color:#fff;display:grid;place-items:center;font-weight:900">${pessoa[0]}</span><span style="color:#fff;font-weight:800;font-size:14px;line-height:1.3">${pessoa}<span style="display:block;color:#9fb4de;font-weight:700">${papel}</span></span></div>
</aside>`
const abasTurma = (ativa) =>
  `<nav aria-label="Partes da turma" style="display:flex;gap:4px;border-bottom:1px solid #d6deea;flex-wrap:wrap">${['Atividades', 'Alunos', 'Mural da turma · 3', 'Acompanhamento pedagógico', 'Combinados', 'Salas de jogo · 2'].map((t) => `<a href="#"${t === ativa ? ' aria-current="page"' : ''} style="display:inline-flex;align-items:center;min-height:44px;margin-bottom:-1px;padding:0 13px;border-bottom:3px solid ${t === ativa ? '#0f1a33' : 'transparent'};color:${t === ativa ? '#0f1a33' : '#46536e'};font-size:15px;font-weight:800;text-decoration:none">${t}</a>`).join('')}</nav>`
const cabecaTurma = `<div style="display:flex;align-items:flex-end;gap:16px"><div style="flex:1;display:flex;flex-direction:column;gap:4px"><a href="#" style="font-size:14px;font-weight:800;text-decoration:none">Turmas</a><h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:-.015em">5º A · 24 alunos</h1><span class="muted" style="font-size:15px">Escola Horizonte · 5º ano · Explorador</span></div><button type="button" class="btn cta">Começar a aula</button></div>`
const jogador = (n, nome, extra, acao) =>
  `<li style="display:flex;align-items:center;gap:12px;padding:8px 0">${selo(n, 30)}<span style="flex:1;font-size:15px"><strong>${nome}</strong>${extra ? ` <span class="muted">${extra}</span>` : ''}</span>${acao ? '<button type="button" class="btn perigo" style="min-height:38px">Tirar da sala</button>' : ''}</li>`
const salaEscola = (titulo, detalhe, jogadores) =>
  `<li class="flat" style="padding:14px 16px;display:flex;flex-direction:column;gap:6px"><div style="display:flex;align-items:center;gap:14px"><span style="width:40px;height:40px;border-radius:12px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle)}</span><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:16px">${titulo}</strong><span class="muted" style="font-size:13px">${detalhe}</span></div><button type="button" class="btn perigo" style="min-height:40px">Encerrar a sala</button></div><ul style="list-style:none;margin:0 0 0 54px;padding:0;display:flex;flex-direction:column">${jogadores}</ul></li>`
const registro = (t, d) =>
  `<li style="display:flex;flex-direction:column;gap:2px;padding:10px 0;border-top:1px solid #e3eaf4"><strong style="font-size:15px">${t}</strong><span class="muted" style="font-size:13px">${d}</span></li>`
const salasDaTurma = `<div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start">
<div style="display:flex;flex-direction:column;gap:20px">
<section aria-labelledby="abertas" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:12px">
<h2 id="abertas" style="margin:0;font-size:19px;font-weight:800">Salas abertas agora (2)</h2>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">
${salaEscola('Sala de Bruno T. · Corrida no espaço', 'Aberta às 10h12 · partida em andamento', `${jogador(1, 'Bruno T.', 'abriu a sala', false)}${jogador(2, 'Júlia M.', '', true)}${jogador(3, 'Pedro A.', '', true)}`)}
${salaEscola('Sala de Lia S. · Coleta na floresta', 'Aberta às 10h20 · esperando colegas', jogador(1, 'Lia S.', 'abriu a sala', false))}
</ul>
</section>
<section aria-labelledby="hoje" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:4px">
<h2 id="hoje" style="margin:0 0 6px;font-size:19px;font-weight:800">Hoje</h2>
<ul style="list-style:none;margin:0;padding:0">
${registro('Sala de Davi R. encerrada às 9h40', 'Por Carla, Professor · Hora de outra atividade')}
${registro('Caio L. tirado da sala de Bruno T. às 10h31', 'Por Marina, Coordenação · Comportamento na sala')}
</ul>
</section>
</div>
<section aria-labelledby="como" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:10px">
<h2 id="como" style="margin:0;font-size:19px;font-weight:800">Como funciona</h2>
<p style="margin:0;font-size:15px;line-height:1.55">Os alunos jogam só com colegas desta turma, cada um no próprio tablet. Cada aluno abre até 3 salas, e cada sala tem até 4 pessoas.</p>
<p style="margin:0;font-size:15px;line-height:1.55">A conversa é só com as reações prontas. Quando um aluno denuncia, a equipe do Sistema Zero analisa.</p>
<p style="margin:0;font-size:15px;line-height:1.55">A sala fecha sozinha 2 minutos depois que todo mundo sai, e quando acaba o tempo do tablet.</p>
<p class="muted" style="margin:0;font-size:14px;line-height:1.5">Para desligar as salas desta turma, use Combinados.</p>
</section>
</div>`
const paginaEscola = (arquivo, titulo, menu, conteudo, sobre = '') =>
  prancha(
    arquivo,
    titulo,
    1440,
    `<div style="position:relative;width:1440px;display:flex;align-items:stretch;background:#eef3fa">
${menu}
<main style="flex:1;min-width:0;box-sizing:border-box;padding:40px 48px 56px;display:flex;flex-direction:column;gap:22px">
${conteudo}
</main>
${sobre}
</div>`,
  )
const menuProfessor = menuEscola(itensProfessor, null, 'Carla', 'Professor')
const menuCoordenacao = menuEscola(
  itensCoordenacao,
  ['Tablets e crachás', 'Relatórios'],
  'Marina',
  'Coordenação',
)
paginaEscola(
  'Escola-Turma-Salas.dc.html',
  'Escola: turma, aba Salas de jogo',
  menuProfessor,
  `${cabecaTurma}${abasTurma('Salas de jogo · 2')}${salasDaTurma}`,
)

const motivo = (marcado) =>
  `<fieldset style="margin:0;padding:0;border:0;display:flex;flex-direction:column;gap:8px"><legend style="font-weight:800;font-size:15px;margin-bottom:8px">Motivo</legend>${['Hora de outra atividade', 'Comportamento na sala', 'Outro motivo'].map((t) => `<label style="display:flex;align-items:center;gap:10px;font-size:15px"><span style="width:20px;height:20px;border-radius:50%;border:2px solid ${t === marcado ? '#1b5cf3' : '#c3cedf'};display:grid;place-items:center">${t === marcado ? '<i style="width:10px;height:10px;border-radius:50%;background:#1b5cf3"></i>' : ''}</span>${t}</label>`).join('')}</fieldset>`
const dialogo = (id, titulo, texto, marcado, botao) =>
  `<div style="position:absolute;inset:0;background:rgba(15,26,51,.5);display:grid;place-items:center"><div role="dialog" aria-modal="true" aria-labelledby="${id}" class="card" style="width:540px;box-sizing:border-box;padding:28px;display:flex;flex-direction:column;gap:16px">
<h2 id="${id}" style="margin:0;font-size:24px;font-weight:900">${titulo}</h2>
<p style="margin:0;font-size:16px;line-height:1.5">${texto}</p>
${motivo(marcado)}
<p class="muted" style="margin:0;font-size:14px;line-height:1.5">O motivo fica no registro da turma, com o seu nome e a hora.</p>
<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn out">Voltar</button><button type="button" class="btn perigo">${botao}</button></div>
</div></div>`
paginaEscola(
  'Escola-Encerrar.dc.html',
  'Escola: encerrar a sala',
  menuProfessor,
  `${cabecaTurma}${abasTurma('Salas de jogo · 2')}${salasDaTurma}`,
  dialogo(
    'enc',
    'Encerrar a sala de Bruno T.?',
    'As 3 pessoas saem da partida agora. O jogo de Bruno T. continua guardado.',
    'Hora de outra atividade',
    'Encerrar a sala',
  ),
)
paginaEscola(
  'Escola-Tirar.dc.html',
  'Escola: tirar da sala',
  menuProfessor,
  `${cabecaTurma}${abasTurma('Salas de jogo · 2')}${salasDaTurma}`,
  dialogo(
    'tir',
    'Tirar Júlia M. da sala?',
    'Júlia M. sai da partida agora e não volta para esta sala. Outras salas da turma continuam abertas para Júlia M.',
    'Comportamento na sala',
    'Tirar da sala',
  ),
)

const combinado = `<section aria-labelledby="jogo" class="card" style="padding:20px 22px 6px;display:flex;flex-direction:column;max-width:860px">
<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><span style="width:36px;height:36px;border-radius:12px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle)}</span><h2 id="jogo" style="margin:0;font-size:19px;font-weight:800">Salas de jogo da turma</h2></div>
<div style="display:flex;align-items:center;gap:16px;padding:14px 0"><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:16px">Os alunos jogam juntos online</strong><span class="muted" style="font-size:14px;line-height:1.45">Desligado: os alunos desta turma não abrem nem entram em salas de jogo. Ligado: eles abrem salas com os próprios jogos e jogam só com colegas da turma, cada um no próprio tablet.</span></div><span role="switch" aria-checked="false" class="sw"><i></i></span></div>
</section>`
paginaEscola(
  'Escola-Combinados.dc.html',
  'Escola: combinado das salas de jogo',
  menuProfessor,
  `${cabecaTurma}${abasTurma('Combinados')}${combinado}`,
)

const linhaTurma = (turma, detalhe) =>
  `<li class="flat" style="display:flex;align-items:center;gap:14px;padding:12px 14px"><span style="width:40px;height:40px;border-radius:12px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle)}</span><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:15px">${turma}</strong><span class="muted" style="font-size:13px">${detalhe}</span></div><a href="#" class="btn out" style="min-height:40px;text-decoration:none">Ver na turma</a></li>`
paginaEscola(
  'Escola-Unidade.dc.html',
  'Escola: visão da unidade (coordenação)',
  menuCoordenacao,
  `<div style="display:flex;flex-direction:column;gap:4px"><h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:-.015em">Visão da unidade</h1><span class="muted" style="font-size:15px">Escola Horizonte · Unidade Centro</span></div>
<section aria-labelledby="agora" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-width:860px">
<h2 id="agora" style="margin:0;font-size:19px;font-weight:800">Salas de jogo agora</h2>
<p class="muted" style="margin:0;font-size:14px">3 salas em 2 turmas · 8 alunos jogando</p>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
${linhaTurma('5º A', '2 salas · 4 alunos jogando · Professor: Carla')}
${linhaTurma('4º B', '1 sala · 4 alunos jogando · Professor: Rafael')}
</ul>
<p class="muted" style="margin:0;font-size:14px;line-height:1.5">Hoje: 5 salas encerradas pela escola e 1 aluno tirado de uma sala. O registro de cada turma mostra quem fez e o motivo.</p>
</section>`,
)

// ==================== canvas.json ====================
const grupos = [
  ['tMapa', 'Mapa', ['Main.dc.html']],
  ['tAbre', 'Aluno: quem abre a sala', ['Aluno-JogarComATurma.dc.html']],
  ['tColega', 'Aluno: colega da turma', ['Aluno-SalasDaTurma.dc.html', 'Aluno-Tirado.dc.html']],
  [
    'tProfessor',
    'Escola: professor da turma',
    [
      'Escola-Turma-Salas.dc.html',
      'Escola-Encerrar.dc.html',
      'Escola-Tirar.dc.html',
      'Escola-Combinados.dc.html',
    ],
  ],
  ['tCoordenacao', 'Escola: coordenação', ['Escola-Unidade.dc.html']],
]
const notasPorPrancha = JSON.parse(readFileSync(join(aqui, 'notas.json'), 'utf8'))
const boards = {}
const notes = {}
const order = []
let y = 0
const GAP = 80
for (const [id, titulo, arquivos] of grupos) {
  const largura = arquivos.reduce(
    (s, a) => s + pranchas.find((p) => p.arquivo === a).largura + GAP,
    -GAP,
  )
  notes[id] = { x: 0, y, text: titulo, kind: 'title1', maxW: Math.max(largura, 1440) }
  y += 220
  let x = 0
  let alturaMax = 0
  for (const a of arquivos) {
    const p = pranchas.find((q) => q.arquivo === a)
    boards[a] = { x, y, w: p.largura, h: p.altura, title: p.titulo }
    order.push(a)
    const nota = notasPorPrancha[a]
    if (nota)
      notes[`n-${a}`] = {
        x,
        y: y + p.altura + 40,
        w: Math.min(640, p.largura),
        text: nota,
        fill: 'orange',
        size: 'm',
      }
    x += p.largura + GAP
    alturaMax = Math.max(alturaMax, p.altura)
  }
  y += alturaMax + (arquivos.some((a) => notasPorPrancha[a]) ? 420 : 160)
}
writeFileSync(
  join(saida, 'canvas.json'),
  `${JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: '2026-12-23T18:00:00Z' }, title: 'Multiplayer na escola: a sala da turma', launch: { view: 'canvas' }, pages: [], boards, order, notes, designSystems: [] }, null, 1)}\n`,
)
console.log(`${pranchas.length} pranchas em ${saida}`)
