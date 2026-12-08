import { EmptyCard, ErrorCard, PageHead } from '../escola-ui'
import { AtribuirForm, type AtribuirFormProps } from './atribuir-form'

/**
 * P5 Atribuir atividade: a moldura (o cabeçalho e os estados sem conteúdo ou sem turma) em volta do
 * formulário. A atividade aparece para cada aluno no Kids, em Atividades, com a marca da escola.
 */
export type AtribuirData =
  | { state: 'escolher' }
  | { state: 'sem-conteudo' }
  | { state: 'erro' }
  | { state: 'sem-turma'; library: boolean }
  | ({ state: 'pronto' } & AtribuirFormProps)

const SUBTITLE =
  'A atividade aparece para cada aluno no Kids, em Atividades, com a marca da escola e o seu nome.'

export function AtribuirView({ data }: { data: AtribuirData }) {
  return (
    <>
      <PageHead
        crumb={{ href: '/atividades', label: 'Atividades' }}
        title="Atribuir atividade"
        subtitle={SUBTITLE}
      />
      {data.state === 'pronto' ? (
        <AtribuirForm {...data} />
      ) : data.state === 'erro' ? (
        <ErrorCard title="A atividade não carregou agora." />
      ) : data.state === 'sem-turma' ? (
        <EmptyCard
          title={
            data.library
              ? 'Nenhuma das suas turmas tem a Biblioteca Escolar'
              : 'Você ainda não tem turma para atribuir'
          }
          text={
            data.library
              ? 'Turma sem biblioteca atribui só as aulas dos cursos. Escolha uma aula nas Trilhas.'
              : 'A gestão ou a coordenação da escola escolhe quem dá aula em cada turma.'
          }
          action={
            <a className="escola-btn" href="/trilhas">
              Ir para as Trilhas
            </a>
          }
        />
      ) : (
        <EmptyCard
          title={
            data.state === 'sem-conteudo'
              ? 'Não encontramos esta aula ou atividade'
              : 'Escolha o que a turma vai fazer'
          }
          text={
            data.state === 'sem-conteudo'
              ? 'Ela pode ter saído do ar. Escolha outra nas Trilhas ou na Biblioteca Escolar.'
              : 'Escolha uma aula nas Trilhas ou uma atividade da Biblioteca Escolar e toque em Atribuir.'
          }
          action={
            <div className="escola-wrap">
              <a className="escola-btn" href="/trilhas">
                Escolher nas Trilhas
              </a>
              <a className="escola-btn2" href="/atividades">
                Escolher na biblioteca
              </a>
            </div>
          }
        />
      )}
    </>
  )
}
