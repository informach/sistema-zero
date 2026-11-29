# LG09 — aparelhos reais e exemplos grandes

**Estado:** preparação remota em execução; homologação física não executada.

Fonte de produto: f45209fca800525e6e819ce1102ead68dc14278d, a mesma publicada pela LG07. Sem deploy, mudança de catálogo/flags, edição de conta ou execução pesada local.

[Plano](../superpowers/plans/2026-11-29-lg09-aparelhos-e-exemplos.md) · [Roteiro dos aparelhos](lg09/roteiro-aparelhos.md) · [Quadro gradual](../plans/2026-11-23-plano-de-liberacao-gradual.md).

## Execuções atuais

| Prova | Fonte | Estado |
| --- | --- | --- |
| [Motores e jogoD,46306176829](https://github.com/informach/sistema-zero/actions/runs/46306176829) | Produção f45209fca | Em execução; receita studio-engines.yml sem alteração |
| [Contratos, mundo2km e Python3D,46306510922](https://github.com/informach/sistema-zero/actions/runs/46306510922) | Operador23d670001, produto f45209fca | Em execução; três jobs sem credenciais/permissões de escrita em provedores |

## Cobertura das referências

| Frente da auditoria | Referência existente selecionada | Limite da afirmação |
| --- | --- | --- |
| Aventura2D | JogoD/Mundo das Portas, testes canônicos com sessão10min e estado | O teste usa o tamanho atual, não comprova sozinho todas as metas ampliadas da proposta |
| Plataforma2D | Reino Zero Ultra, referência histórica7297 blocos | Medição física e meta ampliada de9mil blocos ainda não qualificadas nesta rodada |
| Exploração3D | Terra das Seis Regiões e Mundo das Dezesseis Regiões2km | Contratos e coleta remota não homologam GPU integrada; mundo de2km existente tem cerca de1200 objetos, não os5mil da proposta |
| Plataforma3D | Referências Ilha do Farol/Poderes existentes | Não duplicar nem publicar cursos; expansão para8 fases é meta da auditoria, não resultado desta preparação |
| Aventura Python2D | Exemplos Pygame/galeria já existentes | A proposta de20 arquivos/6mapas/60personagens não tem prova física nesta rodada |
| Python3D | Raylib com regiões e relevo, testes reais existentes | O ensaio de relevo usa cenário1,6km e percurso2km; não é a mesma cena JavaScript nem mede hardware físico |
| Pro | Kits e projetos grandes existentes | Não criar outra distribuição; tamanho-alvo60arquivos/20MB e desempenho físico não inferidos de testes da LG07 |

A LG09 integral continua aberta enquanto faltarem aparelhos e a qualificação das referências escolhidas. Os tamanhos-alvo da auditoria são metas; esta preparação não declara construídos jogos, artes ou fases que ainda não tenham evidência.

## Critérios de prova remota

- Fixar a fonte e conferir que nenhum arquivo de produto diverge da produção.
- Executar os testes existentes, sem relaxar asserts, duração ou tetos.
- Geração do mundo pela oficina e importador reais; fixture ausente/skipped não qualifica.
- Coleta2km: duas rodadas90s, renderer emulado explicitamente, números arquivados como diagnóstico.
- Python: distribuição em cache com hash exato6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31; nenhuma promoção.
- Guardar resultado completo, contagem de casos e diferenças entre validação estrutural, execução no navegador e aceite físico.


## Página publicada conferida sem medir nesta máquina

Em20:30UTC, a página de equipe de staging /estudio/medida-mundos abriu com o título e o botão Começar a medida, na fonte6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2. O arquivo real foi baixado apenas para conferir integridade: HTTP200,13.741.319bytes, SHA2568049fdcf02cf78278f664088292ce76dea409e59f5e8a747cc54e47972fab0dc. Nenhum iframe de jogo foi criado e a medição não foi iniciada. A transferência e conferência de integridade são inspeção leve, não benchmark. Página própria fechada; quatro abas originais preservadas, inclusive Pinta. Isso prova acesso da equipe e disponibilidade do arquivo em staging, não desempenho nem disponibilidade em produção.

Contratos do job141482968907 concluídos:43+9+16+9=77 testes aprovados, zero falhas. Renderer e medições físicas são conferidos nos percursos separados.
