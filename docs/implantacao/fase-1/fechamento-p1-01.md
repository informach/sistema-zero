# P1-01 — concluída e revisada

Entrega: baseline, contratos e decisões de transição. Esta é uma etapa de artefatos e ensaio de referência, conforme a saída operacional do plano; não cria uma funcionalidade nem libera a oferta familiar.

## Entregas verificadas

- Staging inicial corrigida `9466bba59773c1fd8ef8bdf15421e54308227acf` preservada como origem da execução; adaptação ao levantamento dos lotes 1–19 registrada, sem repetir o probe antigo que negava inspeção da staging.
- Main `6e5a593af4a261255d79e1c88db2d4745a4dda9b` consultada e novamente confirmada antes do fechamento. Comparação histórica `7fe→f452`: 27 alterações classificadas. Comparação `f452→6e`: 36 alterações classificadas. São 61 caminhos distintos; cada intervalo mantém sua proveniência. Integração do código correspondente está atribuída às etapas donas, sem misturar entregas de outras frentes à fase 1.
- Contratos/plano/levantamento/preços/diretrizes visuais com hashes. O [registro de runtime](contratos-runtime.md) identifica produtores, consumidores, autoridade, versão, erros e retomada. Busca de imports não encontrou uso do contrato documental nos aplicativos.
- Inventário produtivo em READ ONLY: ofertas, compras, assinaturas, direitos e compradores adultos fotografados sem identificadores pessoais. Preservar os direitos efetivos, inclusive acesso adulto até maio/2027; retirada da área de aluno adulto continua na fase 2 e não remove os responsáveis.
- [Recursos sem uso](inventario-recursos.json): 18 tabelas live vazias; Arquipélago com registros de teste confirmados pela direção; Python sem ocorrência explícita nas 63 entregas SQL e nos 56 manifests principais lidos. Os 16 manifests não classificados permanecem protegidos como dados compartilhados; não se declara inspeção de todo armazenamento pessoal. Não criar adaptadores legados artificiais nesses recursos, nem apagar infraestrutura/arquivos de funcionalidades em uso.
- [Catálogo visual](catalogo-visual.md): 22 fontes da main com hash, tokens e componentes por espaço, fontes/ícones, shells e estados. Quinze capturas versionadas em cinco larguras, sem overflow, imagens incompletas ou erro de página; todas inspecionadas. A referência original da direção continua documentada, sem alegar releitura do arquivo ausente em Downloads.

## Provas e revisão

`bun test tests/proposta/p1-01.test.ts packages/core/tests/family-platform-contracts.test.ts`: **14 testes, 70 asserções, zero falhas**. O verificador lê os blobs reais em lote, confere ambos os intervalos de main, hashes documentais/visuais, inventários, imports das fixtures e integridade das 15 imagens. Não usa booleans fixos para fingir inspeção e não consulta nem escreve produção ao testar.

Prova de navegador no GitHub: [46383907252](https://github.com/informach/sistema-zero/actions/runs/46383907252), commit de captura `2ecb0e82bd0ed98a2d7390029652bfdf7cf7fd78`, fonte main congelada. O CI anterior [46383261555](https://github.com/informach/sistema-zero/actions/runs/46383261555) falhou corretamente pelo import de ChildLimits, exclusivo da staging. [Achado004/001](../../../.compozy/tasks/fase1-familias/reviews-004/issue_001.md) corrigido usando ChildCard/AddChildCard reais da main e validação dos imports. Revisão independente do delta e de três capturas: sem impedimento material para fechar esta etapa neste escopo.

Biome focado e diff de whitespace aprovados. Tipos dos 14 pacotes no commit dos contratos `8baf1387`: [46379781927](https://github.com/informach/sistema-zero/actions/runs/46379781927), aprovados. A etapa documental não requer mutação produtiva nem implantação de telas. Não apresentar esse resultado como CI global dos fluxos futuros ou homologação da oferta inteira.

## Limites explícitos e próxima etapa

Não houve alteração de UI produtiva nesta tarefa. A inspeção técnica da referência não substitui aprovação humana de novos fluxos, ensaio em tablet físico, revisão de conteúdo/preço/fiscal ou gate F1. V01–V12 continuam vinculados às etapas de interface e à liberação correspondente; nenhum desses aceites futuros foi marcado como aprovado por antecipação.

Próxima etapa ativa: **P1-02 — família durável, responsáveis e admissão por fonte**. As demais entregas parciais ficam preservadas; não iniciar novas frentes enquanto P1-02 estiver aberta. A oferta permanece fechada e o full review integrado continua obrigatório ao fim da fase inteira.
