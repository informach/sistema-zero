# Missões do Molda em JavaScript

No Molda, abra **Jogo**, selecione um marcador e guarde um objetivo. Use **Criar missão** no marcador que identifica a missão. Adicione as etapas, marque os alvos e escolha se basta um deles ou se todos são necessários. Em **Modos e públicos**, adicione versões e confira **Comparar vínculos**. A edição padrão é compartilhada até que uma versão substitua um campo.

Em **Testar**, escolha a versão e use **Salvar progresso**. Abra o mesmo cenário e escolha o arquivo em **Retomar ensaio**. O arquivo registra o avanço por objetivo confirmado. Movimentos do personagem e tentativas parciais de um desafio não fazem parte desse arquivo.

No Estúdio e nos módulos exportados, use o objeto devolvido por `carregar` ou `instalar`. Cada instância representa uma partida de uma pessoa em um cenário.

```js
function abrirPartida(cena, modo, progresso) {
  const jogo = cena.criarMissoes({ modo, progresso })
  return {
    painel: jogo.estado,
    alteradas: jogo.reiniciadas,
    salvar: jogo.salvar,
    reiniciar: jogo.reiniciar,
    confirmar(id, evento) {
      const novasConquistas = jogo.registrar(id, evento)
      return { novasConquistas, painel: jogo.estado() }
    },
  }
}
```

O jogo fornece a versão e uma string salva anteriormente, ambos opcionais. Uma versão obrigatória ausente ou desconhecida gera erro antes da partida. Uma versão opcional desconhecida usa o padrão. O painel retorna o modo efetivo de cada missão. O passo é contado a partir de zero e equivale ao total quando a missão termina.

| Evento | ID do marcador a enviar | Confirmação pelo jogo |
| --- | --- | --- |
| usar | Objeto | Comando válido e objeto ao alcance |
| chegar | Destino | Personagem no sensor |
| atravessar | Origem da passagem | Travessia concluída |
| sequencia | Último passo | Ordem toda confirmada |
| placa | Placa | Bloco vinculado sobre a placa |

O leitor avalia regras. O controlador do projeto verifica contato, alcance e autoria da ação antes de chamar `confirmar`. Consulte `jogo.visivel(id)` para a versão e `jogo.aceita(id)` para o passo atual. A física e os modelos de ensaio não são instalados automaticamente no projeto.

Guarde `salvar()` separadamente por jogador e cenário. Reabrir uma tentativa equivalente conserva as ações aceitas. Uma mudança de requisitos reinicia a tentativa afetada e mantém a conquista. Use os IDs estáveis de cenário, jogador e missão para deduplicar prêmios persistentes no servidor. Um arquivo local é editável e não comprova uma conquista oficial. O leitor Python atual não interpreta missões.
