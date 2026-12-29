// Gera as pranchas da proposta "Multiplayer: a sala da criança, o convidado, o responsável e o Admin"
// (MP-45 a MP-48). Saída em ./project (uma .dc.html por prancha + canvas.json).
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
prancha(
  'Main.dc.html',
  'Mapa',
  1440,
  `<div style="width:1440px;box-sizing:border-box;background:#eef3fa;padding:56px 64px;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;flex-direction:column;gap:8px"><span class="kicker">Multiplayer · MP-45 a MP-48</span><h1 style="margin:0;font-size:40px;font-weight:900;letter-spacing:-.02em">A sala de jogo da criança, o convidado, o responsável e o Admin</h1><p class="muted" style="margin:0;font-size:18px;line-height:1.5;max-width:980px">Como uma criança chama amigos para o jogo que criou, como quem é chamado entra e joga, como o convidado sem conta entra pelo link do responsável, o que o responsável acompanha no Família e o que a equipe vê no Admin. As janelas de espera e de recusa da criança, as telas do Família de convidados e pedidos e a sala da equipe já foram aprovadas na proposta anterior e aparecem aqui só no caminho.</p></div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px">
<section class="card" style="padding:24px 26px;display:flex;flex-direction:column;gap:16px"><h2 style="margin:0;font-size:22px;font-weight:900">Quem abre a sala</h2><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
${etapa(1, 'Estúdio, aba "Jogar junto"', 'A criança abre a sala do próprio jogo, copia o link do convite e manda para quem quiser chamar.')}
${etapa(2, 'Aprova os pedidos', 'Quem é da família aparece pelo nome. Criança de outra família só aparece depois que o responsável dela deixar.')}
${etapa(3, 'Começa a partida', 'Quando todo mundo está pronto, quem abriu a sala começa. Ela também pode tirar alguém da sala ou encerrar.')}
</ol></section>
<section class="card" style="padding:24px 26px;display:flex;flex-direction:column;gap:16px"><h2 style="margin:0;font-size:22px;font-weight:900">Quem é chamado</h2><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
${etapa(1, 'Abre o link do convite', 'Com a conta da criança: "Você recebeu um convite para jogar" e "Pedir para entrar". Convidado sem conta: cola antes o código de entrada.')}
${etapa(2, 'Espera a resposta', 'As janelas já aprovadas: "Pedido enviado", "Seu responsável deixou" ou "Desta vez não deu".')}
${etapa(3, 'Sala e partida', 'Quatro lugares com número, forma e cor. Na partida, reações prontas, denunciar, ajuda e sair ficam fora do jogo.')}
</ol></section>
<section class="card" style="padding:24px 26px;display:flex;flex-direction:column;gap:16px"><h2 style="margin:0;font-size:22px;font-weight:900">Responsável, no Família</h2><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
${etapa(1, 'Limites e aparelhos', 'As duas chaves e os amigos de jogo (já aprovados) ganham "Salas de jogo de Ana": as salas que ela abriu e as salas em que está jogando.')}
${etapa(2, 'Encerrar ou tirar', 'O responsável encerra uma sala aberta pela criança ou tira a criança de uma sala, com confirmação.')}
</ol></section>
<section class="card" style="padding:24px 26px;display:flex;flex-direction:column;gap:16px"><h2 style="margin:0;font-size:22px;font-weight:900">Equipe, no Admin</h2><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
${etapa(1, 'Conteúdo › Multiplayer', 'Três abas: Salas, Denúncias e Uso. Encerrar e resolver pedem motivo e vão para a Auditoria.')}
${etapa(2, 'Denúncias', 'Cada denúncia mostra o motivo escolhido pela criança, a sala e quem estava nela, com as ações ao lado.')}
</ol></section>
</div>
</div>`,
)

// ==================== Criança: quem abre a sala ====================
prancha(
  'Kids-JogarJunto.dc.html',
  'Estúdio: aba Jogar junto',
  1200,
  `<div style="width:1200px;box-sizing:border-box;background:#e9eef6;padding:24px;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;gap:4px;border-bottom:1px solid #d6deea"><span style="padding:10px 14px;font-weight:800;font-size:14px;color:#46536e">Problemas</span><span style="padding:10px 14px;font-weight:800;font-size:14px;color:#0f1a33;border-bottom:3px solid #0f1a33;margin-bottom:-1px">Jogar junto</span></div>
<section aria-label="Jogar junto" style="border:2px solid #d6deea;border-radius:16px;background:#fff;padding:16px;display:flex;flex-direction:column;gap:12px">
<h3 style="margin:0;font-size:15px;font-weight:800">Jogar com amigos</h3>
<p style="margin:0;font-size:13px;line-height:1.45;color:#46536e">Abra uma sala com este jogo e chame até 3 pessoas. Cada uma joga no próprio aparelho. A sala usa a última versão salva do seu projeto.</p>
<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px">
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px">
<strong style="font-size:14px">Convite</strong>
<p style="margin:0;font-size:13px;line-height:1.45;color:#46536e">Mande este link para quem você quer chamar. Quem abrir o link pede para entrar, e você aprova. Criança de outra família só aparece aqui depois que o responsável dela deixar.</p>
<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><output class="mono" style="font-size:13px;background:#e3eaf4;border-radius:8px;padding:6px 8px">kids.sistemazero.com.br/sala#kq3V9xT0…</output><button type="button" class="sb">Copiar o link</button><button type="button" class="sb">Gerar outro</button></div>
<span style="font-size:12px;color:#46536e">Vale até amanhã às 14h10. Gerar outro cancela este.</span>
</div>
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px">
<strong style="font-size:14px">Pedidos para entrar (2)</strong>
<div style="display:flex;align-items:center;gap:8px"><span style="flex:1;font-size:14px"><strong>Leo</strong> <span style="color:#46536e">da sua família, pediu agora</span></span><button type="button" class="sb cta">Aprovar</button><button type="button" class="sb">Recusar</button></div>
<div style="display:flex;align-items:center;gap:8px"><span style="flex:1;font-size:14px"><strong>Coruja Verde 7</strong> <span style="color:#46536e">pediu há 1 min</span></span><button type="button" class="sb cta">Aprovar</button><button type="button" class="sb">Recusar</button></div>
</div>
</div>
<div style="border:2px solid #d6deea;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px">
<strong style="font-size:14px">Na sala</strong>
<div style="display:flex;align-items:center;gap:10px;font-size:14px">${selo(1, 28)}<span style="flex:1">Você (abriu a sala)</span><span style="color:#157a45;font-weight:800">Pronto</span></div>
<div style="display:flex;align-items:center;gap:10px;font-size:14px">${selo(2, 28)}<span style="flex:1">Tigre Azul 12</span><span style="color:#46536e">Ainda não está pronto</span><button type="button" class="sb" style="color:#b42f27">Tirar da sala</button></div>
</div>
<p role="status" style="margin:0;font-weight:800;font-size:14px">Na sala: 2 de 4. Prontos: 1. Você começa a partida quando quiser.</p>
<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="sb">Estou pronto</button><button type="button" class="sb cta">Começar a partida</button><button type="button" class="sb">Encerrar a sala</button></div>
</section>
</div>`,
)

// ==================== Criança: quem é chamado ====================
const telaKids = (arquivo, titulo, topo, miolo, fundo = '#e9eef6') =>
  prancha(
    arquivo,
    titulo,
    1024,
    `<div style="width:1024px;min-height:640px;box-sizing:border-box;background:${fundo};display:flex;flex-direction:column">
${topo}
<div style="flex:1;display:grid;place-items:center;padding:40px">
${miolo}
</div>
</div>`,
  )

telaKids(
  'Kids-Convite.dc.html',
  'Criança: abriu o link do convite',
  topoEstudio('Convite'),
  janela(
    'k',
    '#1b5cf3',
    I.controle,
    'Você recebeu um convite para jogar',
    `${p1('Alguém chamou você para uma sala de jogo do Sistema Zero. Cada pessoa joga no próprio aparelho, e a conversa é só com reações prontas.')}
${p2('O convite vale até amanhã às 14h10.')}
<div style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" class="kb cta">Pedir para entrar</button><button type="button" class="kb">Agora não</button></div>`,
  ),
)

telaKids(
  'Kids-Convite-recusado.dc.html',
  'Criança: o convite não vale mais',
  topoEstudio('Convite'),
  janela(
    'k',
    '#46536e',
    I.link,
    'Este convite não vale mais',
    `${p1('Ele passou do prazo ou foi trocado por um novo.')}
${p2('Peça um convite novo para quem chamou você.')}
<button type="button" class="kb" style="margin-top:6px">Voltar para o Estúdio</button>`,
  ),
)

const lugar = (n, nome, detalhe, estado, pronto) =>
  `<div class="card" style="padding:18px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;border-width:2px">${selo(n, 64)}<strong style="font-size:18px">${nome}</strong><span class="muted" style="font-size:14px;min-height:20px">${detalhe}</span><span style="font-weight:900;font-size:15px;color:${pronto ? '#157a45' : '#46536e'}">${estado}</span></div>`
const lugarLivre = (n) =>
  `<div style="border:2px dashed #c3cedf;border-radius:20px;padding:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;color:#46536e"><span style="width:64px;height:64px;border-radius:12px;border:2px dashed #c3cedf;display:grid;place-items:center;font-weight:900;font-size:22px">${n}</span><strong style="font-size:16px">Lugar livre</strong></div>`

prancha(
  'Kids-Sala.dc.html',
  'Criança: na sala, esperando começar',
  1024,
  `<div style="width:1024px;box-sizing:border-box;background:#e9eef6;display:flex;flex-direction:column">
${topoSala('Coleta na floresta')}
<main style="padding:40px 48px 48px;display:flex;flex-direction:column;gap:24px;align-items:center">
<div style="text-align:center;display:flex;flex-direction:column;gap:6px"><h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:-.015em">Você está na sala</h1><p style="margin:0;font-size:18px;color:#46536e">Quem abriu a sala começa a partida quando todo mundo estiver pronto.</p></div>
<div style="width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">
${lugar(1, 'Tigre Azul 12', 'abriu a sala', 'Pronto', true)}
${lugar(2, 'Você', '', 'Ainda não está pronto', false)}
${lugarLivre(3)}
${lugarLivre(4)}
</div>
<p role="status" style="margin:0;font-weight:800;font-size:17px">Na sala: 2 de 4. Prontos: 1.</p>
<button type="button" class="kb cta" style="min-width:260px">Estou pronto</button>
</main>
</div>`,
)

const reacoes = ['Boa!', 'Haha!', 'Uau!', 'Valeu!', 'De novo?', 'Espera!']
const barraLateral = `<aside style="width:280px;flex:none;display:flex;flex-direction:column;gap:14px">
<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="kicker">Você</span><div style="display:flex;align-items:center;gap:12px">${selo(2, 44)}<strong style="font-size:17px;line-height:1.3">Jogador 2</strong></div></section>
<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="kicker">Na partida</span>
<div style="display:flex;align-items:center;gap:10px;font-size:15px">${selo(1, 28)}<span>Tigre Azul 12</span></div>
<div style="display:flex;align-items:center;gap:10px;font-size:15px">${selo(2, 28)}<span>Você</span></div>
<div style="display:flex;align-items:center;gap:10px;font-size:15px">${selo(3, 28)}<span>Coruja Verde 7</span></div></section>
<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><span class="kicker">Reações</span>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${reacoes.map((r) => `<button type="button" style="min-height:44px;border-radius:12px;border:2px solid #d6deea;background:#fff;font:inherit;font-size:15px;font-weight:800;color:#0f1a33">${r}</button>`).join('')}</div>
<div style="display:flex;align-items:center;gap:12px;padding-top:4px"><span style="flex:1;font-size:14px;font-weight:700">Mostrar as reações dos outros</span><span role="switch" aria-checked="true" aria-label="Mostrar as reações dos outros" class="sw on"><i></i></span></div></section>
<button type="button" style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 6px;border:0;background:transparent;color:#b42f27;font:inherit;font-size:15px;font-weight:800">${ic(I.bandeira)}Denunciar</button>
</aside>`

const telaPartida = (arquivo, titulo, sobre = '') =>
  prancha(
    arquivo,
    titulo,
    1280,
    `<div style="width:1280px;box-sizing:border-box;background:#e9eef6;display:flex;flex-direction:column">
${topoSala('Coleta na floresta')}
<main style="position:relative;padding:20px 24px 24px;display:flex;gap:20px;height:676px;box-sizing:border-box">
${cena('<div style="position:absolute;left:21%;top:58%;border-radius:14px;background:#fff;border:2px solid #0f1a33;padding:6px 12px;font-weight:900;font-size:16px">Boa!</div>')}
${barraLateral}
${sobre}
</main>
</div>`,
  )

telaPartida('Kids-Partida.dc.html', 'Criança: a partida')

const veu = (conteudo) =>
  `<div style="position:absolute;inset:0;background:rgba(15,26,51,.55);display:grid;place-items:center">${conteudo}</div>`
telaPartida(
  'Kids-Partida-conexao.dc.html',
  'Criança: a conexão caiu',
  veu(
    janela(
      'k',
      '#a64b00',
      I.wifi,
      'Voltando para a partida…',
      `${p1('A conexão caiu. Estamos tentando de novo sozinhos.')}
${p2('Seu lugar fica guardado por 1 minuto. Não feche esta página.')}`,
    ),
  ),
)
telaPartida(
  'Kids-Partida-tempo.dc.html',
  'Criança: o tempo de hoje está acabando',
  veu(
    janela(
      'k',
      '#1b5cf3',
      I.relogio,
      'Seu tempo de hoje está acabando',
      `${p1('Em 2 minutos você sai da sala. Os outros continuam jogando.')}
${p2('O tempo de cada dia é combinado com quem cuida de você.')}
<button type="button" class="kb cta" style="margin-top:6px">Entendi</button>`,
    ),
  ),
)
const opcao = (t, marcada) =>
  `<label style="display:flex;align-items:center;gap:14px;min-height:56px;padding:0 16px;border-radius:14px;border:2px solid ${marcada ? '#1b5cf3' : '#d6deea'};background:${marcada ? '#eef3ff' : '#fff'};font-size:17px;font-weight:700;text-align:left"><span style="flex:none;width:22px;height:22px;border-radius:50%;border:2px solid ${marcada ? '#1b5cf3' : '#8a97b0'};display:grid;place-items:center">${marcada ? '<span style="width:12px;height:12px;border-radius:50%;background:#1b5cf3"></span>' : ''}</span>${t}</label>`
telaPartida(
  'Kids-Denunciar.dc.html',
  'Criança: denunciar',
  veu(
    janela(
      'k',
      '#b42f27',
      I.bandeira,
      'Contar o que aconteceu',
      `${p2('A equipe do Sistema Zero vai olhar. Ninguém da sala fica sabendo que foi você.')}
<div style="width:100%;display:flex;flex-direction:column;gap:10px">${opcao('Apareceu algo que me deixou desconfortável', false)}${opcao('Tem alguém aqui que eu não conheço', true)}${opcao('Outra coisa', false)}</div>
<div style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" class="kb cta">Enviar</button><button type="button" class="kb">Voltar ao jogo</button></div>`,
    ),
  ),
)
telaPartida(
  'Kids-Sair.dc.html',
  'Criança: sair da sala',
  veu(
    janela(
      'k',
      '#46536e',
      I.sair,
      'Sair da sala?',
      `${p1('Você para de jogar agora. Para voltar, abra o convite de novo e peça para entrar.')}
<div style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button type="button" class="kb perigo">Sair da sala</button><button type="button" class="kb">Continuar jogando</button></div>`,
    ),
  ),
)
telaKids(
  'Kids-Sala-fechou.dc.html',
  'Criança: a sala fechou',
  topoEstudio('Sala de jogo · Coleta na floresta'),
  janela(
    'k',
    '#00727a',
    I.porta,
    'A sala fechou',
    `${p1('Quem abriu a sala encerrou a partida. Foi divertido jogar junto!')}
${p2('Que tal criar o seu próximo jogo e chamar a turma?')}
<button type="button" class="kb cta" style="margin-top:6px">Voltar para o Estúdio</button>`,
  ),
)

// ==================== Convidado ====================
const topoConvidado = (direita = '') =>
  `<header style="height:64px;flex:none;background:#012c73;color:#fff;display:flex;align-items:center;gap:10px;padding:0 24px"><strong style="font-size:19px;font-weight:900">Sistema Zero</strong><span style="color:#9fb4de;font-weight:700">Convidado</span><span style="flex:1"></span>${direita}</header>`
telaKids(
  'Convidado-Entrar.dc.html',
  'Convidado: entrar com o código',
  topoConvidado(),
  `<div class="card" style="width:560px;box-sizing:border-box;border-width:2px;border-radius:24px;padding:32px;display:flex;flex-direction:column;gap:16px">
<span style="width:64px;height:64px;border-radius:50%;background:#1b5cf3;color:#fff;display:grid;place-items:center">${ic(I.chave, 32)}</span>
<h1 style="margin:0;font-size:30px;font-weight:900;letter-spacing:-.015em">Entrar como convidado</h1>
${p1('Cole aqui o código de entrada que o responsável criou para você no app Família.')}
<label style="display:flex;flex-direction:column;gap:8px;font-weight:800;font-size:15px">Código de entrada<input class="campo mono" value="Fq8kZ2mN0b…" aria-label="Código de entrada"></label>
<button type="button" class="kb cta">Entrar</button>
${p2('O código vale uma vez só, por 24 horas. Se o responsável mandou um link, é só abrir o link neste aparelho.')}
</div>`,
)
telaKids(
  'Convidado-Convite.dc.html',
  'Convidado: pedir para entrar na sala',
  topoConvidado(
    '<span style="display:flex;align-items:center;gap:10px;font-weight:800"><span style="width:32px;height:32px;border-radius:50%;background:#e6f0ff;color:#0062d6;display:grid;place-items:center;font-weight:900">T</span>Tigre Azul 12</span><button type="button" style="margin-left:12px;min-height:40px;padding:0 14px;border-radius:12px;border:2px solid #4d6aa6;background:transparent;color:#fff;font:inherit;font-weight:800">Sair</button>',
  ),
  `<div class="card" style="width:560px;box-sizing:border-box;border-width:2px;border-radius:24px;padding:32px;display:flex;flex-direction:column;gap:16px">
<h1 style="margin:0;font-size:30px;font-weight:900;letter-spacing:-.015em">Oi, Tigre Azul 12!</h1>
${p1('Cole aqui o link do convite da sala para pedir para entrar.')}
<label style="display:flex;flex-direction:column;gap:8px;font-weight:800;font-size:15px">Convite<input class="campo mono" value="kids.sistemazero.com.br/sala#kq3V9xT0…" aria-label="Convite"></label>
<button type="button" class="kb cta">Pedir para entrar</button>
${p2('Como convidado, você só joga nas salas para onde for chamado. Cursos, Estúdio e criações não aparecem aqui.')}
</div>`,
)

// ==================== Família ====================
const menuFamilia = `<aside style="width:248px;flex:none;box-sizing:border-box;background:#012c73;color:#dce6fa;padding:22px 14px;display:flex;flex-direction:column;gap:4px">
<div style="margin:4px 10px 22px;font-weight:900;font-size:19px;color:#fff;letter-spacing:-.01em">Sistema Zero <span style="font-weight:700;color:#9fb4de">Família</span></div>
<nav aria-label="Principal" style="display:flex;flex-direction:column;gap:4px">${['Início', 'Minha família', 'Aprender', 'Criar', 'Comunidade'].map((t) => `<a href="#" style="display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:12px;color:#dce6fa;font-weight:800;font-size:15px;text-decoration:none">${t}</a>`).join('')}</nav>
<div style="margin:10px 4px 0;border-radius:14px;background:#0a3a8c;padding:12px;display:flex;flex-direction:column;gap:4px">
<span class="kicker" style="color:#9fb4de;padding:0 8px 4px">Crianças</span>
<a href="#" style="display:flex;align-items:center;gap:10px;min-height:40px;padding:0 8px;border-radius:10px;color:#fff;background:#1d4a99;font-weight:800;text-decoration:none"><span style="width:26px;height:26px;border-radius:50%;background:#b4235f;color:#fff;display:grid;place-items:center;font-size:13px">A</span>Ana</a>
<a href="#" style="display:flex;align-items:center;gap:10px;min-height:40px;padding:0 8px;border-radius:10px;color:#dce6fa;font-weight:800;text-decoration:none"><span style="width:26px;height:26px;border-radius:50%;background:#00727a;color:#fff;display:grid;place-items:center;font-size:13px">L</span>Leo</a>
</div>
<div style="flex:1"></div>
</aside>`
const cabecaAna = `<div style="display:flex;align-items:center;gap:16px">
<span style="width:60px;height:60px;border-radius:50%;background:#b4235f;color:#fff;display:grid;place-items:center;font-weight:900;font-size:26px">A</span>
<div style="display:flex;flex-direction:column;gap:2px"><h1 style="margin:0;font-size:32px;font-weight:900;letter-spacing:-.015em">Ana</h1><span style="font-size:15px;color:#46536e">Explorador · 9 anos</span></div>
</div>
<nav aria-label="Partes da página de Ana" style="display:flex;gap:4px;border-bottom:1px solid #d6deea">${['Semana', 'Criações', 'Limites e aparelhos', 'Autorizações', 'Perfil'].map((t) => `<a href="#"${t === 'Limites e aparelhos' ? ' aria-current="page"' : ''} style="display:inline-flex;align-items:center;min-height:44px;margin-bottom:-1px;padding:0 13px;border-bottom:3px solid ${t === 'Limites e aparelhos' ? '#0f1a33' : 'transparent'};color:${t === 'Limites e aparelhos' ? '#0f1a33' : '#46536e'};font-size:15px;font-weight:800;text-decoration:none">${t}</a>`).join('')}</nav>`
const linhaSala = (titulo, detalhe, botao) =>
  `<li class="flat" style="display:flex;align-items:center;gap:14px;padding:12px 14px"><span style="width:40px;height:40px;border-radius:12px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle)}</span><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:15px">${titulo}</strong><span class="muted" style="font-size:13px">${detalhe}</span></div><button type="button" class="btn perigo" style="min-height:40px">${botao}</button></li>`
const salasDeAna = `<section aria-labelledby="salas" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;align-items:center;gap:10px"><span style="width:36px;height:36px;border-radius:12px;background:#e6f0ff;color:#0062d6;display:grid;place-items:center">${ic(I.controle)}</span><h2 id="salas" style="margin:0;font-size:19px;font-weight:800">Salas de jogo de Ana</h2></div>
<span class="kicker">Abertas por Ana (2 de 3)</span>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
${linhaSala('Coleta na floresta', 'Aberta hoje às 14h10 · 3 pessoas jogando', 'Encerrar a sala')}
${linhaSala('Corrida no espaço', 'Aberta hoje às 15h02 · esperando pessoas', 'Encerrar a sala')}
</ul>
<span class="kicker" style="margin-top:6px">Ana está jogando</span>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
${linhaSala('Na sala de Tigre Azul 12', 'Entrou hoje às 15h20 · você aprovou o pedido', 'Tirar Ana da sala')}
</ul>
<p style="margin:0;font-size:13px;line-height:1.5" class="muted">Ana abre até 3 salas ao mesmo tempo. A sala fecha sozinha 2 minutos depois que todo mundo sai.</p>
</section>`
const chaves = `<section aria-labelledby="criar" class="card" style="padding:20px 22px 6px;display:flex;flex-direction:column">
<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><span style="width:36px;height:36px;border-radius:12px;background:#fbe3ed;color:#b4235f;display:grid;place-items:center">${ic(I.estrela)}</span><h2 id="criar" style="margin:0;font-size:19px;font-weight:800">Criar e jogar</h2></div>
<div style="display:flex;align-items:center;gap:16px;padding:14px 0;"><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:16px">Gravar a própria voz nos projetos</strong><span class="muted" style="font-size:14px;line-height:1.45">Ligado: as falas ficam só no projeto de Ana.</span></div><span role="switch" aria-checked="true" class="sw on"><i></i></span></div>
<div style="display:flex;align-items:center;gap:16px;padding:14px 0;border-top:1px solid #d6deea"><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:16px">Entrar em salas de jogo de outras pessoas</strong><span class="muted" style="font-size:14px;line-height:1.45">Ligado: só com convite. Quando quem chama é de outra família, você aprova antes, a não ser que vocês já sejam amigos de jogo. A conversa é só com reações prontas.</span></div><span role="switch" aria-checked="true" class="sw on"><i></i></span></div>
<div style="display:flex;align-items:center;gap:16px;padding:14px 0;border-top:1px solid #d6deea"><div style="flex:1;display:flex;flex-direction:column;gap:2px"><strong style="font-size:16px">Abrir salas com os jogos que criou</strong><span class="muted" style="font-size:14px;line-height:1.45">Ligado: até 4 pessoas por sala. Quem é de outra família só entra depois que o responsável dele aprova.</span></div><span role="switch" aria-checked="true" class="sw on"><i></i></span></div>
</section>`
const amigos = `<section aria-labelledby="amigos" class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;align-items:center;gap:10px"><span style="width:36px;height:36px;border-radius:12px;background:#ddf2f1;color:#00727a;display:grid;place-items:center">${ic(I.controle)}</span><h2 id="amigos" style="margin:0;font-size:19px;font-weight:800">Amigos de jogo de Ana</h2></div>
<p style="margin:0;font-size:14px;line-height:1.5" class="muted">Com um amigo de jogo, Ana joga sem você aprovar cada pedido. Eles aparecem aqui quando você marca essa opção ao aprovar um pedido.</p>
<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
<li class="flat" style="display:flex;align-items:center;gap:12px;padding:12px 14px"><span style="width:36px;height:36px;border-radius:50%;background:#e6f0ff;color:#0062d6;display:grid;place-items:center;font-weight:900">T</span><div style="flex:1;display:flex;flex-direction:column"><strong style="font-size:15px">Tigre Azul 12</strong><span class="muted" style="font-size:13px">Desde 22 de dezembro</span></div><button type="button" class="btn quieto">Desfazer</button></li>
</ul>
<p style="margin:0;font-size:13px;line-height:1.5" class="muted">Desfazer vale na hora. Se Ana estiver jogando com essa criança, ela sai da sala na hora.</p>
</section>`
const paginaFamilia = (arquivo, titulo, sobre = '') =>
  prancha(
    arquivo,
    titulo,
    1440,
    `<div style="position:relative;width:1440px;display:flex;align-items:stretch;background:#eef3fa">
${menuFamilia}
<main style="flex:1;min-width:0;box-sizing:border-box;padding:40px 48px 56px;display:flex;flex-direction:column;gap:24px">
${cabecaAna}
<div style="display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:20px;align-items:start">
<div style="display:flex;flex-direction:column;gap:20px">${chaves}${salasDeAna}</div>
${amigos}
</div>
</main>
${sobre}
</div>`,
  )
paginaFamilia('Familia-Salas.dc.html', 'Família: salas de jogo de Ana')
paginaFamilia(
  'Familia-Encerrar.dc.html',
  'Família: encerrar a sala',
  `<div style="position:absolute;inset:0;background:rgba(15,26,51,.5);display:grid;place-items:center"><div role="dialog" aria-modal="true" aria-labelledby="enc" class="card" style="width:520px;box-sizing:border-box;padding:28px;display:flex;flex-direction:column;gap:14px">
<h2 id="enc" style="margin:0;font-size:24px;font-weight:900">Encerrar a sala "Coleta na floresta"?</h2>
<p style="margin:0;font-size:16px;line-height:1.5">As 3 pessoas saem da partida agora. O jogo de Ana continua guardado e ela pode abrir outra sala depois.</p>
<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn out">Voltar</button><button type="button" class="btn perigo">Encerrar a sala</button></div>
</div></div>`,
)

// ==================== Admin ====================
const menuAdmin = `<aside class="cn" style="width:256px;flex:none;box-sizing:border-box;background:#121a30;color:#cbd4e8;padding:18px 12px;display:flex;flex-direction:column;gap:2px">
<div style="margin:2px 10px 18px;font-weight:800;font-size:17px;color:#fff">Sistema Zero <span style="color:#8d9abb;font-weight:600">Admin</span></div>
${[
  ['Dia a dia', ['Hoje', 'Caixa', 'Revisão da semana', 'Indicadores']],
  ['Pessoas', ['Famílias', 'Escolas']],
  [
    'Conteúdo',
    [
      'Publicação',
      'Faixas e trilhas',
      'Cursos',
      'Bibliotecas',
      'Oficinas',
      'Comunidade',
      'Multiplayer',
      'Como fazer',
      'Jogo',
    ],
  ],
  ['Negócio', ['Vendas', 'Ofertas e preços']],
]
  .map(
    ([g, itens]) =>
      `<span style="padding:12px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7d89a8">${g}</span>${itens.map((t) => `<a href="#" style="display:flex;align-items:center;min-height:36px;padding:0 10px;border-radius:10px;font-size:14px;font-weight:600;text-decoration:none;color:${t === 'Multiplayer' ? '#fff' : '#cbd4e8'};background:${t === 'Multiplayer' ? '#1b2540' : 'transparent'}">${t}${t === 'Multiplayer' ? '<span style="margin-left:auto;border-radius:99px;background:#ffc02e;color:#121a30;font-size:11px;font-weight:800;padding:2px 7px" class="mono">2</span>' : ''}</a>`).join('')}`,
  )
  .join('')}
</aside>`
const abasAdmin = (ativa) =>
  `<nav aria-label="Partes do Multiplayer" style="display:flex;gap:4px;border-bottom:1px solid #d6deea">${['Salas', 'Denúncias (2)', 'Uso'].map((t) => `<a href="#" style="display:inline-flex;align-items:center;min-height:42px;margin-bottom:-1px;padding:0 14px;border-bottom:2px solid ${t.startsWith(ativa) ? '#1b5cf3' : 'transparent'};color:${t.startsWith(ativa) ? '#0f1a33' : '#46536e'};font-size:14px;font-weight:600;text-decoration:none">${t}</a>`).join('')}</nav>`
const paginaAdmin = (arquivo, titulo, aba, conteudo, sobre = '') =>
  prancha(
    arquivo,
    titulo,
    1440,
    `<div class="cn" style="position:relative;width:1440px;display:flex;align-items:stretch;background:#e9eef6;color:#0f1a33">
${menuAdmin}
<main style="flex:1;min-width:0;box-sizing:border-box;padding:32px 40px 48px;display:flex;flex-direction:column;gap:20px">
<div style="display:flex;flex-direction:column;gap:4px"><h1 style="margin:0;font-size:26px;font-weight:700">Multiplayer</h1><p style="margin:0;font-size:14px;color:#46536e">Salas de jogo abertas, denúncias das crianças e uso das salas.</p></div>
${abasAdmin(aba)}
${conteudo}
</main>
${sobre}
</div>`,
  )
const chip = (t, cor, fundo) =>
  `<span style="display:inline-flex;align-items:center;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:700;color:${cor};background:${fundo}">${t}</span>`
const filtros = (busca, selects) =>
  `<div style="display:flex;gap:10px;flex-wrap:wrap"><label style="flex:1;min-width:280px;display:flex;align-items:center;gap:8px;min-height:44px;border-radius:12px;border:1px solid #d6deea;background:#fff;padding:0 12px;color:#46536e;font-size:14px">${ic(I.busca, 18)}${busca}</label>${selects.map((s) => `<span style="display:inline-flex;align-items:center;min-height:44px;border-radius:12px;border:1px solid #d6deea;background:#fff;padding:0 14px;font-size:14px">${s} ▾</span>`).join('')}</div>`
const th = (t) =>
  `<th style="text-align:left;padding:12px 16px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#46536e;border-bottom:1px solid #d6deea">${t}</th>`
const td = (t) =>
  `<td style="padding:14px 16px;font-size:14px;border-bottom:1px solid #eef2f8;vertical-align:middle">${t}</td>`
const linhaAdmin = (sala, jogo, motor, quem, pessoas, desde, estado) =>
  `<tr>${td(`<span class="mono">${sala}</span>`)}${td(`<div style="display:flex;flex-direction:column"><strong style="font-weight:600">${jogo}</strong><span style="color:#46536e;font-size:13px">${motor}</span></div>`)}${td(quem)}${td(pessoas)}${td(desde)}${td(estado)}${td('<button type="button" style="min-height:36px;padding:0 12px;border-radius:10px;border:1px solid #e6b3af;background:#fff;color:#b42f27;font:inherit;font-size:13px;font-weight:600">Encerrar</button>')}</tr>`
paginaAdmin(
  'Admin-Salas.dc.html',
  'Admin: salas abertas',
  'Salas',
  `${filtros('Buscar por sala, jogo ou família', ['Estado: todas', 'Motor: todos'])}
<div style="border-radius:18px;border:1px solid #d6deea;background:#fff;overflow:hidden"><table style="width:100%;border-collapse:collapse">
<thead><tr>${th('Sala')}${th('Jogo')}${th('Quem abriu')}${th('Pessoas')}${th('Aberta')}${th('Estado')}${th('')}</tr></thead>
<tbody>
${linhaAdmin('5f1c2a90', 'Coleta na floresta', 'Jogo 2D', 'Ana · Família Souza', '3 de 4', 'há 12 min', chip('Jogando', '#0b7a54', '#e2f4ec'))}
${linhaAdmin('a83e71c2', 'Corrida no espaço', 'Jogo 2D Avançado', 'Ana · Família Souza', '1 de 4', 'há 2 min', chip('Esperando', '#8a5a00', '#fff3d6'))}
${linhaAdmin('0c94be15', 'Tartaruga artista', 'Python · Turtle', 'Pedro · Família Lima', '2 de 4', 'há 25 min', chip('Jogando', '#0b7a54', '#e2f4ec'))}
${linhaAdmin('7d21f0aa', 'Labirinto 3D', 'Jogo 3D', 'Equipe · Julio', '4 de 4', 'há 41 min', chip('Jogando', '#0b7a54', '#e2f4ec'))}
</tbody></table></div>
<p style="margin:0;font-size:13px;color:#46536e">4 salas abertas agora. A lista se atualiza a cada 30 segundos.</p>`,
)
const denuncia = (motivo, sala, jogo, quando, ativa) =>
  `<button type="button" style="text-align:left;display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;border:1px solid ${ativa ? '#1b5cf3' : '#d6deea'};background:${ativa ? '#eef3ff' : '#fff'};font:inherit;color:#0f1a33"><span style="display:flex;align-items:center;gap:8px">${chip('Aberta', '#b42f27', '#fde8e6')}<span style="font-size:13px;color:#46536e">${quando}</span></span><strong style="font-size:14px;font-weight:600">${motivo}</strong><span style="font-size:13px;color:#46536e">Sala <span class="mono">${sala}</span> · ${jogo}</span></button>`
paginaAdmin(
  'Admin-Denuncias.dc.html',
  'Admin: denúncias',
  'Denúncias',
  `${filtros('Buscar por sala ou família', ['Situação: abertas', 'Motivo: todos'])}
<div style="display:grid;grid-template-columns:380px minmax(0,1fr);gap:20px;align-items:start">
<div style="display:flex;flex-direction:column;gap:10px">${denuncia('Tem alguém aqui que eu não conheço', '5f1c2a90', 'Coleta na floresta', 'há 3 min', true)}${denuncia('Apareceu algo que me deixou desconfortável', '0c94be15', 'Tartaruga artista', 'há 1 h', false)}</div>
<section style="border-radius:18px;border:1px solid #d6deea;background:#fff;padding:22px;display:flex;flex-direction:column;gap:16px">
<div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#46536e">Denúncia de hoje, 15h31</span><h2 style="margin:0;font-size:20px;font-weight:700">Tem alguém aqui que eu não conheço</h2></div>
<dl style="margin:0;display:grid;grid-template-columns:160px minmax(0,1fr);gap:8px 16px;font-size:14px">
<dt style="color:#46536e">Quem denunciou</dt><dd style="margin:0">Leo · Família Souza (jogador 2)</dd>
<dt style="color:#46536e">Sala</dt><dd style="margin:0"><span class="mono">5f1c2a90</span> · Coleta na floresta · Jogo 2D · aberta por Ana · Família Souza</dd>
<dt style="color:#46536e">Na sala</dt><dd style="margin:0">1 Ana (Família Souza) · 2 Leo (Família Souza) · 3 Coruja Verde 7 (criança da Família Prado, entrada aprovada pela responsável, Marta Prado)</dd>
<dt style="color:#46536e">Estado da sala</dt><dd style="margin:0">Jogando, aberta há 21 min</dd>
</dl>
<label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">Motivo (vai para a Auditoria)<textarea style="min-height:84px;border-radius:12px;border:1px solid #d6deea;padding:10px 12px;font:inherit;font-weight:400" aria-label="Motivo">Convidado de outra família com aprovação válida. Conversei com a responsável da Ana.</textarea></label>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" style="min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #cf3f36;background:#cf3f36;color:#fff;font:inherit;font-size:14px;font-weight:600">Encerrar a sala</button><button type="button" style="min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #d6deea;background:#fff;color:#0f1a33;font:inherit;font-size:14px;font-weight:600">Resolver sem encerrar</button></div>
</section>
</div>`,
)
const kpi = (rotulo, valor, apoio) =>
  `<div style="border-radius:18px;border:1px solid #d6deea;background:#fff;padding:18px 20px;display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;color:#46536e;font-weight:600">${rotulo}</span><strong style="font-size:30px;font-weight:700">${valor}</strong><span style="font-size:13px;color:#46536e">${apoio}</span></div>`
const barra = (t, v, max) =>
  `<div style="display:grid;grid-template-columns:180px minmax(0,1fr) 60px;align-items:center;gap:12px;font-size:14px"><span>${t}</span><span style="height:14px;border-radius:7px;background:#eef2f8;overflow:hidden"><span style="display:block;height:100%;width:${(v / max) * 100}%;background:#1b5cf3;border-radius:7px"></span></span><span style="text-align:right;font-variant-numeric:tabular-nums">${v} h</span></div>`
paginaAdmin(
  'Admin-Uso.dc.html',
  'Admin: uso das salas',
  'Uso',
  `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">
${kpi('Salas abertas agora', '4', 'de 3 por perfil no máximo')}
${kpi('Pessoas jogando agora', '10', 'em 4 salas')}
${kpi('Horas de sala hoje', '46 h', 'ontem: 39 h')}
${kpi('Pico de hoje', '18 salas', 'às 19h20')}
</div>
<section style="border-radius:18px;border:1px solid #d6deea;background:#fff;padding:22px;display:flex;flex-direction:column;gap:14px"><h2 style="margin:0;font-size:17px;font-weight:700">Horas de sala por motor, últimos 7 dias</h2>
${barra('Jogo 2D', 182, 182)}${barra('Jogo 2D Avançado', 64, 182)}${barra('Python · Turtle', 41, 182)}${barra('Jogo 3D', 23, 182)}${barra('Jogo 3D Avançado', 9, 182)}
</section>`,
)

// ==================== canvas.json ====================
const grupos = [
  ['tMapa', 'Mapa', ['Main.dc.html']],
  ['tAbre', 'Criança: quem abre a sala', ['Kids-JogarJunto.dc.html']],
  [
    'tChamado',
    'Criança: quem é chamado',
    [
      'Kids-Convite.dc.html',
      'Kids-Convite-recusado.dc.html',
      'Kids-Sala.dc.html',
      'Kids-Sala-fechou.dc.html',
    ],
  ],
  [
    'tPartida',
    'Criança: a partida',
    [
      'Kids-Partida.dc.html',
      'Kids-Partida-conexao.dc.html',
      'Kids-Partida-tempo.dc.html',
      'Kids-Denunciar.dc.html',
      'Kids-Sair.dc.html',
    ],
  ],
  ['tConvidado', 'Convidado', ['Convidado-Entrar.dc.html', 'Convidado-Convite.dc.html']],
  ['tFamilia', 'Família', ['Familia-Salas.dc.html', 'Familia-Encerrar.dc.html']],
  ['tAdmin', 'Admin', ['Admin-Salas.dc.html', 'Admin-Denuncias.dc.html', 'Admin-Uso.dc.html']],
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
  `${JSON.stringify(
    {
      v: 3,
      createdOnFiles: { v: 1, at: '2026-12-23T12:00:00Z' },
      title: 'Multiplayer: a sala da criança, o convidado, o responsável e o Admin',
      launch: { view: 'canvas' },
      pages: [],
      boards,
      order,
      notes,
      designSystems: [],
    },
    null,
    1,
  )}\n`,
)
console.log(`${pranchas.length} pranchas em ${saida}`)
