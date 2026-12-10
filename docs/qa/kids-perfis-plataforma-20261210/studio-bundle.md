# Carga inicial da listagem do Estúdio

## Medida anterior

Árvorec31ccac6be; execução remota48638266417, mesmo teste canônico `initialBundleBudget.test.ts`, Bun1.3.11, Viteprodução. Artefato `kids-platform-studio-bundle-c31ccac6be62af179fa827278cc86ce41c40d653`, arquivo `bundle-profile.json`.

- Inicial:445640bytes crus,137335gzip,2arquivos.
- Limites existentes:380000crus,120000gzip,10arquivos; testeFAIL.
- Chunk principal:128módulos, incluindo22módulosZod4.3.6, schemas de identidade e faixas do Core.
- Caminho causal: `LandingApp → initialQuery → AgeBandSchema.safeParse`. A frente dos editores acrescentou o parâmetro de demonstração `?faixa`; ele trouxe validação de transporte à entrada da lista.

## Alteração única

`initialQuery` confere a chave própria do catálogo publicado `STUDIO_ESSENTIAL_PACKAGES`, já usado porLandingApp. `AgeBand` passa a importação somente de tipo. Preserva as mesmas sete chaves; desconhecido, nulo, caixa diferente, espaços e nomes de propriedades herdadas continuam recusados. Não muda validação de documentos, Auth, direitos, conteúdo pedagógico ou instalação de extensões.

Oportunidade: impacto4, confiança5 pelo grafo medido, esforço1; escore20. Uma única dependência de runtime retirada. Não se alterou orçamento, timeout ou divisão de chunks para fazer o teste passar.

Prova de equivalência dirigida:1018entradas comparadas com o schema anterior;0divergências. Recibo SHA256 da matriz `[entrada,resultado]`: `7cfc026c0e621784d2f9561fc8ab7f1eedd6671ed8c08d831af0edb0fbadda21`. Ordenação e escolha de parâmetro preservadas (`URLSearchParams.get`); sem sorteio ou cálculo de ponto flutuante. Esse recibo não é hash do bundle.

## Verificação posterior

Pendente de perfil remoto na árvore corrigida. O teste também confere as cargas do editor e dos três modos, preservando os mesmos limites. Não executar build pesado localmente. Rollback é reverter somente a alteração deinitialQuery; isso restaura a regressão de bytes, sem tocar documentos ou trabalhos salvos.
