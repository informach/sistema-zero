# Laboratórios: 379 modos de investigação

Este acervo adapta as **19 famílias e os 379 modos** do Missão Saber para a biblioteca de
atividades do Sistema Zero. Cada atividade tem dois casos, variantes para família e mediação
profissional e o mesmo percurso: **Prever → Experimentar → Observar → Explicar → Novo caso**.

São 379 atividades em cinco bibliotecas, distribuídas em dez arquivos. A divisão considera as
missões e trilhas realmente ligadas a cada modo na fonte; anos tecnicamente aceitos pelo motor
não são usados como indicação pedagógica automática.

| Faixa sugerida | Atividades | Partes |
| --- | ---: | ---: |
| Explorador | 23 | 1 |
| Construtor | 38 | 1 |
| Inventor | 84 | 2 |
| Arquiteto | 106 | 3 |
| Visionário | 128 | 3 |
| Total | 379 | 10 |

Os nomes e limites das faixas seguem o Sistema Zero. A classificação inicial é editável e não
concede acesso. A fonte não tem conteúdo específico suficiente para gerar um conjunto Faísca
ou Realizador. A [curadoria completa](../CLASSIFICACAO-COMPLETA.md) examinou os 379 modos,
incluindo os dois casos, e acrescenta dificuldade e vínculos BNCC por evidência. Dois modos ficam
sem código específico defensável, com justificativa explícita. A curadoria não aprova publicação.

## O que importar

Importe os JSONs de `bibliotecas/` no Admin. Partes da mesma biblioteca usam a mesma origem e
chave: importar a parte seguinte acrescenta as atividades sem apagar as anteriores. Reimportar
reconhece as mesmas identidades e mantém a prévia normal de conflitos com edições manuais.

`indice.json` documenta todos os arquivos, seus hashes, modos, missões, itens, famílias de
problemas, habilidades e anos de origem. É um índice editorial, não um arquivo importável.
Os arquivos importáveis têm até 50 atividades e menos de 2 MiB cada.

A importação cria **rascunhos editáveis**. No editor normal, a equipe pode trocar o modo e o ano
de referência, adaptar as perguntas e as rubricas e usar os controles do laboratório para mudar
as montagens iniciais. Cada caso mantém seu próprio texto, montagem e rubrica. Trocar o modo
recria os dois casos; revise as adaptações antes de salvar.

Uma atividade avulsa pode ser preparada pelo identificador do índice:

```bash
bun --no-env-file scripts/missao-saber/generate-labs.ts --activity=L01.agrupar-e-contar
```

Esse comando grava `atividades/laboratorio.l01.agrupar-e-contar.json`. A atividade avulsa e a
atividade incluída na biblioteca têm a mesma identidade. O arquivo exportado pelo Admin também
mantém textos, montagens e rubricas na reimportação.

## Como a investigação funciona

A criança registra uma previsão, modifica a montagem, observa, explica e testa um novo caso.
Pode navegar entre os momentos, desfazer uma mudança ou recomeçar uma montagem sem apagar suas
anotações. O salvamento e a retomada usam a tentativa existente e preservam os dois casos.

Os controles usam componentes, cores e fontes do Sistema Zero. Há botões e teclado para as
operações; a família visual é carregada quando necessária. As perguntas têm leitura oral.

As atividades importadas usam **prática guiada**. Participar, registrar uma explicação e acertar
uma resposta são fatos diferentes. O servidor confere os estados e as respostas; a reflexão fica
registrada com pontos para revisão, sem receber uma nota automática. Os guias aproveitam as
propostas de apoio em casa da habilidade principal, além das orientações de mediação.

Quando a autoria escolhe política de avaliação, resultados derivados da ferramenta ficam
ocultos durante a tentativa. As rubricas e devolutivas são retidas no servidor até o encerramento;
os controles e os dados necessários para construir a resposta continuam disponíveis.

## Origem e reprodução

- Repositório: `informach/informach-apps`.
- Revisão: `e26917c48774e10cd3587b060056de831790f597`.
- Fonte: `apps/missao-saber/src/features/labs/runtime`.
- Os 48 módulos matemáticos preservam o programa da fonte. O verificador compara os arquivos
  originais por hash e o código transpilado do port; uma fórmula alterada interrompe a conferência.
- Rubricas e avaliadores ficam no servidor/autoria. A entrada pública do player não importa
  essas partes nem o snapshot de perguntas.

```bash
# Gerar todos os arquivos ou conferir os bytes versionados:
bun --no-env-file scripts/missao-saber/generate-labs.ts
bun --no-env-file scripts/missao-saber/generate-labs.ts --check

# Conferir a captura curricular e a paridade do motor com o checkout fixado:
bun --no-env-file scripts/missao-saber/capture-labs.ts --source=/caminho/informach-apps --check
```

Atualizar o acervo no GitHub não publica atividades para alunos. Revisão pedagógica, publicação,
licenças e autorização continuam nos fluxos normais da plataforma.
