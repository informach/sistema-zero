# Sessão própria atual na execução das aulas

Unidade da P1-02. Curso/coleção já usam OwnRegular/OwnParent atuais, mas a
execução da aula ainda pode derivar a conta diretamente dos cabeçalhos. Isso
não prova que a sessão parental continua válida nem conserva seu JWT no SQL.

1. Encaminhar SID parental/regular e vencimento original pelos dois adaptadores
   HTTP existentes, unificando construção do request. Não transformar parent em
   Study e não mudar titular comercial pelo responsável que navega.
2. LearningLessonAuthorization exige LearningOwnIdentityService real antes do
   acesso/efeito. Papel da equipe vem da sessão atual; cliente/JWT não concede
   prévia. Conta própria só estuda cursos adultos ou para pais; curso infantil
   continua exigindo Study. Prévia de equipe mantém a autoridade de conteúdo.
3. Composição injeta produtores Auth atuais já existentes. Transportes S2S
   preservam SID/JWT originais; não criar sessão, matrícula ou projeto fictício.
4. Janela original limita curso, SQL e devolução. Teste Auth+Members deve provar
   aula parental antes/depois de revogar o refresh, sem renovar token; estudo
   adulto após revogação/rebaixamento e equipe falsa também não escrevem.
5. Atualizar fixtures declaradas e regressões infantis sem fonte adulta simulada
   no caminho de Study. Integrar com consumidores/criações no mesmo corte.

Sem novo produto, DDL, alteração de preço, operação real ou mudança em produção.
