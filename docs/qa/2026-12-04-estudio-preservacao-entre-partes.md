# Preservação do projeto do Estúdio entre as partes da aula

Estado: correção em qualificação; implantação em produção pendente.

## Problema e evidência

Foi relatado desaparecimento dos blocos ao avançar da revisão para a última parte de A Ilha do
Farol. A consulta de produção confirmou uma entrega completa com 112 blocos e um rascunho posterior
com programa vazio. A entrega, o rascunho e os metadados foram preservados privadamente antes de
qualquer reparo. Nenhum dado do aluno foi incluído nos testes ou neste documento.

O servidor continuava devolvendo o projeto inicial, a entrega e o projeto da aula anterior completos.
Os testes básicos de navegação e largura não reproduziram a perda. A reprodução determinística
encontrou um escritor atrasado: o callback de pós-carga do Blockly sobrevivia ao efeito que o criou.
Se o canvas era descartado antes desse callback, ele serializava um workspace vazio e regenerava
IR e arquivos sobre o projeto ainda aberto. O descarte do canvas ocorre também quando o layout do
Estúdio muda; ocultar e mostrar o editor entre partes exige cobertura desse ciclo.

Essa reprodução prova o defeito de ciclo de vida, mas não é um registro dos eventos internos da
aba original. A confirmação do caso relatado exige também conferir a recuperação e o percurso
publicado da aula.

## Correção

O callback de `BlocklyPanel` verifica o cancelamento do próprio efeito antes de ler o canvas ou
regenerar o projeto. A tarefa de um canvas descartado deixa de ter autoridade sobre o documento
aberto. Não muda o formato do projeto, o salvamento legítimo de um programa vazio ou as permissões.

O teste permanente usa o editor e o Blockly reais. Controla somente o instante da transição do
host, registra se houve leitura de um canvas descartado e confere código, IR e blocos. Entra na
suíte `community-kids/e2e-lesson-layout`, já obrigatória no CI, junto das verificações anteriores
de layout e preservação do editor.

## Evidências remotas e critérios de conclusão

- Reprodução anterior à correção: [47322234724](https://github.com/informach/sistema-zero/actions/runs/47322234724),
  sete cenários aprovados e um reprovado: programa com uma instrução virou programa vazio após
  serialização de canvas descartado.
- Correção isolada: [47323138214](https://github.com/informach/sistema-zero/actions/runs/47323138214),
  nove cenários aprovados, incluindo a troca de layout durante a carga, o salvamento oculto em
  quatro momentos, a navegação até a parte final e o projeto 3D oficial.
- Pendente: qualificar os testes permanentes e o CI completo da candidata exata; integrar o código
  em staging; implantar os consumidores necessários; conferir os artefatos e o percurso publicado.
- Pendente: confirmar a recuperação no perfil afetado. A entrega completa continua preservada;
  uma cópia portátil privada foi preparada. A ação existente “Trazer o que eu enviei” pode recuperar
  a entrega no editor. Não tratar a existência da cópia como recuperação já realizada na conta.

Todas as compilações e suítes desta investigação rodam no GitHub. Localmente foram feitas edição,
consultas limitadas, cópias pequenas e conferência de formatação. A promoção dos vídeos de Moedas
no caminho aguarda a resolução deste incidente prioritário.

A regra de regressão para toda promoção foi registrada em `docs/ambientes-e-fluxo.md` e vinculada
no `CLAUDE.md` raiz: verificar funcionalidades existentes, preservar dados e trabalho de outras
frentes, qualificar o SHA exato e conferir o resultado após a implantação.
