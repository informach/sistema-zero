# Jardim Secreto — revisão e publicação das artes

Pedido: publicar em produção o regador e as flores refeitos no ediSVG, incluindo
experiência, projetos inicial/final, exemplos, PDF e animação do módulo.

## Fonte e limites

- Autoria local: `02ee35c68c6f801563f314aa2ccf225a5944ea3e` e `232d43551be5da07cc417fb88a1bdff2fa7ab492`.
- Base produtiva preservada: `d022acfa0ce4a9a12477b763afe7045b36cafea4`.
- Os arquivos incorporados da Aula 1 usam as mesmas três artes novas. Os exemplos
  2D recebem identidades na revisão 1; as identidades anteriores são imutáveis.
- A Aula 2, os projetos e os modelos 3D são preservados.
- Os quizzes antigos `jardim-height`, `jardim-memory` e `jardim-view` não aparecem
  nos manifestos atuais. Foram retirados da autoria na limpeza anterior. A cópia
  local `jardim-quiz.generated.ts` não justifica reabrir essas cenas em produção.
- O manifesto global de animações recebe somente o artefato Jardim; os outros
  cursos conservam seus registros produtivos. A receita e a fonte editável do
  módulo acompanham a exportação, com hashes de integridade.
- O conteúdo-fonte do caderno acompanha o PDF: o arquivo local já refletia a
  missão vigente, e a cópia em main ainda tinha instruções e quiz anteriores.
- Vídeos finais existentes são conservados. A regravação da Aula 1 com as artes
  novas é uma entrega editorial posterior, já registrada na autoria.

## Conferências e operação

A revisão encontrou uma regressão real no objetivo de florescer: o trecho final
dos SVGs codificados passou a ser compartilhado pelas duas flores. O projeto
correto foi reprovado no navegador remoto; uma regressão mínima confirmou
13 testes aprovados e 1 falha antes da correção. O critério agora lê
`flor.imageName`, identidade semântica já fornecida pelo motor produtivo, e os
oito critérios incorporados ao manifesto foram atualizados. Não foi ampliado
nenhum limite do executor. Projetos guardados com as artes anteriores conservam
os mesmos nomes de imagem e recebem uma prova de continuidade separada.

Em 02/12, a leitura remota inicial confirmou o PDF novo no Kids de staging e o
PDF anterior no Kids de produção. Os dois ambientes têm duas aulas publicadas,
dez vídeos finais e 41 blocos. Foram guardadas cópias dos documentos, rascunhos,
IDs de vídeo e metadados dos quatro contextos antes de qualquer atualização.

As prévias duráveis de cópia ao adulto de staging e promoção ao Kids de produção
mantêm um módulo e duas aulas, sem arquivar aulas ou módulos.

A qualificação dirigida executa testes dos projetos e da missão, prova de
integridade da animação, jogo 2D real, controle negativo sem memória, regressão
3D e renderização do PDF exato. Testes e navegadores rodam no GitHub. Localmente
somente inspeção, Git, edição e chamadas operacionais remotas.

Estado: candidata em revisão; publicação ainda não concluída. Evidências e
recibos serão acrescentados após a qualificação e a conferência remota final.
