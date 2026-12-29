# Revisão da primeira âncora de geração — P1-02

Estado: falha reproduzida em PostgreSQL descartável; correção em qualificação.
Nenhum cliente, ambiente remoto ou carteira real foi alterado.

## Falha confirmada

Um cadastro adulto atual, sem âncora222, possuía carteira e grants antigos sem
comprovação de geração. G3 e avatar recusavam corretamente esse histórico. Uma
reserva FREE, autorizada pela licença V1 atual, criava a âncora compartilhada.
Depois disso G3 devolvia777 XP e o avatar expunha333 moedas do histórico anterior.
Licença atual comprova acesso ao produto; ela não comprova a origem dessa carteira.

O percurso passou pelas aplicações, leitores e stores reais. A identidade Auth foi
um frame nominal de fixture, declarado como tal; não é aceite de integração Auth.
Evidência RED0/1: `.tmp/cross-domain-generation-anchor-red.log`.

## Correção em revisão

`qualifyCreationSubjectGeneration` deve ler e conferir a âncora antes de escrever.
Na ausência dela, tanto leitura quanto escrita recusam histórico não classificado
dos domínios que usam essa geração. Somente um sujeito sem esse histórico pode
receber a primeira âncora pelo produtor atual, sob as travas existentes. Um reader
nunca insere âncora. A materialização V2 reutiliza a mesma verificação e conserva
sua recusa adicional de registry antigo. Namespace adulto e infantil são distintos,
inclusive quando os UUIDs coincidem. Nenhuma atribuição por data, papel ou conta
pagadora é permitida.

O teste de regressão exige que a reserva FREE seja recusada **antes** da inserção,
que o writer direto também recuse, que a carteira antiga permaneça intacta e que
sujeitos novos limpos continuem funcionando. Classificação explícita do histórico
existente continua necessária; a recusa não equivale a uma migração desse histórico.

## Gate do corte conjunto

A checagem inicial não impede um writer legado que desrespeite as travas de criar
histórico depois do commit. Esses writers precisam ser retirados ou qualificados
no mesmo corte. Os primeiros efeitos adultos de aprendizagem também precisam
estabelecer a geração factual antes de gravar XP/estado; um GET posterior não pode
adotar esse estado. Relatórios, ranking e persona não podem usar a existência de222
como substituto da classificação dos fatos anteriores ao corte.

O resultado GREEN, os callers afetados e o SHA remoto serão registrados na
coordenação após a qualificação. Este documento não concede aceite nem libera
venda, guardas positivas comerciais ou implantação do conjunto incompleto.
