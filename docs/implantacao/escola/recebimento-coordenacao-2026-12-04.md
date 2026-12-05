# Recebimento da frente Jornada compartilhada e Escola

Repasse da direção em 04/12/2026, conferido pela coordenação nos históricos Git e nos documentos
da frente. Este registro não concede aceite a nenhum lote e não substitui a
[especificação da Jornada](../admin-melhoria/jornada-compartilhada.md) nem o
[plano da frente](README.md).

## Estado recebido

Nesta frente, somente a Jornada compartilhada teve implementação. Os módulos do Escola
E1–E6, G, A1–A3, K e F ainda não começaram. Isso não descreve o avanço das outras frentes
do Família ou do Admin.

| Lote | Estado | Evidência ou limite |
| --- | --- | --- |
| 0 | Publicado, sem aceite | Preparação, documento e reserva da frente. |
| J1 | Publicado, sem aceite | Equivalências das cópias adultas com os cursos canônicos, somente com prova. |
| J2, expansão | Publicado, sem aceite | Tipo do sujeito nos fatos; ainda não significa remoção das chaves antigas. |
| J3 | Publicado, sem aceite | Fonte curricular única; consumo adulto ainda traduzido pelas cópias. |
| J4a | Publicado, sem aceite | Origem e destino de cursos. |
| J4b | Publicado, sem aceite | App atestado pelo Auth e vínculo de equipe exigido para login Escola. Não entrega o app Escola. |
| J2b-1 | Publicado, aguardando implantação e conferência | Chaves novas ao lado das antigas; gravadores já usam o alvo novo. |
| J2b-2a | Somente local, sem aceite nem liberação para envio | `a66023ddd`; Members 0254/0255; contrato das chaves dos fatos por sujeito. |
| J2b-2b | Somente local, sem aceite nem liberação para envio | `47d8b0adf`; Members 0256/0257; XP e recados separados pelo público. |
| J4c, passos 1/3/4 | Somente local e parcial, sem aceite | `3485fb5f2`, `d377af7bd`, `02e3e7b59`, `070c70dd2`, `32fcc262f`. Restam consumidores e rascunhos. |
| J2b-3 | Bloqueado pelo redesenho da classificação do histórico | Trabalho preservado em `D:/sz-escola-patches/`; não integrar a troca do vínculo isoladamente. |
| J5 | Pendente | Conversão qualificada do histórico adulto das cópias para o canônico. |
| J6 | Pendente | Um editor da Jornada no Admin, com as prévias. |
| J7 | Pendente | Kids e Família consumindo os mesmos cursos e leitores qualificados. |
| J8 | Pendente | Operação, provas reais, revisão e entrega para aceite da Jornada. |
| E1–E6, G, A1–A3, K, F | Não iniciados | Serviço escolar/Auth; Escolas no Admin; app Escola; integrações Kids e Família. |
| Revisão final da frente | Pendente | Conferência completa e entrega; não é suprida pela presença de commits na staging. |

Os commits locais foram conferidos em `D:/sz-escola-20261204`, HEAD `32fcc262f`, sem alterações
locais naquele momento. A coordenação não alterou nem integrou esses commits neste recebimento.
Os números de migrations locais precisam ser novamente conferidos contra o journal remoto antes
de cada envio; nenhuma migration publicada pode ser reescrita.

Na numeração vigente desta frente, **J5 é histórico, J6 é autoria no Admin e J7 é consumo**.
Registros anteriores da coordenação que chamavam a autoria de J5 devem ser lidos pelo objeto da
entrega, não usados para concluir que ela já existe.

## Sequência de integração

1. Preservar a execução ativa do CI/deploy que contém J2b-1. Confirmar a conclusão da implantação,
   o SHA efetivamente rodando no Members e as migrations aplicadas. CI aprovado e branch remota
   atualizada, sozinhos, não comprovam a versão em execução.
2. Revisar J2b-2a na composição atual, inclusive compatibilidade com a versão implantada,
   migrations, exclusão por tipo, restauração de entregas e provas de colisão dos fatos. Só
   publicar depois de J2b-1 confirmado; só liberar o próximo contrato depois da implantação
   deste lote e de sua conferência.
3. Repetir o processo para J2b-2b: revisão, publicação, implantação e provas de isolamento de XP
   e recados, preservando o estágio anterior em execução antes do contrato seguinte.
4. Revisar separadamente os passos locais da J4c, sem tratá-los como autorização completa ou
   consumo entregue. Revalidar as dependências e o limite de vínculo antes de qualquer envio.
   Abertura geral da Jornada compartilhada depende do encerramento das lacunas e dos aceites
   da especificação, inclusive J2b-3. A preparação local pode prosseguir sem esse aceite.
5. Resolver o desenho da classificação histórica de J2b-3. Histórico ambíguo deve permanecer
   em revisão; não reatribuir fatos por pagador, guarda atual, título, slug ou público do curso.
   Preservar recibos, proveniência e regras de exclusão antes de admitir dois vínculos.
6. Encerrar os consumidores restantes da J4c e J5–J8; depois avançar E/G/A/K/F conforme o plano,
   conservando a revisão de cada lote e a revisão final da frente.

Até J2b-3, o adulto e o perfil infantil que compartilham o UUID em uma família antiga não podem
estudar a mesma aula da Jornada pelo caminho novo. O bloqueio impede misturar fatos, mas é uma
limitação funcional aberta. Não remover a recusa como atalho, não declarar atendido o teste
obrigatório de UUID igual e não encerrar a Jornada com essa pendência.

Restam na J4c a sessão nos caminhos de entrega da galeria/Pinta, Jornada em execução, recados
em massa e abertura do certificado; os rascunhos adultos de Pinta/Estúdio no canônico dependem
de J7. Não liberar um caminho por ID direto somente porque catálogo ou tela já usam o canônico.

## Qualificação observada neste recebimento

- A coordenação atualizou a staging local por fast-forward até `46c0f613e`. Os avanços posteriores
  a `ca04242aa` incluem outras entregas da frente Família; não integram os lotes locais acima.
- Em `ca04242aa`, os 17 jobs de validação do CI `47377565174` passaram, inclusive o principal
  `145205069843`. O SQL dedicado `47377565184` também passou nos nove serviços.
- O job de implantação `145236338331` passou baseline, autodeploy, CORS, SSH e aplicação da
  configuração, chegando ao rollout. A conclusão e o SHA efetivamente implantado ainda precisam
  ser conferidos. Nenhum lote novo foi liberado com base apenas nesse progresso.
- A rodada ativa deve terminar sem cancelamento por esta coordenação; qualquer falha nova
  exige diagnóstico específico. Não existe necessidade de novos pushes de implementação dos
  lotes dependentes enquanto esse pré-requisito não estiver confirmado.

Os resultados são vinculados ao SHA indicado. Não aprovam automaticamente `46c0f613e`, os
commits locais, a proposta comercial completa, a retirada da comunidade adulta ou produção.
