# Lote 2 — editor e rascunho da aula

Implementado e revisado em branch isolada, ainda sem habilitação nos players publicados.

- Editor nativo carregado sob demanda, com apresentação e controles de apoio compartilhados. Um banco IndexedDB por sujeito/aula/bloco, CAS atômico, repetição idempotente e histórico local das últimas 20 gravações.
- Retomada usa o resolvedor existente de local/conta/entrega. Não reinicia com aniversário/faixa ou novo modelo editorial. Falha da conta sem cópia local não cria um começo vazio; recusa de sessão não usa o cache para substituir autorização.
- Conflito com a conta preserva o remoto em Outra versão. Trocar de versão preserva a anterior. Página desmontada não deixa uma conexão persistente aberta para as filas que ainda precisam ler o disco.
- O coordenador confirma o documento visível antes de avançar/enviar. Texto pendente de Aplicar, conflito e gravação recusada não podem virar entrega. Prévia/suporte usam somente memória e leitura.
- A pílula externa indica confirmação da conta; o editor distingue Guardado neste aparelho. Versão futura pede atualização da página.

Achados corrigidos na revisão: duas chamadas de flush durante o mesmo autosave agora esperam a mesma gravação; a edição não é bloqueada por readOnly enquanto o coordenador precisa fazer flush (a tela fica inert); fingerprints atrasados não atualizam outra instância/edição; reenvio retira a marca de conferido. O escritor legado recusa explicitamente reserva e commit de lesson-pensa, com teste HTTP.

Provas locais: 19 testes Pensa/editor/galeria, 8 testes de armazenamento/retomada, fixture de sete faixas com editor real e nenhuma chamada de conta/IndexedDB na prévia, e regressão HTTP do escritor legado. Tipos do Pensa passaram. Tipos gerais de member-shell e integração SQL/CI continuam no gate integrado.
