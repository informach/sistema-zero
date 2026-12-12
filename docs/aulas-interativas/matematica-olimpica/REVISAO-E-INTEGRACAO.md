# Revisão completa e integração em staging

Solicitação: revisar autoria, didática, matemática, experiência interativa, arquivos e integração; corrigir os problemas encontrados e integrar em staging local e remoto.

## Plano de execução

1. Conferir regras, inventariar os arquivos desta frente e identificar a versão atual de staging, preservando a frente OLITEF e mudanças de outras tarefas.
2. Revisar as famílias de questões, as representações públicas, os roteiros por perfil e a coerência entre comando, interação, solução e material de apoio.
3. Corrigir as causas dos problemas e ampliar a conferência independente de respostas, a validação editorial e os testes de regressão.
4. Regenerar os materiais afetados e conferir renderização, links, formatos nativos e regressões dos consumidores do código compartilhado.
5. Criar um commit restrito à preparação matemática e integrá-lo à staging local atualizada, resolvendo diferenças sem substituir trabalho de outras frentes.
6. Enviar staging remoto, acompanhar o CI/deploy e verificar os serviços afetados. Registrar SHA, execuções e os limites de mídia/dados sem apresentar rascunhos como cursos publicados.

## Escopo e evidências

O conteúdo principal continua planejado para vídeo e prática digital. PDF/Word são apoios opcionais. A escolha do avatar, a produção de vídeo e o áudio definitivo permanecem distintos da integração de código e materiais. A revisão não publica vídeos inexistentes nem usa mídias fictícias.

O staging local fica no worktree da branch `staging`, identificável por `git worktree list`; o workspace da autoria permanece preservado. Relatórios da execução ficam em `pesquisa/` e evidências transitórias em `tmp/matematica-olimpica/`.

## Correções da revisão

- Figuras de sequência ocultam a posição perguntada; somente a resolução a revela. Filas conservam alinhamento, ordem e quantidade.
- O painel impede sobreposição que esconda peças, aceita teclado e informa falha real de armazenamento. O componente auxiliar carrega sob demanda e fica desligado nas avaliações reservadas.
- A conferência independente foi ampliada para as 1618 questões fechadas de prática e 288 objetivas dos simulados. Os relatórios ficam vinculados aos bancos por hash.
- Foram eliminadas repetições entre os 306 enunciados reservados. Os 18 problemas discursivos foram reescritos como situações com subitens relacionados. Os desafios dos menores usam quantidades e estruturas de apoio adequadas à faixa.
- Os simulados passaram a uma única tentativa por prova, com opção explícita de branco. Os critérios das questões abertas e das oficinas foram corrigidos para atender ao contrato real do player, preservando revisão humana do raciocínio.
- Os roteiros Faísca usam falas de conferência concretas; a narração expande operadores e frações. As âncoras de edição preservam palavras inteiras. Foi removida a indicação de papel como prática principal de um caso para educadores.
- Caminhos de imagens e arquivos de produção são relativos ao repositório. Rascunhos de voz obsoletos são removidos somente quando seu conteúdo ainda confere com o hash do arquivo gerado; alterações manuais são preservadas.
- Novos testes entraram no QA canônico das aulas. A prova de separação entre código público e correção privada passou a funcionar também em caminhos Windows.

Os 33 pares Word/PDF foram renderizados novamente: 4348 páginas por conjunto, sem invasões de rodapé ou elementos fora da folha detectados. A medição integral é complementada por inspeção visual de amostras.
