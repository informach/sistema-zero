# MP-13: armazenamento dos períodos

Checkpoint do item 3 de persistência, em 01/12/2026. As migrations 0197/0198 acrescentam definições compartilhadas e períodos indexados. Drizzle gerou o schema, o SQL e os snapshots; somente a migration customizada contém os triggers de proteção. Nenhuma migration anterior foi modificada. O ensaio agora confere 199 migrations de Members.

O armazenamento prepara e limita o lote antes de escrever, elimina definições repetidas e adquire os locks por hash ordenado. Cada definição nasce aberta, recebe seus períodos em lotes de 256 e só então é selada. O banco reconstrói o corpo canônico, verifica o SHA-256 no namespace original e confere quantidade e ausência de sobreposição. Após o selamento, não aceita atualização, exclusão ou novos períodos. Uma constraint deferida impede o commit de um cabeçalho incompleto. A checagem do conjunto ocorre uma vez no selamento, sem varredura quadrática por período.

Limites: 4.096 períodos e 512 KiB por definição; 260 referências e 4 MiB de definições únicas por lote. Exceder capacidade recusa o conjunto antes da primeira escrita. Uma definição incerta continua separada de um zero conhecido. A definição não contém titular nem contrato e, sozinha, não fornece permissão.

Verificação: 11 testes SQL novos passaram, zero falhas, 53 verificações. A execução conjunta com a matriz financeira existente passou em 71 testes, zero falhas, 349 verificações em dois arquivos. Uma execução adicional com a primeira concessão financeira passou em 19 testes, zero falhas, 92 verificações. Tipos completos de Members e dos testes de Multiplayer, Biome e `git diff --check` passaram. Dois executores reais compartilharam as definições em ordem inversa de entrada sem duplicação nem deadlock. O ensaio com 4.096 períodos selou em 343 ms e a consulta usou índice; é uma medida local, sem promessa de latência em produção.

Revisão também cobriu falha depois do selamento com rollback total, inserção já selada, corpo/hash adulterados, períodos faltantes, sobreposição, fim aberto antes de outro período, excesso de lote e preservação do instante original no replay.

As cabeças e o histórico por matrícula, os vínculos financeiros/administrativos e os leitores efetivos ainda precisam ser implementados. O item 3 e MP-13 permanecem abertos. Não houve deploy, efeito em banco real ou ativação do evento público.
