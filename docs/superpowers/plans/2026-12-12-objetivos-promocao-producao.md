# Objetivos por lógica — promoção para produção

Plano autorizado pela Helena em 12/12/2026. Execução inline, sem subagentes.
Última revisão: 12/12, 21:00 UTC. **Produção ainda não alterada.**

## Resultado e limites do pacote

Promover o avaliador semântico único para aulas e missões, com nomes livres quando
a lógica é equivalente, observação protegida, referências privadas e cancelamento.
Isso vale para a autoria atual e futura. Não publicar cursos nem alterar projetos,
progresso, permissões ou conteúdo editorial como parte desta operação.

A candidata `release/objectives-semantic-production-20261212` parte da main
`16a89d791394995343b71daf4e5e147369e3d9bf`. Os 407 commits diretos da frente foram
reconstruídos e conciliados; dez arquivos da biblioteca Família, ausentes na main,
permanecem em staging. Nenhuma migration de banco foi adicionada ou alterada.
PR de revisão: https://github.com/informach/sistema-zero/pull/350 (rascunho).

Preservar o bootstrap atual da Jornada e os nove jobs exigidos pela main. A onda
canônica exige o produtor Arquipélago saudável e seu predecessor retirado antes
do Members; em seguida Auth e os aplicativos dependentes. Não promover as outras
frentes da staging por dependência incidental. Não executar verificações pesadas
neste computador: testes, tipos, geração, imagens e navegadores rodam no GitHub.

## Evidências e achados

- Reconstrução 49019205544: 407/407, `APPLIED_NOT_QUALIFIED`.
- Controlador isolado 49018546479: 120 testes aprovados.
- Candidata `ff9adcf0fa`: sete pacotes com tipos aprovados, geração, configuração
  privada, contratos e PostgreSQL real com as 179 migrations da main aprovados
  no run 49021489593. Isso não substitui o CI integral do PR.
- Auditoria de produção: 70 seções / 506 critérios JavaScript, tanto publicados
  quanto em rascunho, sem referências privadas ausentes. Nenhum projeto ou dado
  de progresso foi lido. Em 20:50 UTC, zero seções com `pythonProjectChecks` em
  produção, tanto publicadas quanto em rascunho.
- Imagem `ff9adcf0fa`, run 49021488331: reprovada. O caso Turtle incorreto encontrou
  função ausente durante a inicialização do módulo; a identidade já estava
  corretamente resolvida. Não aceitar a imagem nem enfraquecer a contraprova.
- Reprodução mínima em CPython real, run 49023944675: 31 passam e uma falha,
  confirmando consulta prematura ao namespace parcial do módulo.
- Correção `8a30f33786`, run 49024572766: os 36 testes de módulos passaram.
  Registro acompanha a inicialização, distingue pendência de ausência definitiva,
  retém a mesma solicitação e publica em checkpoint posterior. Função já definida
  continua observável durante programas longos. Timeout da prova privada é falha
  técnica, nunca resposta errada do aluno. Não aumentar esperas artificialmente.
- Derivado gerado no GitHub e fixado em `ba613af64e`. Nova imagem integral em
  qualificação: run 49024802451. O SDK original já passou; imagem ainda pendente.
- CI integral anterior encontrou ordenação de imports; arquivo corrigido.
  Rodadas substituídas por novos commits não contam como aceite. Exigir a mesma
  tentativa final com todos os nove jobs, além do plano Railway exato do PR.

## Distribuição Python e ativação

A distribuição pública ativa `cd2b4493...` não oferece as sondas de módulos
necessárias aos objetivos executáveis novos. Um compilador privado adicional
resolveria análise estática, mas não esse requisito. Os planos privados ensaiados
na branch de operações não foram enviados ao R2 nem ativados e não são o plano
final de publicação.

Qualificar integralmente a distribuição pública produzida pela candidata e
promovê-la como `python-browser / 2026-12-12-objectives-1`. Ter uma única release
ativa para novas criações. Manter bytes e identidades anteriores imutáveis, com
estado `retired`, para reabrir projetos salvos. Não trocar silenciosamente o SDK
de um projeto antigo. A compatibilidade de leitura não reintroduz avaliador antigo.

1. Usar exclusivamente o artefato da imagem nativa integralmente aprovada.
2. Preparar no GitHub os dois planos a partir dos metadados públicos reais
   fixados em `scripts/release/objectives-python-baselines/`. Nenhuma credencial
   ou publicação nesta fase. Revisar os catálogos e hashes derivados.
3. Versionar as políticas Members e seletores Worker finais. A prova de transição
   só admite retirar a release ativa anterior do mesmo perfil e adicionar uma
   nova; origens, histórico e todos os outros bindings permanecem idênticos.
4. Subir os bytes imutáveis ao R2, verificar cada arquivo e publicar `complete.json`
   antes do catálogo. A publicação não ativa o seletor do Worker.
5. Integrar as correções em staging local e remoto, preservando Família e as demais
   frentes. Qualificar matriz gameplay e prova hospedada sintética, sem crianças.
6. Exigir PR/CI/plano aprovados. Publicar a mesma imagem em staging e conferir
   versão/containers. Produção exige essa imagem já ativa em staging.
7. Publicar Worker e onda Railway canônica, preservando a ordem do produtor.
   Conferir saúde, predecessores retirados, cursos, objetivos positivos/negativos,
   desempenho e encerramento. Registrar IDs e resultados antes do aceite.

## Troca obrigatória da credencial interna

Uma leitura operacional anterior imprimiu indevidamente a credencial do executor.
O recibo foi sanitizado; nenhum valor foi versionado nem enviado ao GitHub.
Inventário em memória: oito variáveis, cinco serviços de produção (Members, Auth,
Admin, comunidade adulta e Kids). Os oito serviços de staging consultados não
compartilham essa chave. Recibos externos guardam nomes, nunca valores.

O suporte transitório a duas chaves foi implementado e testado, mas não instalado.
Antes do aceite: instalar nova chave como `INTERNAL_TOKEN_NEXT` sem imprimir seu
valor; publicar Worker compatível mantendo a primária; atualizar os cinco
consumidores na onda canônica e retirar os predecessores; tornar a nova chave a
primária e remover a transitória. Confirmar chave antiga recusada e nova aceita
em requisição sintética sem dados. Não deixar duas chaves configuradas ao final.

## Pendências de aceite

- [x] Inventário e reconstrução isolada sobre main.
- [x] Auditoria de referências e ausência de migrations próprias.
- [x] Causa do falso negativo de módulo reproduzida e teste mínimo corrigido.
- [ ] Qualificação integral da imagem final e matriz gameplay.
- [ ] Planos públicos Python finais revisados, objetos R2 e configuração integrados.
- [ ] CI final do PR e plano Railway da mesma origem.
- [ ] Integração dos novos ajustes em staging local/remoto e prova hospedada.
- [ ] PR revisado/mesclado e publicação canônica.
- [ ] Rotação concluída, aceite de produção e recibos finais.

Recibos operacionais sem segredos:
`D:/sistema-zero-backups/objectives-20261212/production-preparation/`.
Não considerar este trabalho concluído enquanto qualquer pendência acima existir.
