# Expansão do Missão Saber no Sistema Zero

Esta entrega adapta o acervo autoral de `informach/informach-apps`, revisão
`e26917c48774e10cd3587b060056de831790f597`, para as bibliotecas, o editor, o player e as trilhas
nativas do Sistema Zero. O [plano e os checkpoints](PLANO.md) registram a implementação e suas
verificações. Os arquivos importados criam rascunhos; publicação e concessão de acesso usam o
fluxo editorial existente.

## O que importar

| Conjunto | Atividades | Bibliotecas | Arquivos de biblioteca | Guia |
| --- | ---: | ---: | ---: | --- |
| Missões, retomadas, investigações, nove recortes integrados e avaliações reservadas | 502 | 10 | 18 | [Acervo](acervo/README.md) |
| Laboratórios básicos e avançados | 379 | 5 | 10 | [Laboratórios](laboratorios/README.md) |
| Desafios de peças no plano e no espaço | 15 | 1 | 1 | [Peças](pecas/README.md) |
| **Total de atividades distintas** | **896** | **16** | **29** | |

Os nove recortes do antigo piloto pertencem às bibliotecas canônicas de Explorador, Construtor
e Inventor; mantêm suas origens, chaves e áreas. Os arquivos de compatibilidade da pasta superior
identificam essas mesmas bibliotecas, sem acrescentar três coleções separadas.

A [classificação completa](CLASSIFICACAO-COMPLETA.md) registra **896 atividades revisadas
editorialmente**, em 16 bibliotecas: 868 práticas e 28 bancos reservados. A dificuldade é relativa
à faixa e ao assunto; os vínculos BNCC têm evidências por etapa. Os bancos também têm as
**336 questões classificadas individualmente**. A régua e os quatro exemplos iniciais permanecem
na [revisão pedagógica](REVISAO-PEDAGOGICA.md). Revisão editorial não significa validação com
aprendizes, domínio de uma habilidade ou aprovação de publicação.

As tabelas completas são [atividades](classificacao-atividades.csv),
[vínculos BNCC](classificacao-bncc-vinculos.csv),
[questões reservadas](classificacao-questoes-reservadas.csv) e
[habilidades utilizadas](habilidades-bncc-utilizadas.csv). O inventário reproduzível é
`revisao-pedagogica.json`.

Os 15 manifestos avulsos em `pecas/atividades/` são uma alternativa à biblioteca completa de
peças. Eles usam as mesmas identidades; não representam 15 atividades adicionais. Os arquivos
`indice.json` documentam cobertura e origem. `acervo/trilhas.json` é o índice próprio da
importação de trilhas, separado dos manifestos de biblioteca.

O acervo preserva as 435 unidades e os 3.308 itens originais, incluindo os 336 itens dos 28
bancos reservados. As 58 investigações e as 116 propostas familiares também estão preservadas.
Os laboratórios acrescentam os 379 modos em 19 famílias, com uma investigação e um novo caso
para cada atividade. O catálogo de peças acrescenta os 15 desafios originais.

## Sequência no Admin

1. Abra a importação de bibliotecas e selecione os arquivos do conjunto desejado. É possível
   selecionar várias partes: confira e aplique cada uma na ordem mostrada. A tela registra as
   partes concluídas, mantém as restantes e repete o mesmo pedido se houver falha de rede.
2. Importe `acervo/bibliotecas/` para a prática. Importe os bancos de
   `acervo/avaliacoes-reservadas/` em suas bibliotecas próprias. Laboratórios e peças usam os
   diretórios `laboratorios/bibliotecas/` e `pecas/bibliotecas/`.
3. Para os percursos, abra **Faixas → Matriz de trilhas → Importar trilhas do acervo**, escolha
   `acervo/trilhas.json` e confira as referências. O importador cria 14 trilhas editáveis em
   rascunho, usando as atividades existentes e a ordem original. Se houver mais de um destino
   para a mesma atividade, selecione as bibliotecas desejadas e confira novamente.
4. Resolva as pendências mostradas na prévia. Reimportações reconhecem as identidades existentes
   e preservam edições manuais. As faixas das atividades importadas são respeitadas; sugestões
   divergentes da fonte ficam explícitas na prévia.
5. Revise o conteúdo no editor normal, faça a revisão pedagógica e use o fluxo de publicação.
   Exportação e reimportação continuam disponíveis.

As trilhas nativas contêm as missões regulares. Referências de retomada, aprofundamento,
diagnóstico e simulado permanecem no índice integral guardado com o recibo da importação. Os
bancos reservados não são acrescentados à sequência de prática.

## O que fica registrado

No player, **salvar**, **enviar uma resposta** e **concluir** têm funções diferentes. Cada
tentativa fica vinculada à revisão que foi aberta; mudanças posteriores do conteúdo não
substituem suas perguntas. O servidor aplica a política da atividade, controla conflitos de
versão e reconhece a repetição da mesma operação.

A prática permite novas tentativas e pistas. Justificativas e reflexões são registros para
revisão: o tamanho do texto não determina correção nem domínio. Nas avaliações, respostas são
guardadas e o resultado só é apresentado depois do encerramento. O histórico distingue uma
primeira exposição das famílias de problemas já vistas.

O acompanhamento em Kids e Família separa atividades iniciadas, concluídas, itens respondidos,
justificativas e primeiros acertos em prática independente. Ajuda para ler ou usar os controles
é registrada separadamente das pistas sobre a solução. Repetir o mesmo item não produz uma
nova primeira resposta independente. O acesso do responsável exige vínculo e sessão atuais.

## Conferência técnica

Os guias de cada conjunto incluem comandos de regeneração e suas provas específicas. A
geração usa Bun **1.3.11**, snapshots e motores fixados na revisão de origem. Os dados editoriais
privados, as soluções e as rubricas não pertencem à projeção do aluno.

O [plano](PLANO.md) identifica os testes executados e as pendências reais. O CI completo é
obrigatório antes da integração desta alteração ampla em Core. A branch do PR #337 também
dispara o workflow canônico; o job de deploy permanece restrito a `staging`.

## Conferência da revisão pedagógica

Depois de regenerar os manifestos, execute `bun --no-env-file scripts/missao-saber/generate-review-queue.ts`.
O mesmo comando com `--check` confere o inventário. Ele exige revisão para toda identidade,
confere o hash do conteúdo examinado, as faixas, os códigos e as etapas de evidência, e mantém
avaliações reservadas separadas da prática. `generate-classification-tables.ts` gera as quatro
tabelas; `--check` confere seus bytes. Nenhum gerador infere dificuldade pela idade ou pelo ano.
