import { readFileSync, writeFileSync } from 'node:fs'
import { games } from '@sistemazero/core/course-tools'
import drawings from '../src/components/familia/course-tools/drawings.json'
import {
  ages,
  lexicon,
  material,
  themes,
  titleFor,
} from '../src/components/familia/course-tools/material'
import scenes from '../src/components/familia/course-tools/scenes.json'

const art = (id: string) =>
  '<figure>' +
  (drawings as Record<string, string>)[id] +
  '<figcaption>' +
  lexicon[id]!.name +
  '</figcaption></figure>'
const section = themes
  .map((t) => {
    const kit = material(t, 8)
    return (
      '<section id="' +
      t.key +
      '"><small>' +
      t.group +
      '</small><h2>' +
      t.name +
      '</h2><div class="scene">' +
      readFileSync(
        new URL('../public' + (scenes as Record<string, string>)[t.scene], import.meta.url),
        'utf8',
      ) +
      '</div><h3>' +
      t.who +
      ' · ' +
      t.pronoun +
      '</h3><div>' +
      [
        'retrato' + t.host[0]!.toUpperCase() + t.host.slice(1),
        t.hero,
        t.goal,
        t.hazard || t.wall,
        t.confuse,
        t.bag,
      ]
        .map(art)
        .join('') +
      '</div><p>Quem conta · personagem · destino · obstáculo · distração · bagagem</p><div>' +
      t.items.map(art).join('') +
      '</div><details><summary>Partidas e pistas</summary>' +
      games.map((g) => titleFor(g, t)).join(' · ') +
      '<p>' +
      t.items.map((id) => lexicon[id]!.clues.join(', ')).join('<br>') +
      '</p></details><h3>O que vem primeiro?</h3>' +
      '<div>' +
      kit.steps
        .map(
          (step, i) =>
            '<article>' +
            art(kit.stepArt[i]!) +
            (i < 8 ? i + 1 + '. ' : 'De fora · ') +
            step +
            '</article>',
        )
        .join('') +
      '</div><h3>A regra secreta</h3>' +
      kit.rule.label +
      '<div>' +
      kit.rule.yes.map(art).join('') +
      '</div>' +
      [8, 15]
        .map(
          (age) =>
            '<h3>' +
            (age === 8 ? 'Até 12 anos' : 'A partir dos 13') +
            '</h3><div>' +
            material(t, age)
              .stories.map(
                (st) =>
                  '<article><b>' +
                  st.text +
                  '</b><p>' +
                  st.feeling +
                  '</p>' +
                  st.options
                    .map((x, i) => art(st.art[i]!) + '<p>' + x + ' → ' + st.outcomes[i] + '</p>')
                    .join('') +
                  '</article>',
              )
              .join('') +
            '</div>',
        )
        .join('') +
      '<h3>Eu e você</h3>' +
      ages
        .map(
          (age) =>
            '<p><b>Até ' +
            age +
            ' anos</b> · ' +
            material(t, age)
              .situations.map((text, i) => art(material(t, age).situationArt[i]!) + text)
              .join(' ') +
            '</p>',
        )
        .join('') +
      '<a href="#inicio">Voltar aos assuntos</a></section>'
    )
  })
  .join('')
writeFileSync(
  process.argv[2] ?? 'revisao-familia.html',
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Revisão · Criar um jogo</title><style>body{font:17px/1.55 Nunito,system-ui,sans-serif;max-width:1100px;margin:auto;padding:24px;background:#eef3fb;color:#10254d}section{background:white;border-radius:22px;padding:25px;margin:24px 0;break-before:page}h2{margin:0;font-size:32px}h3,a{color:#075ac7}div{display:flex;gap:8px;flex-wrap:wrap}article,figure{background:#f0f6ff;border-radius:14px;padding:12px;margin:0}article{flex:1 1 250px}figure{text-align:center;font-size:15px}.scene{float:right;width:16%;position:relative;aspect-ratio:390/640;overflow:hidden;border-radius:16px}svg{max-width:100%}summary{cursor:pointer;padding:12px}a{display:inline-block;padding:6px}</style><body><h1 id="inicio">Criar um jogo · 85 assuntos</h1>' +
    themes.map((t) => '<a href="#' + t.key + '">' + t.name + '</a>').join('') +
    section +
    '<h2>Desenhos</h2><div>' +
    Object.keys(drawings).map(art).join('') +
    '</div></body></html>',
)
