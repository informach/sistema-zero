# Fachada autoral do SDK, MP-21/22

Este lote executa a parte de fachada dos planos de consultas e ponte já aprovados. A prévia, o módulo Python e a admissão online conservam seus gates próprios.

## Contrato

- O executor recebe uma `SandboxBridge` real, regras aprovadas, contexto e confirmação inicial da própria participação. Só a API pedagógica chega ao programa; portas, contexto, hashes e métodos de atualização ficam com o executor.
- Consultas e cinco eventos delegam à vista confirmada existente. Os nomes camelCase e snake_case já aceitos pelo compilador continuam equivalentes. O início é explícito depois de registrar os callbacks.
- Pedidos delegam à capacidade real e retornam encaminhamento, nunca vitória. Valores e ação passam pelo codec existente antes do envio. Enumeração captura até quatro vagas confirmadas.
- Vínculo, controles e câmera exigem uma porta de apresentação fornecida pelo motor. Essa porta só trabalha com referências locais com geração; o SDK não inventa moldes, dono, física ou aparência. A integração exige a implementação real da porta.
- Os 19 construtores de regras usam Core. Declarações em runtime apenas conferem os dados contra o artefato aprovado, sem atualizar o kernel. Configuração e declarações divergentes são recusadas. Não executar código autoral para montar regras no servidor.
- O compilador também fornece `declarationRules`, capturado antes de o motor acrescentar o terreno aprovado. O SDK confere a declaração contra esses dados, enquanto o canal e o kernel usam as regras finais. Não remover entidades por prefixo para tentar reconstruir a fonte, nem aceitar regras alternativas para o transporte. Esse dado derivado não muda o formato v3; adulterá-lo invalida a conferência da compilação retida no mesmo processo.
- Durante a abertura assíncrona, reter um único estado coalescido, limitado pelo contrato canônico, e assinar antes da primeira espera. Reentrância, abort, fechamento e falha limpam callbacks e canal. Não expor `start`, `dispose` ou `accept` no objeto autoral.
- O fio v2 libera o documento sem retirar a vaga. Só a saída explícita envia `leave`. Importar o pacote não cria sala nem inicia conexão.

## Implementação e revisão

- [x] Construir a fachada de regras e provar declarações equivalentes e divergentes, getters, orçamento e entradas que não mudam depois da captura.
- [x] Construir a sessão sobre a vista e a ponte existentes, com os nomes do codec e porta de apresentação obrigatória.
- [x] Provar consultas, eventos, pedido encaminhado antes do resultado, cancelamento durante abertura, coalescimento, descarte e identidade com kernel e MessageChannel reais.
- [x] Conferir os 31 nomes e os aliases sem acrescentar autoridade à capacidade. Rodar cliente completo, tipos e formatação; revisar antes de integrar ao executor.
- [ ] Ligar às APIs reais dos motores e ao bootstrap que prepara o documento antes do código autoral. Qualificar a prévia nos três navegadores; não substituir esse aceite por provas isoladas da fachada.

O lote não libera o catálogo, não modifica compras ou direitos e não encerra as MP-30 à MP-38.

Evidências e limites do lote: [revisão da fachada](../../qa/multiplayer/MP-21-fachada-autoral-20261204.md).
