/** Monta o design system em design-system/project e o PADRAO.md do repositório. node gen/ds.mjs */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { FAIXAS, REGUA, SUPERFICIES, CORES, ESTADOS, ELENCO } from './faixas.mjs'
import { PECAS, medidasCSS, coresCSS, nomeToken, tela } from './pecas.mjs'
import { FICHAS, GRUPOS, comArte } from './fichas.mjs'
import * as T from './textos.mjs'
import { MUDANCAS_MD } from './mudancas.mjs'
const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
export const SAIDA = RAIZ + 'design-system/project/'
const PROP = RAIZ + '../'
const FONTES = ['faisca-uniformizacao-2026-12-24', 'explorador-plataforma-2026-12-24', 'faixas-no-padrao-2026-12-24'].map((d) => PROP + d + '/assets/')
export const ARTES = ['an-speaking', 'an-happy', 'an-thinking', 'an-celebrating', 'an-sleeping', 'rosto-helena', 'rosto-julio', 'rosto-dede', 'rosto-debinha', ...ELENCO.map((e) => 'elenco-' + e.id), ...ELENCO.slice(1).flatMap((e) => ['rosto-dede-' + e.id, 'rosto-debinha-' + e.id]), 'k-estrela', 'an-chest', 'an-chestOpen', 's-oi-gato', 's-toca-que-eu-pulo', 's-o-caminho-da-estrela', 's-pega-tres-estrelas', 's-computacao-faisca-basico']
export const arqArte = (n) => { for (const d of FONTES) for (const e of ['.webp', '.svg']) if (existsSync(d + n + e)) return d + n + e; throw Error('arte ' + n) }
const fb = RAIZ + 'gen/blobs.json'
export const BLOB = existsSync(fb) ? JSON.parse(readFileSync(fb, 'utf8')) : {}
const TAM_FIXO = { 's-oi-gato': 3026, 's-toca-que-eu-pulo': 3181, 's-o-caminho-da-estrela': 2530, 's-pega-tres-estrelas': 4935, 's-computacao-faisca-basico': 1932, 'marca-h': 12164, 'marca-v': 12679, 'icone-kids': 1153, logo: 12165, 'an-speaking': 46280, 'an-happy': 209622, 'an-thinking': 182352, 'an-celebrating': 125954, 'an-sleeping': 275844, 'rosto-helena': 11882, 'rosto-julio': 9716, 'rosto-dede': 11896, 'rosto-debinha': 13118, 'k-estrela': 42794 }
const TAM = new Proxy(TAM_FIXO, { get: (o, n) => o[n] ?? statSync(arqArte(n)).size })
export const ARQ = (id) => { const pg = Object.keys(PB).find((k) => PB[k].id === id) ?? id; if (pg.startsWith('pag-')) return `${RAIZ}paginas/${pg.slice(4)}.webp`; const n = Object.keys(BLOB).find((k) => BLOB[k] === id) ?? id; try { return arqArte(n) } catch { return null } }
comArte((n, st) => `<img src="/_blob/${BLOB[n] ?? n}" alt="" style="${st}">`)
const LETRAS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&amp;family=Nunito:wght@700;800;900&amp;display=swap" rel="stylesheet">'
const EXEMPLO = `
.folha{display:grid;gap:12px;padding:4px;font-family:Nunito,'Trebuchet MS',sans-serif;color:#0f1a33}
.folha.c1{grid-template-columns:1fr}.folha.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.folha.c3{grid-template-columns:repeat(3,minmax(0,1fr))}.folha.c4{grid-template-columns:repeat(4,minmax(0,1fr))}
.faixa{display:flex;flex-direction:column;min-width:0;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #c9d3e2}
.faixa>b{display:flex;gap:8px;align-items:baseline;padding:8px 14px;background:#fff;font-weight:900;font-size:16px}.faixa>b span{font-weight:700;font-size:14px;color:#46536e}
.c1 .faixa{display:grid;grid-template-columns:150px minmax(0,1fr)}.c1 .faixa>b{flex-direction:column;justify-content:center;gap:2px}
.faixa .fx{flex:1;padding:18px 20px 22px;min-width:0}.c1 .larga{display:flex}.c1 .larga>b{flex-direction:row;justify-content:flex-start;gap:8px}.larga .fx,.rente .fx{padding:0}`
const folha = (f) => {
  if (f.solto) return `<div class="folha c1"><div class="faixa" style="display:block">${tela('faisca', f.solto(), 'padding:24px')}</div></div>`
  const c = f.col ?? 1
  return `<div class="folha c${c}">${FAIXAS.filter((x) => !f.faixas || f.faixas.includes(x.id)).map((x) => `<div class="faixa cel${f.larga ? ' larga' : ''}${f.pad === 0 ? ' rente' : ''}"><b>${x.nome}<span>${x.idade}</span></b>${tela(x.id, f.ex(x.id))}</div>`).join('')}</div>`
}
const ALT = existsSync(RAIZ + 'gen/alturas.json') ? JSON.parse(readFileSync(RAIZ + 'gen/alturas.json', 'utf8')) : {}
const nome = (f) => f.nome ?? f.id
export const fichaMD = (f, h = '##') => `${f.resumo}

${h} Quando usar

- **Usar:** ${f.usar}
- **Não usar:** ${f.nao}

${h} Como é

- **Partes:** ${f.partes}
- **Texto:** ${f.texto}
- **Para todos usarem:** ${f.acess}

${h} O que muda por faixa

${typeof f.muda === 'string' ? f.muda : T.tabela(['Faixa', 'O que muda'], FAIXAS.map((x) => [x.nome, f.muda[x.id]]))}

${h} No código

${f.peca ? `- **Peça:** ${f.peca}` : `- **Parte de:** ${f.base}`}
- **Substitui:** ${f.troca}
`
const tokens = () => ({
  name: 'Sistema Zero Kids', version: 1,
  color: { themes: [{ id: 'kids', name: 'As sete faixas' }], tokens: [
    ...SUPERFICIES.map((s) => ({ name: s.nome, value: s.v, usage: s.uso })),
    { name: 'sz-action', value: '{cor-azul}', usage: 'Link, item aberto e contorno do que está escolhido.' }, { name: 'sz-action-step', value: '{cor-azul-degrau}', usage: 'Degrau de sz-action.' },
    ...Object.entries(CORES).flatMap(([n, [a, b, u]]) => [{ name: 'cor-' + n, value: a, usage: u }, { name: `cor-${n}-degrau`, value: b, usage: `Degrau do botão cor-${n}.` }]),
    ...Object.entries(ESTADOS).map(([n, [v, u]]) => ({ name: n, value: v, usage: u })) ] },
  type: { fonts: [], families: { titulo: "'Baloo 2', 'Trebuchet MS', sans-serif", texto: "Nunito, 'Trebuchet MS', sans-serif" },
    groups: FAIXAS.map((f, i) => ({ name: f.nome, family: 'texto', styles: [['titulo', 'Título da página', 1.1], ['secao', 'Parte da página', 1.1], ['cartao', 'Nome no cartão', 1.1], ['texto', 'Texto', 1.35], ['apoio', 'Texto de apoio', 1.35], ['letra', 'Botão', 1.1], ['letraG', 'Botão principal', 1.1]].map(([k, s, lh], j) => ({ name: `${f.id}-${{ letra: 'botao', letraG: 'botao-principal' }[k] ?? k}`, fontSize: REGUA[k][2][i] + 'px', lineHeight: lh, fontWeight: j > 4 ? 900 : 800, ...(j < 3 ? { family: 'titulo' } : {}), sample: ['Minhas criações', 'Os últimos jogos', 'Pega-estrela', 'Escolha uma cor e desenhe.', 'Guardado há 3 dias', 'Tentar de novo', 'Continuar'][j], usage: s + '.' })) })) },
  ...Object.fromEntries([['spacing', ['vao', 'margem']], ['radius', ['raio', 'raioCarta', 'raioJanela']], ['toque', ['toque', 'grande', 'ouvir']], ['desenhos', ['ladrilho', 'icone', 'parada', 'selo', 'seloAgora', 'linhaTrilha', 'zappy', 'espera']], ['relevo', ['degrau', 'contorno']], ['larguras', ['menu', 'janela', 'janelaG', 'janelaX']]].map(([fam, ks]) => [fam, { tokens: ks.flatMap((k) => FAIXAS.map((f, i) => ({ name: nomeToken(k, f.id), value: REGUA[k][2][i] + 'px', usage: `${REGUA[k][1]}, ${f.nome}.${REGUA[k][3] ? ` No app: ${REGUA[k][0]}.` : ''}` }))) }])),
})
const compila = (t) => { const v = (x) => /^\{/.test(x) ? `var(--${x.slice(1, -1)})` : x; return `:root{${t.color.tokens.map((c) => `--${c.name}:${v(c.value)}`).join(';')}}` + `\n:root{${['spacing', 'radius', 'toque', 'desenhos', 'relevo', 'larguras'].flatMap((k) => t[k].tokens.map((x) => `--${x.name}:${x.value}`)).join(';')}}` }
const CAPA = () => { const cor = ['azul', 'amarelo', 'verde', 'roxo', 'azul', 'amarelo', 'verde']; const L = 48, V = 12, x0 = 512; return `<!-- @dsCard height=288 -->
${LETRAS}
<style>body{margin:0}.capa{position:relative;width:960px;height:288px;overflow:hidden;background:var(--sz-ground)}.capa svg{position:absolute;inset:0}.nome{position:absolute;left:36px;bottom:36px;width:420px;color:var(--sz-ink);font-family:'Baloo 2','Trebuchet MS',sans-serif}.nome b{display:block;font-weight:800;font-size:76px;line-height:.95;letter-spacing:-.01em}.nome span{display:block;margin-top:12px;font:700 14px/1.4 Nunito,'Trebuchet MS',sans-serif;color:var(--sz-ink-muted)}.noite{fill:var(--cor-noite)}${['azul', 'amarelo', 'verde', 'roxo'].map((c) => `.${c}{fill:var(--cor-${c})}.${c}-d{fill:var(--cor-${c}-degrau)}`).join('')}${FAIXAS.map((f, i) => `.r${i}{rx:var(--raio-carta-${f.id})}`).join('')}</style>
<div class="capa"><svg viewBox="0 0 960 288" aria-hidden="true"><!-- Blocos: cor-noite 480 x 288, colunas cor-azul, cor-amarelo, cor-verde e cor-roxo de 48.
Arranjo: sete colunas que sobem da esquerda para a direita, uma para cada faixa.
Padrão: a escadinha, a regra 2 do README, com o degrau que toda peça tem embaixo.
Medidas: cantos raio-carta-faisca a raio-carta-realizador; degrau relevo da Faísca. --><rect class="noite" x="480" width="480" height="288"/>${cor.map((c, i) => { const h = 52 + i * 26, x = x0 + i * (L + V), y = 248 - h; return `<rect class="${c}-d r${i}" x="${x}" y="${y + 8}" width="${L}" height="${h}"/><rect class="${c} r${i}" x="${x}" y="${y}" width="${L}" height="${h}"/>` }).join('')}</svg><div class="nome"><b>Sistema<br>Zero Kids</b><span>Um padrão só, em sete tamanhos.</span></div></div>
` }
/** As páginas inteiras, com as sete faixas lado a lado. Vêm de gen/paginas.mjs (fotos em paginas/ e textos em gen/paginas.json). */
const fp = RAIZ + 'gen/paginas.json', fpb = PROP + 'faixas-no-padrao-2026-12-24/gen/blobs/design-system.json'
export const PAGINAS = existsSync(fp) ? JSON.parse(readFileSync(fp, 'utf8')) : []
const PB = existsSync(fpb) ? JSON.parse(readFileSync(fpb, 'utf8')) : {}
const paginaMD = (p) => `${p.para}

## De cima para baixo

${p.ordem.map((x, i) => `${i + 1}. ${x}`).join('\n')}

## O que muda por faixa

${T.tabela(['Faixa', 'O que muda'], FAIXAS.map((x) => [x.nome, p.muda[x.id] ?? 'Igual à faixa anterior.']))}
${p.regras.length ? `\n## Regras\n\n${p.regras.map((x) => '- ' + x).join('\n')}\n` : ''}${p.estados.length ? `\n## Outros estados desta página\n\n${p.estados.map((x) => '- ' + x).join('\n')}\n\nEles estão desenhados no canvas de cada faixa.\n` : ''}`
/* No alto, as sete faixas juntas e pequenas, para comparar de uma olhada; embaixo, cada uma grande. JUNTAS é a altura desse pedaço. */
const JUNTAS = 486, foto = (p, x, h, st = '') => { const c = p.fotos[x.id]; return c ? `<span style="display:block;overflow:hidden;aspect-ratio:${p.larg}/${h ?? c.h};background:#e9eef6${st}"><img src="/_blob/${PB['pag-' + p.arq]?.id ?? 'pag-' + p.arq}" alt="${p.nome} na faixa ${x.nome}" style="display:block;width:100%;height:auto;margin-top:-${(c.y / p.larg * 100).toFixed(4)}%"></span>` : '' }
const juntas = (p) => `<b style="display:block;height:30px;padding:0 4px;font:800 18px/24px Nunito,'Trebuchet MS',sans-serif;color:#46536e">As sete faixas de uma olhada</b><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;height:444px;margin-bottom:12px">${FAIXAS.map((x) => { const c = p.fotos[x.id]; return `<figure style="margin:0;height:216px;border-radius:14px;overflow:hidden;background:#e9eef6"><b style="display:block;height:32px;padding:0 12px;background:#fff;font:900 15px/32px Nunito,'Trebuchet MS',sans-serif;color:#0f1a33">${x.nome}</b><span aria-hidden="true" style="display:block;height:184px;overflow:hidden">${c ? foto(p, x, Math.min(c.h, 468)).replace(/alt="[^"]*"/, 'alt=""') : `<span style="display:grid;place-items:center;height:100%;padding:14px;text-align:center;font:800 15px/1.35 Nunito,'Trebuchet MS',sans-serif;color:#46536e">Não tem esta página</span>`}</span></figure>` }).join('')}</div>`
const paginaHTML = (p) => `${juntas(p)}<div class="folha c2">${FAIXAS.map((x) => { const c = p.fotos[x.id]; return `<figure class="faixa" style="margin:0"><b>${x.nome}<span>${x.idade}</span></b>${c ? foto(p, x) : `<span style="display:grid;place-items:center;min-height:120px;padding:20px;background:#e9eef6;font-weight:800;color:#46536e">Esta faixa não tem esta página.</span>`}</figure>` }).join('')}</div>`
const tituloDaPagina = (g, n) => `<div style="display:flex;align-items:baseline;gap:14px;height:62px;padding:0 4px;font-family:'Baloo 2','Trebuchet MS',sans-serif;color:#0f1a33"><b style="font-weight:800;font-size:38px;line-height:1.3">${n}</b>${g === n ? '' : `<span style="font:800 18px Nunito,'Trebuchet MS',sans-serif;color:#46536e">${g}</span>`}</div>`
const ASSUNTOS = [...new Set(PAGINAS.map((p) => p.grupo))]
const TODAS_ALT = 150 + Math.ceil(ASSUNTOS.length / 3) * 40 + Math.max(0, ...ASSUNTOS.map((g) => PAGINAS.filter((p) => p.grupo === g).length)) * 28 * Math.ceil(ASSUNTOS.length / 3)
const todasHTML = () => `<div style="border-radius:24px;background:var(--cor-noite);color:#fff;padding:26px 30px 30px;font-family:Nunito,'Trebuchet MS',sans-serif"><b style="display:block;font:800 40px/1.2 'Baloo 2','Trebuchet MS',sans-serif">Páginas</b><p style="margin:2px 0 20px;font-weight:700;font-size:18px">${PAGINAS.length === 1 ? '1 página' : PAGINAS.length + ' páginas, cada uma'} nas sete faixas. A lista cresce conforme cada uma fica pronta.</p><div style="columns:3;column-gap:28px">${ASSUNTOS.map((g) => `<div style="break-inside:avoid;margin-bottom:16px"><b style="display:block;font-weight:900;font-size:18px;color:var(--cor-amarelo)">${g}</b>${PAGINAS.filter((p) => p.grupo === g).map((p) => `<span style="display:block;font-weight:700;font-size:16px;line-height:28px">${p.nome}</span>`).join('')}</div>`).join('')}</div></div>`
export async function escreve() {
  const w = (p, x) => { const f = SAIDA + p; mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); writeFileSync(f, x.endsWith('\n') ? x : x + '\n') }
  if (existsSync(SAIDA + 'components')) for (const d of readdirSync(SAIDA + 'components')) if (!d.startsWith('bundle.') && d !== 'Cover' && d !== 'Pagina00_Todas' && !FICHAS.some((f) => f.id === d) && !PAGINAS.some((p) => p.id === d)) rmSync(SAIDA + 'components/' + d, { recursive: true })
  const t = tokens(); w('tokens.json', JSON.stringify(t, null, 1)); writeFileSync(RAIZ + 'gen/.tokens-de-prova.css', compila(t))
  w('README.md', T.README); w('1-faixas.md', T.FAIXAS_MD); w('2-telas.md', T.TELAS_MD); w('3-palavras.md', T.PALAVRAS_MD); w('4-acabamento.md', T.ACABAMENTO_MD); w('5-pedagogia.md', T.PEDAGOGIA_MD); w('6-personagens.md', T.PERSONAGENS_MD); w('7-o-que-muda.md', MUDANCAS_MD); w('8-telas-menores.md', T.MENORES_MD)
  w('components/bundle.css', `/* Peças da plataforma Kids. Gerado por docs/propostas/padrao-plataforma-2026-12-24/gen/ds.mjs */\n${medidasCSS(true)}\n${PECAS}${EXEMPLO}`)
  for (const g of GRUPOS) for (const f of FICHAS.filter((x) => x.grupo === g)) {
    w(`components/${f.id}/README.md`, `# ${nome(f)}\n\n${fichaMD(f)}`)
    w(`components/${f.id}/preview.html`, `<!-- @dsCard group="${g}" height=${ALT[f.id] ?? 400} width=1180 subtitle="${f.rot ? nome(f) + ': ' + f.rot : nome(f)}" -->\n${LETRAS}\n${folha(f)}`)
  }
  for (const p of PAGINAS) {
    w(`components/${p.id}/README.md`, `# ${p.nome}\n\n${paginaMD(p)}`)
    w(`components/${p.id}/preview.html`, `<!-- @dsCard page name="${p.nome}" group="Páginas ${p.ordem_do_grupo}: ${p.grupo}" height=${p.alt + 74 + JUNTAS} width=1180 subtitle="${p.nome}, nas sete faixas" -->\n${LETRAS}\n${tituloDaPagina(p.grupo, p.nome)}${paginaHTML(p)}`)
  }
  if (PAGINAS.length) {
    w('components/Pagina00_Todas/README.md', `# Todas as páginas\n\nDaqui para baixo estão as páginas inteiras da plataforma, montadas com os componentes acima. Cada uma aparece nas sete faixas, com a ordem das peças, o que muda por faixa e as regras.\n`)
    w('components/Pagina00_Todas/preview.html', `<!-- @dsCard page name="Todas as páginas" group="Páginas" height=${TODAS_ALT} width=1180 subtitle="A lista das páginas, por assunto" -->\n${LETRAS}\n${todasHTML()}`)
  }
  /* a ordem das peças na lista de Componentes vem daqui: por assunto, e as páginas depois de todas */
  w('components/bundle.js', `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'SistemaZeroKids', components: GRUPOS.flatMap((g) => FICHAS.filter((f) => f.grupo === g).map((f) => ({ name: f.id }))) })} */\nwindow.SistemaZeroKids = window.SistemaZeroKids || {}`)
  const reg = (n, arq, dir) => [arq, { name: arq, blob: BLOB[n], size: TAM[n], type: arq.endsWith('svg') ? 'image/svg+xml' : 'image/webp' }]
  const grupo = (name, tile, xs) => ({ name, tile, order: xs.map((x) => x[1]), files: Object.fromEntries(xs.map(([n, a]) => reg(n, a))) })
  const LEIA = {
    Marca: ['l', [['marca-h', 'horizontal-fundo-claro.svg'], ['marca-v', 'vertical-fundo-claro.svg'], ['icone-kids', 'icone.svg'], ['logo', 'horizontal-fundo-escuro.svg']], 'A marca do Kids. Use a horizontal no menu e na entrada, a vertical em capas e o ícone na aba do navegador. A de fundo escuro tem letra branca e vai no menu, que é marinho nas sete faixas; a de fundo claro vai em certificado e página branca. Não mude cor nem proporção.'],
    Zappy: ['l', [['an-speaking', 'fala.webp'], ['an-happy', 'chama.webp'], ['an-thinking', 'pensa.webp'], ['an-celebrating', 'comemora.webp'], ['an-sleeping', 'dorme.webp']], 'O Zappy animado, em cinco movimentos: fala nos balões, chama no começo e nos vazios, pensa na espera e no erro, comemora no fim, dorme quando o tempo acaba. No app ele é o componente ZappyAnimated; estes arquivos servem para telas de proposta. Não use o desenho 3D antigo.'],
    Familia: ['l', [['rosto-helena', 'helena.webp'], ['rosto-julio', 'julio.webp'], ...ELENCO.map((e) => ['elenco-' + e.id, `dupla-${e.id}.webp`]), ['rosto-dede', 'dede.webp'], ...ELENCO.slice(1).map((e) => ['rosto-dede-' + e.id, `dede-${e.id}.webp`]), ['rosto-debinha', 'debinha.webp'], ...ELENCO.slice(1).map((e) => ['rosto-debinha-' + e.id, `debinha-${e.id}.webp`])], 'Helena, Júlio, Dedé e Debinha em flat 2D. Helena ensina, ajuda e escreve os Recados. Júlio mostra a oficina. Dedé e Debinha crescem com a faixa: sem final no nome é a criança (Faísca, Explorador e Construtor); -inventor, -arquiteto e -visionario são as idades seguintes; -realizador são os adultos André e Débora. Use sempre a versão da faixa de quem está vendo.'],
    Trilha: ['m', [['an-chest', 'bau-fechado.webp'], ['an-chestOpen', 'bau-aberto.webp'], ['s-oi-gato', 'selo-oi-gato.svg'], ['s-toca-que-eu-pulo', 'selo-toca-que-eu-pulo.svg'], ['s-o-caminho-da-estrela', 'selo-caminho-da-estrela.svg'], ['s-pega-tres-estrelas', 'selo-tres-estrelas.svg'], ['s-computacao-faisca-basico', 'selo-farol.svg']], 'O baú do ediSVG, fechado e aberto, e alguns selos das etapas. No app o baú é animado (artes chest e chestOpen de packages/edisvg). A coleção de selos da Faísca, com 22 desenhos, fica em docs/aulas-interativas/faisca/selos.'],
    Exemplos: ['m', [['k-estrela', 'pega-estrela.webp']], 'Imagens usadas nos exemplos dos componentes. Não são peças da plataforma.'],
  }
  for (const [g, [, , t]] of Object.entries(LEIA)) w(`assets/${g}/README.md`, `# ${g === 'Familia' ? 'Família' : g}\n\n${t}`)
  const now = new Date().toISOString()
  w('design-system.json', JSON.stringify({ v: 3, layout: 'files', createdOnFiles: { v: 1, at: now }, title: 'Sistema Zero Kids', namespace: 'SistemaZeroKids', libraries: [], sections: {}, groups: Object.keys(LEIA), assetGroups: Object.fromEntries(Object.entries(LEIA).map(([g, [tile, xs]]) => [g, grupo(g === 'Familia' ? 'Família' : g, tile, xs)])), blobs: {}, docs: { readme: 'project/README.md', sections: [] }, lastChange: { by: 'Claude', at: now, via: 'Claude Code', note: 'Padrão da plataforma nas sete faixas' } }, null, 1))
  w('components/Cover/preview.html', CAPA())
  writeFileSync(RAIZ + 'PADRAO.md', `# O padrão da plataforma Kids

Gerado por \`node gen/ds.mjs\`. A fonte é a pasta \`gen/\`: \`faixas.mjs\` (régua e cores), \`pecas.mjs\` (as peças), \`fichas.mjs\`
(uma ficha por componente) e \`textos.mjs\` (as regras). Não edite este arquivo à mão.

${T.README}

${[T.PEDAGOGIA_MD, T.PERSONAGENS_MD, T.FAIXAS_MD, T.TELAS_MD, T.MENORES_MD, T.PALAVRAS_MD, T.ACABAMENTO_MD].map((x) => x.replace(/^(#+) /gm, '#$1 ')).join('\n\n')}

${PAGINAS.length ? `## As páginas\n\n${PAGINAS.map((p) => `### ${p.nome}\n\n${paginaMD(p).replace(/^## /gm, '#### ')}`).join('\n')}\n` : ''}
## Os componentes

${GRUPOS.map((g) => `### ${g}\n\n` + FICHAS.filter((f) => f.grupo === g).map((f) => `#### ${nome(f)}\n\n${fichaMD(f, '#####')}`).join('\n')).join('\n')}
${T.LEVAR_MD.replace(/^(#+) /gm, '#$1 ')}
`)
}
if (process.argv[1]?.endsWith('ds.mjs')) { await escreve(); console.log(FICHAS.length, 'componentes', PAGINAS.length, 'páginas') }
export { coresCSS }
