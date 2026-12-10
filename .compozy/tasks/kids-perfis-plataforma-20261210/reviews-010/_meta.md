---
provider: manual
pr:
round: 10
created_at: 2026-12-10T19:12:04Z
---

## Summary
- Total: 1
- Resolved: 1
- Unresolved: 0

## Escopo

Rechecagem dirigida da fronteira content_preview/study do Início, motivada pela falha de CI na fixture native-course-collection. Inclui leitor puro, wrapper SSR, página Home e dependências course-view/contratos. O explorador obrigatório confirmou o comportamento anterior e atual e a ressalva do chrome. Sem alteração de fontes de produto pelo revisor.

## Revalidação

Correção de causa conferida no leitor e na página: seleção prévia de modo, uma única consulta da coleção, indisponibilidade neutra sem inferir estudo e fontes de estudo paralelas depois da confirmação. Verificação independente: HomeData/HomeModel/HomeEntry/SSR23/80 aprovados; Biome5arquivos e gitdiffcheck. Tipos e CI global seguem na frente principal.

Fixtures adicionais de integração conferidas sem novos achados: Arquipélago espera o creatorBand produzido pela rota real; PensaClient observa as duas superfícies e testa quadros por padrão/planejador explícito; Pensa com IA desligada continua manual com aiAllowed=false e preserva somente-leitura de suporte. Fontes publicadas correspondentes foram relidas. Testes dirigidos adicionais8/21 aprovados. Nenhum novo issue ou mudança de produto por causa de fixture obsoleta.
