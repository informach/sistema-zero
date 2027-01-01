# Molda Cenários • etapas 01 a 03

## Referência para homologação

Base dc7d747f7f de staging. O inventário em `packages/arquipelago/tests/__snapshots__/missoes-ilhas.test.ts.snap` registra o atlas das 33 áreas e a identidade, ilha, ponto e ação dos 53 objetivos para cada uma das sete faixas no início da partida. Os cenários de progressão continuam em `missoes-ilhas.test.ts`. Revisar a diferença de cada vínculo antes de aceitar mudanças na referência. A posição de uma área é uma referência de mapa, não o volume de uso.

No Estúdio, comparar o contrato real de cena em `src/core/scene3d` e os arquivos baixáveis com `src/export/__tests__/scene3dExport.test.ts`. Medir IDs, bytes dos recursos, ordem de carregamento e preservação dos canais no clássico e Pro. As medições de compilação locais não atestam FPS nem paridade da física. Este lote não altera o loop da Aventura.

## Destinos e migração

O servidor libera o espaço oficial somente para admin e superadmin ativos na própria conta, sem suporte ou perfil. Os arquivos da conta, da equipe e do projeto oficial têm espaços distintos. A lista do Estúdio não oferece o espaço oficial. A leitura de jogo segue sua autorização própria.

Aplicar 0361 antes de habilitar o código novo. A migração conserva IDs e endereços. Se já houver publicações ou propriedades oficiais no espaço compartilhado, inclusive no histórico, esse espaço inteiro passa a oficial para preservar os recursos deduplicados. Um novo espaço de equipe é criado sob demanda. Conferir acervos mistos com a administração antes de devolver material genérico à equipe. Não reclassificar como comum um ambiente que recebeu conteúdo oficial. Em reversão, preservar a segregação dos dados. A carga das ilhas ativas e a publicação direta na Aventura são etapas posteriores.

## Contrato do documento

O v3 é o plano. O formato de cena continua na versão 2, com leitura de v1 mediante catálogo. No painel Jogo, selecione um marcador e configure o objetivo. A chave opcional `molda.regra.v1` nas propriedades aceita `chegar` ou `usar`. Ausência indica marcador sem objetivo. O ID acompanha o marcador na edição e na compilação. `abrirProjeto` e `salvarProjeto` tratam o documento editável. `lerRegras(cena.marcadores).atende(id,evento)` consulta a regra sem efeitos colaterais. A validação de proximidade e o envio de eventos são responsabilidade do jogo. Nenhuma recompensa ou progressão é criada por este leitor.

## Referência interna anterior

### Jogar no `/macro` o que foi publicado

O jogo integrado ainda não lê cenários publicados: o mundo V2 e as publicações só existem no
`/macro`, o playground local do Arquipélago. Para andar com o personagem de verdade (Rapier) no
que está no ar numa ilha:

```
MOLDA_CENARIOS_APP=... MOLDA_CENARIOS_GATEWAY=... MOLDA_CENARIOS_EMAIL=... MOLDA_CENARIOS_SENHA=... \
  bun packages/molda-cenarios-agente/scripts/levar-publicacao-ao-macro.ts sua-ilha
cd packages/arquipelago && CENARIOS_PUBLICADOS_QA_DIR=<pasta que o script mostrou> bun run dev
```

e abrir `http://127.0.0.1:4520/macro`. O script lê pelas mesmas rotas do jogo (perfil da ilha,
manifesto e arquivos em lote), confere o hash de cada arquivo e grava em
`output/cenarios-reforma/macro-staging` (ou na pasta passada depois da ilha). Rodar de novo só
baixa o que mudou; o perfil só é gravado no fim, com tudo no lugar. Publicar continua pela tela da
oficina.
