# F50: resposta da Faísca usa a navegação real

A faixa de resposta procurava botões por seletores CSS globais e simulava um clique.
Uma mudança de classe podia fechar a resposta sem avançar; a ação correta não era uma
dependência do componente. A regressão local recebeu a ação do player e esperou sua
execução:antes da correção,4 casos passaram e1 falhou, com0 chamadas em vez de1.

LessonSections agora oferece um espaço de composição com a mesma ação React usada no
rodapé. A faixa recebe essa ação, incluindo disabled, navegação, salvamento e conclusão;
não busca elementos nem simula eventos de outro controle. A troca efetiva de seção fecha
a resposta. Uma falha conserva a seção e o feedback para tentar novamente. Os dois
consumidores compartilham a definição de props, que estava repetida. Os testes de estrelas
agora usam um SectionProgressView completo, sem as never.

Prova local:66 casos,237 asserções,zero falhas nos dois arquivos faisca-aula/lesson-sections.
O teste de envio em dia cobre rodapé e faixa, com confirmação remota bem-sucedida e falha:
nenhum dos caminhos avança antes de guardar o projeto. Biome dos8 arquivos passou.

A prova oficial kids-platform-browser foi ampliada com LessonSections e a faixa reais:
503 conserva a seção, Enter tenta novamente, a transição fecha a resposta e o botão final
mantém sua trava de conclusão. Usa sessão documental, CSS/fontes e captura320px reais,
com avaliação e transportes controlados. Ainda precisa rodar na nuvem; não comprova Auth,
avaliação de projeto nem navegação autenticada em staging. Nenhum novo pacote de runtime,
consulta HTTP ou cópia da regra de avanço foi acrescentado ao produto.

O histórico comercial de c8dffaa9cc passou no SQL48779872497:Catalog67/340,preparo1192ms
e duas leituras25,29ms. Tipos/interfaces/CI do mesmo SHA são acompanhados separadamente.
A revisão integral e F08/F17/F47 continuam abertas.

A prova8099532bab/48781505018 parou no seletor inicial do teste novo:ele exigia visibilidade
do título que o player imersivo conserva em sr-only. O log confirmou Preparar e os controles
na página. A prova agora confere a presença semântica desse título; os cliques visíveis,
HTTP e estado posterior continuam obrigatórios. Nenhum prazo ou estilo de produto alterado.
