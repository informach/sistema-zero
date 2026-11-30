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
