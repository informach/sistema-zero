use super::{
    bindings_generated as b, canonical, error::Error, program::nullable, projection,
    session::Simulation,
};
use serde_json::{json, Value};
fn game(source: &str, private_seed: u32) -> Simulation {
    let init = json!({"version":1,"rules":source,"rulesHash":canonical::hash_text(source.as_bytes()),"kernelHash":"a".repeat(64),"simulationId":"a0000000-0000-4000-8000-000000000001","seed":{"public":[11,22,55,66],"private":[private_seed,44,77,88,99,111,222,333]},"players":[1,2,3,4],"hostSlot":1});
    Simulation::new(b::parse_kernel_init(&init).unwrap()).unwrap()
}
fn frame(tick: u32, inputs: Value, commands: Value, events: Value) -> b::KernelFrame {
    b::parse_kernel_frame(&json!({"version":1,"tick":tick,"hostSlot":1,"inputs":inputs,"commands":commands,"events":events})).unwrap()
}
fn replay(tick: u32) -> b::KernelFrame {
    let inputs = if tick == 1 {
        json!([
            {"playerSlot":1,"seatEpoch":1,"seq":tick,"tick":tick,"action":"collect","values":[10,0,1,0]},
            {"playerSlot":2,"seatEpoch":1,"seq":tick,"tick":tick,"action":"collect","values":[10,0,1,0]}
        ])
    } else {
        let direction = if (tick / 120) % 2 == 0 { 0.5 } else { -0.5 };
        json!([
            {"playerSlot":1,"seatEpoch":1,"seq":tick,"tick":tick,"action":if tick%90==0{"fire"}else{"move"},"values":if tick%90==0{json!([])}else{json!([direction,0])}},
            {"playerSlot":2,"seatEpoch":1,"seq":tick,"tick":tick,"action":"move","values":[-direction,0]}
        ])
    };
    frame(tick, inputs, json!([]), json!([]))
}
#[test]
fn real_rules_physics_seed_destruction_and_complete_restore_match_for_ten_thousand_ticks() {
    let source = include_str!("../../tests/fixtures/2d-race.json");
    let mut a = game(source, 33);
    let mut b = game(source, 33);
    let mut spawns = 0;
    let mut despawns = 0;
    let mut reused = false;
    let mut first_spawn = None;
    for tick in 1..=10_000 {
        let x = a.step(replay(tick)).unwrap();
        let y = b.step(replay(tick)).unwrap();
        assert_eq!(
            canonical::json(&x).unwrap(),
            canonical::json(&y).unwrap(),
            "tick {tick}"
        );
        if tick == 1 {
            assert_eq!(
                x.public_state
                    .teams
                    .iter()
                    .find(|t| t.team_id.as_str() == "family")
                    .unwrap()
                    .score,
                1.0
            );
            assert_eq!(x.outcomes.iter().filter(|o| o.accepted).count(), 1);
        }
        for e in &x.effects {
            if e.kind == b::KernelEffectKind::Spawn {
                spawns += 1;
                let id = *nullable(&e.entity_id).unwrap();
                let generation = *nullable(&e.entity_generation).unwrap();
                if let Some((old_id, old_gen)) = first_spawn {
                    if id == old_id && generation > old_gen {
                        reused = true;
                    }
                } else {
                    first_spawn = Some((id, generation));
                }
            }
            if e.kind == b::KernelEffectKind::Despawn {
                despawns += 1;
            }
        }
        if [15, 300, 1001].contains(&tick) {
            let checkpoint = a.checkpoint().unwrap();
            b.restore(&checkpoint).unwrap();
            assert_eq!(checkpoint, b.checkpoint().unwrap());
        }
        if tick % 1000 == 0 {
            b::parse_kernel_step_result(&serde_json::to_value(&x).unwrap()).unwrap();
        }
    }
    assert!(spawns > 100 && despawns > 100 && reused);
    assert_eq!(a.checkpoint().unwrap(), b.checkpoint().unwrap());
}
#[test]
fn private_rng_and_private_effect_counts_do_not_change_public_payloads() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["actions"].as_array_mut().unwrap().push(json!({"id":"private-branch","trigger":"tick","allowedRoles":[],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[
        {"kind":"if","condition":{"kind":"reveal","value":{"kind":"binary","op":"lt","left":{"kind":"random","stream":"private","minimum":0,"maximum":1},"right":{"kind":"literal","value":0.5}}},"onTrue":[{"kind":"set-entity","target":{"kind":"fixed","entityId":1,"generation":1},"fieldId":"card","value":{"kind":"literal","value":{"kind":"choice","id":3}}}],"onFalse":[]},
        {"kind":"reaction","choiceId":1}
    ]}));
    let source = serde_json::to_string(&source).unwrap();
    let mut a = game(&source, 33);
    let mut b = game(&source, 77);
    let mut difference = false;
    for tick in 1..=100 {
        let x = a
            .step(frame(tick, json!([]), json!([]), json!([])))
            .unwrap();
        let y = b
            .step(frame(tick, json!([]), json!([]), json!([])))
            .unwrap();
        assert_eq!(x.public_hash, y.public_hash);
        let public = |v: &b::KernelStepResult| {
            v.effects
                .iter()
                .filter(|e| nullable(&e.recipient).is_none())
                .map(|e| canonical::json(e).unwrap())
                .collect::<Vec<_>>()
        };
        assert_eq!(public(&x), public(&y));
        difference |= x.effects.len() != y.effects.len();
        assert!(x.public_state.entities.iter().all(|e| e.fields.is_empty()));
    }
    assert!(difference);
    assert_ne!(a.checkpoint().unwrap(), b.checkpoint().unwrap());
}
#[test]
fn true_departure_erases_private_state_and_recycled_seat_rejects_old_sender() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["phases"][0]["joinPolicy"] = json!("safe-checkpoint");
    source["actions"].as_array_mut().unwrap().push(json!({"id":"choose-three","trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"set-entity","target":{"kind":"actor","definitionId":"hand"},"fieldId":"card","value":{"kind":"literal","value":{"kind":"choice","id":3}}}]}));
    let mut a = game(&serde_json::to_string(&source).unwrap(), 33);
    a.step(frame(1,json!([{"playerSlot":2,"seatEpoch":1,"seq":1,"tick":1,"action":"choose-three","values":[]}]),json!([]),json!([]))).unwrap();
    let left = a
        .step(frame(
            2,
            json!([]),
            json!([]),
            json!([{"kind":"player-left","playerSlot":2,"seatEpoch":1}]),
        ))
        .unwrap();
    assert!(left.event_outcomes[0].accepted);
    assert!(left.private_states.iter().all(|p| p.player_slot.0 != 2));
    let joined=a.step(frame(3,json!([{"playerSlot":2,"seatEpoch":1,"seq":2,"tick":3,"action":"choose-three","values":[]}]),json!([]),json!([{"kind":"player-joined","playerSlot":2,"seatEpoch":2}]))).unwrap();
    assert!(joined.event_outcomes[0].accepted);
    assert!(!joined.outcomes[0].accepted);
    let own = joined
        .private_states
        .iter()
        .find(|p| p.player_slot.0 == 2)
        .unwrap();
    assert_eq!(own.seat_epoch, 2);
    assert_eq!(own.entities[0].generation, 2);
    assert_eq!(
        serde_json::to_value(&own.entities[0].fields[0].value).unwrap(),
        json!({"kind":"choice","id":0})
    );
}
#[test]
fn restore_rejects_wrong_room_and_corruption_without_changing_the_live_world() {
    let source = include_str!("../../tests/fixtures/2d-race.json");
    let mut a = game(source, 33);
    a.step(replay(1)).unwrap();
    let checkpoint = a.checkpoint().unwrap();
    let before = canonical::json(&projection::public(&a.program, &a.data).unwrap()).unwrap();
    let mut corrupt = checkpoint.clone();
    let last = corrupt.len() - 1;
    corrupt[last] ^= 1;
    assert!(a.restore(&corrupt).is_err());
    assert_eq!(
        before,
        canonical::json(&projection::public(&a.program, &a.data).unwrap()).unwrap()
    );
    let mut other = game(source, 33);
    other.simulation_id = "a0000000-0000-4000-8000-000000000002".into();
    assert!(other.restore(&checkpoint).is_err());
    assert!(a.restore(&checkpoint[..20]).is_err());
    a.step(replay(2)).unwrap();
    assert_eq!(a.data.tick, 2);
}
#[test]
fn stale_command_or_reused_operation_never_awards_twice() {
    let source = include_str!("../../tests/fixtures/2d-race.json");
    let mut a = game(source, 33);
    let command = json!({"playerSlot":1,"seatEpoch":1,"cursor":1,"operationId":"a0000000-0000-4000-8000-000000000001","expectedRevision":0,"authorizedRewindTick":null,"action":"collect","entityId":10,"values":[10,0,1,0]});
    let result = a
        .step(frame(1, json!([]), json!([command.clone()]), json!([])))
        .unwrap();
    assert!(result.outcomes[0].accepted);
    let checkpoint = a.checkpoint().unwrap();
    a.restore(&checkpoint).unwrap();
    let result = a
        .step(frame(2, json!([]), json!([command.clone()]), json!([])))
        .unwrap();
    assert!(!result.outcomes[0].accepted);
    assert_eq!(result.public_state.teams[0].score, 1.0);
    assert_eq!(
        a.step(frame(2, json!([]), json!([]), json!([])))
            .unwrap_err(),
        Error::Stale
    );
}

#[test]
fn closed_admission_does_not_destroy_an_existing_game() {
    let source = include_str!("../../tests/fixtures/rules/cards.json");
    let mut a = game(source, 33);
    a.step(frame(
        1,
        json!([]),
        json!([]),
        json!([{"kind":"player-left","playerSlot":4,"seatEpoch":1}]),
    ))
    .unwrap();
    let result = a
        .step(frame(
            2,
            json!([]),
            json!([]),
            json!([{"kind":"player-joined","playerSlot":4,"seatEpoch":2}]),
        ))
        .unwrap();
    assert!(!result.event_outcomes[0].accepted);
    assert_eq!(
        nullable(&result.event_outcomes[0].code).unwrap().as_ref(),
        &b::KernelErrorCode::AdmissionPending
    );
    assert_eq!(a.data.players.len(), 3);
    a.step(frame(3, json!([]), json!([]), json!([]))).unwrap();
}

#[test]
fn invalid_author_cleanup_cannot_block_true_departure_or_repeat_operator_diagnostics() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["phases"][0]["joinPolicy"] = json!("safe-checkpoint");
    source["actions"].as_array_mut().unwrap().push(json!({
        "id":"cleanup","trigger":"player-left","allowedRoles":[],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},
        "effects":[
            {"kind":"despawn","target":{"kind":"actor","definitionId":"hand"}},
            {"kind":"set-entity","target":{"kind":"actor","definitionId":"hand"},"fieldId":"card","value":{"kind":"literal","value":{"kind":"choice","id":2}}}
        ]
    }));
    let mut a = game(&serde_json::to_string(&source).unwrap(), 33);
    let left = a
        .step(frame(
            1,
            json!([]),
            json!([]),
            json!([{"kind":"player-left","playerSlot":2,"seatEpoch":1}]),
        ))
        .unwrap();
    assert!(left.event_outcomes[0].accepted);
    assert_eq!(left.diagnostics.len(), 1);
    assert!(a
        .data
        .slots
        .iter()
        .all(|s| s.entity.as_ref().is_none_or(|e| e.owner != Some(2))));
    a.step(frame(
        2,
        json!([]),
        json!([]),
        json!([{"kind":"player-joined","playerSlot":2,"seatEpoch":2}]),
    ))
    .unwrap();
    let left = a
        .step(frame(
            3,
            json!([]),
            json!([]),
            json!([{"kind":"player-left","playerSlot":2,"seatEpoch":2}]),
        ))
        .unwrap();
    assert!(left.event_outcomes[0].accepted);
    assert!(left.diagnostics.is_empty());
}

#[test]
fn ownership_reset_filters_old_private_effects_and_preserves_explicit_transfer() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["actions"].as_array_mut().unwrap().push(json!({
        "id":"transfer","trigger":"tick","allowedRoles":[],"phaseIds":[],"arguments":[],"condition":{"kind":"binary","op":"eq","left":{"kind":"phase-elapsed-ticks"},"right":{"kind":"literal","value":1}},
        "effects":[{"kind":"bind-player","target":{"kind":"fixed","entityId":1,"generation":1},"player":{"kind":"literal","value":{"kind":"player-ref","slot":2}},"ownerPolicy":"reset"}]
    }));
    let mut a = game(&serde_json::to_string(&source).unwrap(), 33);
    let result = a.step(frame(1, json!([]), json!([]), json!([]))).unwrap();
    assert!(result
        .effects
        .iter()
        .all(|e| !(nullable(&e.entity_id) == Some(&1)
            && nullable(&e.recipient).is_some_and(|p| p.0 == 1))));
    let recipient = result
        .private_states
        .iter()
        .find(|s| s.player_slot.0 == 2)
        .unwrap();
    let entity = recipient
        .entities
        .iter()
        .find(|e| e.entity_id == 1)
        .unwrap();
    assert_eq!(
        serde_json::to_value(&entity.fields[0].value).unwrap(),
        json!({"kind":"choice","id":0})
    );
    let mut departure = frame(
        2,
        json!([]),
        json!([]),
        json!([{"kind":"player-left","playerSlot":1,"seatEpoch":1}]),
    );
    departure.host_slot = Box::new(b::PlayerSlot(2));
    a.step(departure).unwrap();
    assert_eq!(a.data.entity(1).unwrap().owner, Some(2));
}

#[test]
fn checkpoint_is_bound_to_private_seed_and_duplicate_frame_cursor_is_atomic() {
    let source = include_str!("../../tests/fixtures/2d-race.json");
    let mut a = game(source, 33);
    let checkpoint = a.checkpoint().unwrap();
    let mut other = game(source, 34);
    assert!(other.restore(&checkpoint).is_err());
    let command = json!({"playerSlot":1,"seatEpoch":1,"cursor":1,"operationId":"a0000000-0000-4000-8000-000000000001","expectedRevision":0,"authorizedRewindTick":null,"action":"collect","entityId":10,"values":[10,0,1,0]});
    assert!(a
        .step(frame(
            1,
            json!([]),
            json!([command.clone(), command]),
            json!([])
        ))
        .is_err());
    assert_eq!(a.checkpoint().unwrap(), checkpoint);
    a.step(replay(1)).unwrap();
}

fn replay3d(tick: u32) -> b::KernelFrame {
    let x = if (tick / 120) % 2 == 0 { 0.4 } else { -0.4 };
    let z = if tick < 300 {
        0.0
    } else if (tick / 240) % 2 == 0 {
        0.15
    } else {
        -0.15
    };
    let inputs = if tick == 1 {
        json!([])
    } else if tick == 2 {
        json!([
            {"playerSlot":1,"seatEpoch":1,"seq":tick,"tick":tick,"action":"collect","values":[10,0,1,0]},
            {"playerSlot":2,"seatEpoch":1,"seq":tick,"tick":tick,"action":"collect","values":[10,0,1,0]}
        ])
    } else {
        json!([
            {"playerSlot":1,"seatEpoch":1,"seq":tick,"tick":tick,"action":if tick%90==0{"fire"}else{"move"},"values":if tick%90==0{json!([])}else{json!([x,z,if tick%180==30{1}else{0}])}},
            {"playerSlot":2,"seatEpoch":1,"seq":tick,"tick":tick,"action":"move","values":[x/2.0,z/2.0,if tick%240==30{1}else{0}]},
            {"playerSlot":3,"seatEpoch":1,"seq":tick,"tick":tick,"action":"move","values":[0,0,if tick%300==30{1}else{0}]},
            {"playerSlot":4,"seatEpoch":1,"seq":tick,"tick":tick,"action":"move","values":[0,0,0]}
        ])
    };
    frame(tick, inputs, json!([]), json!([]))
}

#[test]
fn complete_3d_contact_state_rules_rng_and_winner_survive_new_process_restore() {
    let source = include_str!("../../tests/fixtures/3d-race.json");
    let mut a = game(source, 33);
    let mut b = game(source, 33);
    for tick in 1..=10_000 {
        let x = a.step(replay3d(tick)).unwrap();
        let y = b.step(replay3d(tick)).unwrap();
        assert_eq!(
            canonical::json(&x).unwrap(),
            canonical::json(&y).unwrap(),
            "3D tick {tick}"
        );
        if [15, 900, 3001].contains(&tick) {
            let bytes = a.checkpoint().unwrap();
            b = game(source, 33);
            b.restore(&bytes).unwrap();
            assert_eq!(bytes, b.checkpoint().unwrap());
        }
    }
    assert!(a.data.finished);
    assert_eq!(a.data.winner, Some(1));
    assert_eq!(a.checkpoint().unwrap(), b.checkpoint().unwrap());
}

#[test]
fn voxel_chunks_keep_512_colliders_and_local_poses_after_checkpoint() {
    let source = include_str!("../../tests/fixtures/voxel-coop.json");
    let mut a = game(source, 33);
    for tick in 1..=50 {
        a.step(frame(tick, json!([]), json!([]), json!([])))
            .unwrap();
    }
    let bytes = a.checkpoint().unwrap();
    let mut b = game(source, 33);
    b.restore(&bytes).unwrap();
    for tick in 51..=100 {
        assert_eq!(
            canonical::json(
                &a.step(frame(tick, json!([]), json!([]), json!([])))
                    .unwrap()
            )
            .unwrap(),
            canonical::json(
                &b.step(frame(tick, json!([]), json!([]), json!([])))
                    .unwrap()
            )
            .unwrap()
        );
    }
    assert!((a.data.entity(42).unwrap().position[1] - 0.3).abs() < 0.01);
    assert_eq!(a.checkpoint().unwrap(), b.checkpoint().unwrap());
}

/// A nave de uma vaga, como a regra do Estúdio a escreve.
fn nave(slot: u32) -> Value {
    json!({"kind":"player","definitionId":"nave","player":{"kind":"literal","value":{"kind":"player-ref","slot":slot}}})
}
/// A partida de naves do Pygame Zero com a regra "natural" de estrela (sem marca de já pega):
/// para cada vaga, em cada estrela que a nave encosta, a estrela vai para o lado espelhado
/// (`transform`), a nave ganha uma estrela e a família, um ponto no objetivo e no placar. As naves
/// 1 e 2 começam encostadas na mesma estrela; `pegar` (entrada) pontua se a nave encosta nela e
/// `trazer` (entrada) devolve a estrela ao lugar de partida.
fn same_star_rules() -> String {
    let estrela = json!({"kind":"iterated","iteratorId":"estrela"});
    let espelho = |axis: u32| json!({"kind":"unary","op":"negate","value":{"kind":"position","target":{"kind":"iterated","iteratorId":"estrela"},"axis":axis}});
    let mais_uma = |slot: u32| json!({"kind":"binary","op":"add","left":{"kind":"entity-field","target":nave(slot),"fieldId":"estrelas"},"right":{"kind":"literal","value":1}});
    let toca = |slot: u32| {
        json!({"kind":"for-entities","iteratorId":"estrela","definitionId":"estrela","maxIterations":1,"body":[
            {"kind":"if","condition":{"kind":"touching","a":nave(slot),"b":estrela},"onTrue":[
                {"kind":"transform","target":estrela,"position":[espelho(0),espelho(1),{"kind":"literal","value":0}]},
                {"kind":"set-entity","target":nave(slot),"fieldId":"estrelas","value":mais_uma(slot)},
                {"kind":"objective","objectiveId":"estrelas","value":{"kind":"literal","value":1}},
                {"kind":"score","teamId":"familia","value":{"kind":"literal","value":1}}
            ],"onFalse":[]}
        ]})
    };
    let corpo = |sensor: bool| json!({"sensor":sensor,"gravityScale":0,"friction":0,"restitution":0,"linearDamping":0,"angularDamping":0,"moveSpeed":4,"jumpSpeed":0,"maxSpeed":8});
    let colisor = |asset: &str| json!([{"id":"corpo","assetId":asset,"position":[0,0,0],"rotation":[0,0,0,1]}]);
    let instancia = |id: u32, definition: &str, x: f64, y: f64, owner: Option<u32>| {
        json!({"entityId":id,"generation":1,"definitionId":definition,"ownerSlot":owner,"position":[x,y,0],"rotation":[0,0,0,1],"fields":[],"playerBinding":owner.is_some()})
    };
    let estrela_fixa = json!({"kind":"fixed","entityId":22,"generation":1});
    // Em pedaços: um `json!` grande demais passa do limite de recursão das macros.
    let nave_def = json!({"id":"nave","owner":"player","bodyKind":"dynamic","controller":"top-down","maxInstances":4,
        "fields":[{"id":"estrelas","scope":"public","valueType":{"kind":"number","minimum":0,"maximum":1_000_000},"initialValue":0}],
        "physics":corpo(false),"colliders":colisor("nave-corpo")});
    let estrela_def = json!({"id":"estrela","owner":"world","bodyKind":"kinematic","controller":"none","maxInstances":1,
        "fields":[],"physics":corpo(true),"colliders":colisor("estrela-corpo")});
    let colisoes = json!({"id":"colisoes","trigger":"tick","allowedRoles":[],"phaseIds":[],"arguments":[],
        "condition":{"kind":"literal","value":true},"effects":[toca(1),toca(2),toca(3),toca(4)]});
    let pegou = json!({"kind":"if","condition":{"kind":"touching","a":{"kind":"actor","definitionId":"nave"},"b":estrela_fixa},
        "onTrue":[{"kind":"score","teamId":"familia","value":{"kind":"literal","value":10}}],"onFalse":[]});
    let pegar = json!({"id":"pegar","trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],
        "condition":{"kind":"literal","value":true},"effects":[pegou]});
    let partida = json!([{"kind":"literal","value":0},{"kind":"literal","value":6},{"kind":"literal","value":0}]);
    let trazer = json!({"id":"trazer","trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],
        "condition":{"kind":"literal","value":true},"effects":[{"kind":"transform","target":estrela_fixa,"position":partida}]});
    let fase = json!({"id":"play","mode":"cooperative","turnDurationTicks":null,"joinPolicy":"safe-checkpoint","nextPhaseId":null,
        "transition":{"kind":"literal","value":false}});
    let instancias = json!([
        instancia(1, "nave", -0.8, 6.0, Some(1)),
        instancia(2, "nave", 0.8, 6.0, Some(2)),
        instancia(3, "nave", -6.0, -3.0, Some(3)),
        instancia(4, "nave", 6.0, -3.0, Some(4)),
        instancia(22, "estrela", 0.0, 6.0, None)
    ]);
    let assets = json!([
        {"kind":"box","id":"nave-corpo","halfExtents":[0.5,0.375,0]},
        {"kind":"sphere","id":"estrela-corpo","radius":0.4}
    ]);
    let rules = json!({
        "version":1,"abiVersion":1,"protocolVersion":1,"limitsVersion":1,"compilerVersion":"1.0.0",
        "dimension":"2d","mode":"cooperative","enabledModes":["cooperative"],
        "phases":[fase],"initialPhaseId":"play",
        "entities":[nave_def,estrela_def],
        "globals":[],
        "teams":[{"id":"familia","players":[1,2,3,4],"initialScore":0}],
        "objectives":[{"id":"estrelas","target":6,"initialProgress":0}],
        "actions":[colisoes,pegar,trazer],
        "initialState":{"entities":instancias,"globals":[]},
        "assets":assets
    });
    serde_json::to_string(&rules).unwrap()
}

#[test]
fn an_entity_teleported_after_the_contact_measurement_touches_nothing_until_measured_again() {
    use super::model::Atom;
    let source = same_star_rules();
    let mut a = game(&source, 33);
    let teleports = |r: &b::KernelStepResult| {
        r.effects
            .iter()
            .filter(|e| e.kind == b::KernelEffectKind::Teleport)
            .count()
    };
    let estrelas = |g: &Simulation, id: u32| g.data.entity(id).unwrap().fields["estrelas"].clone();

    // Tick 1: as naves 1 e 2 encostam na estrela 22 na mesma medição. A vaga 1 leva a estrela para
    // o outro lado; para a vaga 2 o contato medido é da pose antiga e não vale mais. Antes, a vaga
    // 2 também pontuava e espelhava a estrela de volta ao mesmo lugar: as duas naves continuavam
    // encostadas, o objetivo subia 2 por tick e, no quarto tick, passava do alvo (6) e derrubava a
    // sala com RUNTIME_BUDGET_EXCEEDED.
    let first = a.step(frame(1, json!([]), json!([]), json!([]))).unwrap();
    assert_eq!(a.data.objectives["estrelas"], 1.0);
    assert_eq!(a.data.teams["familia"].score, 1.0);
    assert_eq!(estrelas(&a, 1), Atom::Number(1.0));
    assert_eq!(estrelas(&a, 2), Atom::Number(0.0));
    let star = a.data.entity(22).unwrap();
    assert_eq!(star.position, [0.0, -6.0, 0.0]);
    assert_eq!(star.transform_epoch, 2);
    assert_eq!(teleports(&first), 1);

    // A medição viaja no checkpoint: a cópia restaurada decide igual.
    let mut restored = game(&source, 33);
    restored.restore(&a.checkpoint().unwrap()).unwrap();

    // Tick 2: a entrada da vaga 2 chega antes de a física medir de novo. O contato guardado ainda é
    // o da estrela na pose antiga; a estrela teleportada não encosta na nave 2.
    let pegar = json!([{"playerSlot":2,"seatEpoch":1,"seq":2,"tick":2,"action":"pegar","values":[]}]);
    let x = a.step(frame(2, pegar.clone(), json!([]), json!([]))).unwrap();
    let y = restored.step(frame(2, pegar, json!([]), json!([]))).unwrap();
    assert_eq!(canonical::json(&x).unwrap(), canonical::json(&y).unwrap());
    assert!(x.outcomes[0].accepted);
    assert_eq!(a.data.teams["familia"].score, 1.0);

    for tick in 3..=4 {
        let x = a.step(frame(tick, json!([]), json!([]), json!([]))).unwrap();
        let y = restored
            .step(frame(tick, json!([]), json!([]), json!([])))
            .unwrap();
        assert_eq!(canonical::json(&x).unwrap(), canonical::json(&y).unwrap());
    }
    assert_eq!(a.data.objectives["estrelas"], 1.0);

    // Tick 5: teleportada na fase de entrada, a estrela é medida na pose nova antes das regras de
    // tick: as duas naves encostam de novo, e de novo um ponto só, com a estrela movida uma vez.
    let trazer = json!([{"playerSlot":1,"seatEpoch":1,"seq":5,"tick":5,"action":"trazer","values":[]}]);
    let x = a.step(frame(5, trazer.clone(), json!([]), json!([]))).unwrap();
    let y = restored.step(frame(5, trazer, json!([]), json!([]))).unwrap();
    assert_eq!(canonical::json(&x).unwrap(), canonical::json(&y).unwrap());
    assert_eq!(teleports(&x), 2);
    assert_eq!(a.data.objectives["estrelas"], 2.0);
    assert_eq!(a.data.teams["familia"].score, 2.0);
    assert_eq!(estrelas(&a, 1), Atom::Number(2.0));
    assert_eq!(estrelas(&a, 2), Atom::Number(0.0));
    let star = a.data.entity(22).unwrap();
    assert_eq!(star.position, [0.0, -6.0, 0.0]);
    assert_eq!(star.transform_epoch, 4);

    // A sala segue viva e o placar para: ninguém encosta mais na estrela.
    for tick in 6..=40 {
        let x = a.step(frame(tick, json!([]), json!([]), json!([]))).unwrap();
        let y = restored
            .step(frame(tick, json!([]), json!([]), json!([])))
            .unwrap();
        assert_eq!(x.public_hash, y.public_hash);
        assert_eq!(teleports(&x), 0);
    }
    assert_eq!(a.data.objectives["estrelas"], 2.0);
    assert_eq!(a.data.teams["familia"].score, 2.0);
    assert_eq!(a.checkpoint().unwrap(), restored.checkpoint().unwrap());
}
