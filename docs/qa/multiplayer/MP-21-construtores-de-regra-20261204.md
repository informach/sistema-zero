# Construção compartilhada das regras

Data: 04/12/2026. Lote do SDK da MP-21/22 e da integração MP-30 à MP-38. Não houve publicação nem alteração de banco.

## Resultado

O compilador JavaScript e Python delega os 19 construtores de dados ao Core. A análise estática, montagem do artefato, validação completa, mapas de fonte e autoridade permanecem nos mesmos componentes. Não mudou nenhum dos 31 IDs autorais nem o formato das regras.

O construtor preserva os campos de entrada, incluindo `ownerPolicy`, `axes`, `jump` e corpos aninhados. Objetos com `kind` autoral, parâmetros extras em operações vazias e limites de repetição diferentes de quatro são recusados. Operações de apresentação não se tornam efeitos do servidor. Somente o erro tipado de construção é convertido no diagnóstico do compilador; sua localização original é preservada.

## Evidências

[Execução 47282765661](https://github.com/informach/sistema-zero/actions/runs/47282765661), SHA de qualificação `ecc1e3b866a18582642652897202c0e72caab3d7`, concluída com sucesso. A workflow privada de qualificação não entra no produto.

- Core e Estúdio: typechecks completos, em runners separados, sem erros.
- 190 testes passam, um arquivo por processo: construtores 4; compilador 37; JavaScript ida/volta 6, negativas 14, revisão 16 e blocos 48; Python catálogo 37, ida/volta 6, negativas 13, revisão 6 e mapa de fonte 3.
- Compilador com CPython 3.14.2 e kernel WASM qualificado. Os cenários existentes comparam bytes canônicos entre as linguagens; o teste novo conserva exatamente os offsets UTF-16 de um construtor inválido aninhado, com emoji antes da chamada.
- Perfil oficial do studio-runtime conferido sem regeneração.
- Os cinco arquivos de fonte qualificados foram comparados byte a byte, normalizando somente CRLF/LF, com a árvore local antes do commit. Biome limpo nos arquivos alterados.
- Localmente, o compilador também passou nos 37 testes e 112 asserções.

O ciclo inicial dos testes do construtor recusou a ausência do módulo antes da implementação e passou com ela. O teste adicional de localização protege a equivalência da delegação; não é apresentado como uma falha preexistente corrigida.

## Revisão e limites

Não há física, rede, acesso a janela, instalação de global, mutação de catálogo ou concessão de direito no Core novo. O retorno readonly descreve dados; não substitui a validação completa das regras. Os campos desconhecidos continuam presentes para o validador os recusar, sem descarte silencioso.

Esta prova aceita o compartilhamento dos construtores. A fachada autoral, os vínculos do motor, a prévia, o módulo Python fornecido, o servidor e a publicação retida continuam dependências reais. Não aceita integralmente MP-21/22 nem marca MP-30 à MP-38 concluídas.
