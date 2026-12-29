# Fachada autoral e declarações preparadas

Lote do SDK cliente, revisto em 04/12/2026. Não libera a extensão nem conclui a MP-21/22 ou as MP-30 à MP-38.

## Implementação revisada

`createAuthoringSession` recebe uma conexão real já pertencente ao executor, a confirmação inicial da própria participação, regras e uma porta de apresentação do motor. Só `api` é destinado ao programa: consultas e eventos usam a vista confirmada existente; pedidos usam o codec e a ponte existentes. A enumeração captura as até quatro vagas. Início, atualização, portas, nonce, contexto e descarte não aparecem na superfície autoral.

Os 31 nomes estão presentes no nível correspondente, inclusive os aliases snake_case já aceitos pelo compilador. Os 19 construtores de dados delegam ao Core. Declarações em runtime conferem o artefato preparado; não instalam regras nem mudam o kernel. Dados passam pela cópia canônica com limites, sem executar getters ou aceitar listas esparsas.

As primeiras confirmações são assinadas antes das esperas e coalescidas com o orçamento existente. Fechar, abortar ou recusar a preparação revoga o canal e limpa os vínculos. Uma falha na preparação inicialmente deixava a conexão viva: o teste novo reproduziu isso e passou depois de mover a validação para o mesmo escopo de limpeza. Liberação usa o fio v2, preservando a diferença entre descartar documento e sair da sala.

O compilador agora entrega `declarationRules` antes de acrescentar o terreno do Mundo 3D. O SDK confere essa declaração, enquanto canal e kernel continuam usando as regras finais. O dado não é persistido no documento v3 nem é uma licença. Seu digest fica retido pelo compilador no mesmo processo; adulteração invalida `compilationMatchesProject`. O teste novo falhou antes da correção e passou depois. Não se reconstrói a declaração removendo entidades por prefixo.

## Qualificação

- [SHA 91d9a73a](https://github.com/informach/sistema-zero/actions/runs/47310873419): cliente completo com **70 testes e 5.030 asserções**, compilador com **38 testes e 124 asserções**, 55 testes nos sete arquivos da fonte/simulador e perfil canônico de validação, todos aprovados. O compilador usa CPython 3.14.2; os casos que exigem simulação usam o kernel qualificado `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`.
- Nessa mesma rodada, tipos completos de Core e cliente aprovados. O Estúdio apontou uma fixture que declarava o tipo genérico do Core e perdia o novo campo do resultado real. Foi corrigida para `CompileResult`, sem inventar campos ou mudar o código executado.
- [SHA final 0f25a3d0](https://github.com/informach/sistema-zero/actions/runs/47311286570): tipos completos do Estúdio aprovados após esse ajuste. A implementação do cliente e compilador é a mesma da rodada anterior; a única diferença de código é a anotação da fixture.
- Os dez casos novos de fachada/regras passaram também localmente. Conferem os nomes, aliases, início único, consulta confirmada, ACK anterior à atualização, eventos, controles delegados, orçamento, declarações divergentes e limpeza. Os casos positivos de estado e transporte usam kernel e MessageChannel reais.
- Biome e `git diff --check` limpos no lote. Não foi necessário regenerar o perfil.

## Limites e próximos consumidores

A prova dos três vínculos de apresentação é unitária e verifica delegação. Ainda falta implementar esses vínculos nas APIs oficiais de cada motor, com referências e geração reais. O bootstrap da prévia efetiva ainda deve preparar o SDK antes do código autoral. O runtime que avisa indisponibilidade permanece ativo nos caminhos sem essa integração, sem fallback permissivo.

O módulo Python e sua fila no interpretador, publicação, revisão retida, servidor, admissão, reconexão, corte de direitos e aceites online permanecem nos gates do plano. Os 36 testes de janela nos três navegadores qualificaram a ponte no lote anterior; não são apresentados como teste da fachada dentro da prévia efetiva. Nenhum banco compartilhado, catálogo ou ambiente foi alterado.
