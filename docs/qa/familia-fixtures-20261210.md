# Preparação SQL e origem do estudo da equipe

F36: a rodada SQL66c38e falhou num `beforeEach` de5s e deixou gravações pendentes interferirem no caso seguinte. A reprodução mínima66fa37/48682401841/job149636365993 interrompeu a preparação depois das inserções e mostrou as duas escolas anteriores ausentes. A correção torna TRUNCATE, criação e dados escolares uma única transação, conservando repositórios/papéis reais por savepoints. Referências só mudam após commit. O preparo completo tem orçamento próprio30s; os prazos e verificações dos casos permanecem iguais.

GREEN4e155b/48682939134/job149638230293:77testes de banco nos dois arquivos, zero falhas,22,84s; a regressão de rollback passou354ms. Typecheck institucional passou no mesmo job. A duração é uma amostra, não prova de redução sustentada de latência.

F37: o novo teste que representava estudo no Família enviava `x-consumer-id=admin-bff`, pedindo corretamente prévia editorial. O RED66fa37/48682401841/job149636366612 confirmou essa resposta e a expectativa incorreta de `study`. A fixture agora usa `member-shell`, como o BFF; a parte de prévia mantém explicitamente `admin-bff`. A regra produtiva de autorização não mudou.

GREEN4e155b/48682939134/job149638230759:10cenários do arquivo de cursos com Auth e Members reais, zero falhas,16,21s; o caso da equipe passou36ms. Os bancos eram descartáveis e nenhuma sessão de staging foi fabricada. O workflow temporário foi retirado após guardar as provas.
