# Registro e retirada dos objetos numerados canônicos

Fechamento U2/P1-02, sem ativação de R2/DI ou aceite da etapa. Cada ferramenta tem
uma fila de chaves exatas: Pinta e Estúdio reutilizam as existentes; Molda recebe
`learning_molda_objects`. O campo tool identifica a fila, sem protocolo paralelo.

- Registrar manifesto e partes novas antes de emitir PUT, pela identidade nominal.
- Compartilhar o TTL de PUT de 600 segundos e conservar a graça de 20 minutos.
- Promover somente objetos registrados, não reclamados e sem recibo de retirada.
- Substituição/remoção registra objetos soltos na mesma transação; BFF não recebe
  permissão de exclusão imediata desses endereços canônicos.
- Conferir referências vivas completas, inclusive partes numeradas; uma chave
  ainda usada por outro manifesto não pode ser retirada.
- A limpeza aceita não precisa de login/perfil operacional vivo: a âncora imutável
  prova origem e namespace, sem materialização ou autorização de aprendizagem.
- Recibo/lease/retry permanecem exatos por ferramenta, job e hash do objeto.
- Inventário de remoção distingue os objetos adultos dos infantis de UUID igual.

Migration oficial `0227_kind_black_panther`: uma tabela, FK de geração, índices e
ampliação do CHECK de ferramenta nos recibos. Nenhuma alteração de dado legado.
Aplicar somente após revisão e provas desde zero; consumidores R2 ainda dependem
da qualificação exata de item/revisão/hash e recuperação histórica de bytes.
