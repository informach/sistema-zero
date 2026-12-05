# MP-34: revogação ao trocar o projeto do editor

## Aceite

[Execução `47446089801`](https://github.com/informach/sistema-zero/actions/runs/47446089801), fonte `c42eb10aa2a96a74a11b4c599d71bc94e85920e1`: tipos completos do Estúdio, Biome e 18 testes pela configuração canônica de navegador, todos aprovados, zero retries. São seis cenários em Chromium, Firefox com isolamento de sites e WebKit. Os 15 casos anteriores de documentos, operações, teclado e encerramento continuam verdes.

Foram comparados os dois blobs de fonte com a árvore qualificada antes do commit. O lote acrescenta somente a prova e seus controles na bancada; nenhuma alteração funcional, de kernel ou de arquivo gerado foi necessária.

## Comportamento conferido

A bancada continua montando `PreviewIframe` com as stores reais, compilador, SDK, documentos opacos e Worker qualificado. O controle de troca hidrata outro projeto pela store do editor; ele não aborta manualmente as quatro participações.

1. As quatro funções autorais respondem corretamente antes da troca, com sua vaga, quatro jogadores e canvas conectado.
2. A store passa a conter outro identificador de projeto.
3. O ciclo de vida da fábrica real revoga as quatro execuções anteriores.
4. As funções autorais dos documentos antigos passam a recusar consulta com `AuthoringStateError`. Outro erro não satisfaz a prova, e a ausência da função também a reprova.
5. A substituição de documento não inventa uma saída de jogador: a sala mantém quatro vagas e cinco instâncias de kernel, enquanto seus ticks continuam avançando.
6. Quando o dono da bancada encerra a sala, os quatro frames são removidos e as instâncias caem para zero.

Esse teste conserva deliberadamente os documentos antigos para observar a recusa das capacidades. Não é uma interface de navegação do produto; o futuro componente que possui a sala deve também cuidar dos seus frames e do encerramento ao sair. A prova não substitui reconexão remota, renovação de direito, cem trocas de projeto ou todas as verificações de privacidade e protótipos.

## Revisão

A primeira árvore de QA foi cancelada durante o preparo para reforçar a asserção: a versão aceita comprova funcionamento anterior e exige o erro específico depois da troca, em vez de aceitar qualquer exceção. A versão cancelada não conta como aceite.

O CI completo `47445765269` permanece separado, sobre o lote funcional anterior `faba17284`. Este complemento não muda sua fonte de produção e não transforma uma conferência ainda em andamento em resultado aprovado.

A seção 3 do plano nativo continua aberta. Nenhuma MP-30 a MP-38 foi encerrada, e não houve deploy ou banco compartilhado.
