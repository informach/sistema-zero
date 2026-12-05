# Moedas no caminho — farol com estilos livres (05/12/2026)

Estado: publicada e conferida em staging e produção, no Kids e no adulto.

## Causa e escopo

Na Aula 1, parte “Os avisos do baú”, o objetivo `farol` comparava um sufixo de imagem exclusivo do
farol listrado aceso. Projetos com o farol de madeira, pedra ou colorido corretamente aceso eram
reprovados. A investigação de produção encontrou oito objetivos aprovados e somente esse
reprovado. Os dados do aluno e seu projeto ficam fora do repositório e das provas no GitHub.

A regra nova conserva id, rótulo, navegação até a chave e até o farol, tempo e os demais objetivos.
Confere a imagem acesa de qualquer um dos quatro estilos oficiais. Faróis apagados, imagens
estranhas e ausência de imagem continuam reprovando. O código lê o nome da imagem no motor (`farol.imageName`), confere a chave e exige
uma imagem presente. Usa a regra `behavior` que já existe no executor publicado. Não é necessário implantar editor, serviço, runtime ou migration.

## Qualificação e preservação

- Fonte: `qa/moedas-criterios.ts`; manifesto da Aula 1 atualizado somente no objetivo `farol`.
- Prova vermelha com o critério antigo e o caso madeira acesa, seguida das provas corrigidas.
- Testes do predicado com as oito imagens oficiais (quatro acesas/quatro apagadas) e imagens
  inválidas; conferência da igualdade entre gerador e manifesto.
- Chromium/motor oficial no GitHub: quatro estilos, funcionando, sem acender e sem pegar a chave.
  Os outros objetivos da montagem continuam conferidos pelo mesmo executor.
- Manutenção pontual do rascunho com CAS, travas na ordem curso/aula e diário de operação;
  validação e publicação pelo Admin interno. Recusar mudanças não
  publicadas de outra frente e conferir o estado exato antes de escrever. Guardar backup privado
  dos documentos de cada destino antes de editar.
- Alterar somente a regra desse objetivo nos destinos correspondentes, conservando ids de
  cursos/aulas/partes/blocos, vídeos, capas, legendas, materiais/PDF, projetos e os demais critérios.
- Conferir o documento efetivamente publicado e executar o ensaio oficial com o projeto que
  demonstrou a falha, sem escrever progresso, concluir aula ou premiar em nome da criança.
- Recuperação: documentos anteriores e revisões em backup privado. Se for preciso reverter,
  restaurar somente a regra por CAS; não sobrescrever trabalho posterior de autoria ou do aluno.
- Nenhum processo pesado local: testes, navegador e execução ficam no GitHub ou serviço remoto.

## Evidências

- Candidata de critérios e manifesto: `8caeab2aa8eb8d8b18a173efbd9c47d012aeff26`.
- [GitHub 47546163356](https://github.com/informach/sistema-zero/actions/runs/47546163356):
  13/13 jobs aprovados, incluindo a testemunha de falha anterior e os 12 casos no Chromium.
- Os quatro destinos foram publicados pela validação/publicação oficial. A comparação integral
  antes/depois confirmou que somente `farol.rule` mudou, preservando todos os checkpoints.
- Revisões: staging adulto `ae598b3b-5d3f-4a0b-89d8-ac9742625e61`; staging Kids
  `a53678e2-3907-4c7d-8360-1d2d04a1d9db`; produção adulto
  `3c0cc5c7-dc5d-4e60-90ab-07b5097247a6`; produção Kids
  `85e14183-2842-4c78-9364-552b69f41932`.
- Após publicar, o ensaio oficial não persistente leu o projeto real preservado e os critérios
  efetivamente publicados em produção: **9/9 objetivos aprovados**. Evidências privadas:
  `published-live-check.json`, recibos `published-*.json` e backups anteriores.
- O ensaio de autoria normaliza as regras recebidas e não qualifica sozinho os checkpoints;
  a matriz Chromium usa as regras completas e cobre também os controles negativos.
- Não houve implantação de aplicativo, migração, alteração de mídia ou escrita de progresso/XP.
  A aba original do aluno não foi operada; precisa carregar a aula atualizada antes de verificar.


## Achado adicional na autoria (fora do verificador do aluno)

O transporte genérico `change: structure` implantado normaliza a regra `behavior` e elimina
`checkpoints`. A comparação integral detectou isso e impediu a publicação da tentativa em um
rascunho adulto de staging. O reparo desse rascunho exige correspondência exata com a tentativa
da operação e o backup original; não aceita autoria pendente de outra frente. A manutenção
pontual usa CAS e diário, preserva os checkpoints de todos os objetivos e passa pela validação
oficial antes de publicar. Uma correção geral do DTO de autoria deve ser tratada separadamente;
este hotfix não afirma resolver a edição genérica do Admin.
