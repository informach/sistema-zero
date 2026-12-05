import type { ExtensionPaletteTree } from '../extensionPalette'

/**
 * As cinco subcategorias da proposta (contrato §5.1), numa extensão só. Cada família tem duas
 * seções: o que roda na sua tela (consultas, "Quando…", pedidos) e o que vira regra do
 * servidor. É a separação que a criança precisa enxergar: estado local não é estado
 * compartilhado. Cada um dos 31 IDs aparece exatamente uma vez (drift da paleta).
 *
 * Os blocos estruturais (configuração e trechos preservados) não entram aqui: nascem do código
 * ou de um modelo pronto (`hidden` em `blocks.ts`).
 */
export const MULTIPLAYER_PALETTE: ExtensionPaletteTree = [
  {
    name: '👥 Sala e jogadores',
    sections: [
      {
        name: 'Na sua tela',
        types: [
          'multiplayer_when_started',
          'multiplayer_when_player_joined',
          'multiplayer_when_player_left',
          'multiplayer_my_player',
          'multiplayer_player_count',
          'multiplayer_is_connected',
        ],
      },
      { name: 'Em todos os jogadores', types: ['multiplayer_for_each_player'] },
    ],
  },
  {
    name: '🌐 Mundo compartilhado',
    sections: [
      {
        name: 'Na sua tela',
        types: [
          'multiplayer_when_shared_changed',
          'multiplayer_shared_value',
          'multiplayer_request_action',
          'multiplayer_bind_player',
        ],
      },
      {
        name: 'Regras do servidor',
        types: [
          'multiplayer_define_shared',
          'multiplayer_define_action_rule',
          'multiplayer_set_shared',
          'multiplayer_spawn_shared',
        ],
      },
    ],
  },
  {
    name: '🤝 Cooperação',
    sections: [
      {
        name: 'Na sua tela',
        types: ['multiplayer_when_objective_completed', 'multiplayer_team_score'],
      },
      {
        name: 'Regras do servidor',
        types: [
          'multiplayer_define_objective',
          'multiplayer_set_team',
          'multiplayer_set_team_score',
        ],
      },
    ],
  },
  {
    name: '🔄 Turnos',
    sections: [
      {
        name: 'Na sua tela',
        types: ['multiplayer_is_my_turn', 'multiplayer_current_player', 'multiplayer_submit_turn'],
      },
      {
        name: 'Regras do servidor',
        types: ['multiplayer_start_round', 'multiplayer_pass_turn', 'multiplayer_end_round'],
      },
    ],
  },
  {
    name: '⚡ Ação e competição',
    sections: [
      {
        name: 'Na sua tela',
        types: [
          'multiplayer_round_result',
          'multiplayer_follow_player',
          'multiplayer_use_player_controls',
        ],
      },
      {
        name: 'Regras do servidor',
        types: ['multiplayer_confirm_point', 'multiplayer_declare_winner'],
      },
    ],
  },
]
