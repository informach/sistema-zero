import { tela } from './base.mjs'
import { curso } from './comum.mjs'

tela(
  'Curso',
  'A página do curso',
  1440,
  curso(3),
  'As três ficam na página do curso, acima das aulas, do mesmo jeito que no curso da Helena.\nCada uma abre quando a pessoa conclui a aula que ensina aquilo, e depois não fecha mais. Aqui, a pessoa já fez três aulas.',
)
tela('CursoT', 'No tablet', 768, curso(3))
tela(
  'CursoC',
  'No celular',
  390,
  curso(3),
  'Se ainda falta o nome ou a idade do filho, a ferramenta pergunta antes de abrir, igual às do outro curso.',
)
