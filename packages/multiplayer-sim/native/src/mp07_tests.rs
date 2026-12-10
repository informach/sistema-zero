use super::{
    bindings_generated as b, canonical, program::nullable, projection, session::Simulation,
};
use serde_json::{Value, json};
fn game(source: &Value) -> Simulation {
    let raw = serde_json::to_string(source).unwrap();
    let init = json!({"version":1,"rules":raw,"rulesHash":canonical::hash_text(raw.as_bytes()),"kernelHash":"a".repeat(64),"simulationId":"a0000000-0000-4000-8000-000000000001","seed":{"public":[11,22,55,66],"private":[33,44,77,88,99,111,222,333]},"players":[1,2,3,4],"hostSlot":1});
    Simulation::new(b::parse_kernel_init(&init).unwrap()).unwrap()
}
fn step(game: &mut Simulation, commands: Value, events: Value) -> b::KernelStepResult {
    let frame = json!({"version":1,"tick":game.data.tick+1,"hostSlot":1,"inputs":[],"commands":commands,"events":events});
    game.step(b::parse_kernel_frame(&frame).unwrap()).unwrap()
}
fn command(cursor: u32, revision: u32, action: &str, player: u32, rewind: Option<u32>) -> Value {
    json!({"playerSlot":player,"seatEpoch":1,"cursor":cursor,"operationId":format!("a0000000-0000-4000-8000-{:012}",cursor),"expectedRevision":revision,"authorizedRewindTick":rewind,"action":action,"entityId":null,"values":[]})
}
#[test]
fn setting_score_crosses_the_full_range_and_evaluates_the_value_before_assignment() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/2d-race.json")).unwrap();
    source["teams"][0]["initialScore"] = json!(-1_000_000);
    source["actions"].as_array_mut().unwrap().push(json!({"id":"assign-score","trigger":"started","allowedRoles":[],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[
      {"kind":"set-score","teamId":"family","value":{"kind":"literal","value":1_000_000}},
      {"kind":"set-score","teamId":"family","value":{"kind":"binary","op":"add","left":{"kind":"team-score","teamId":"family"},"right":{"kind":"literal","value":-5}}},
      {"kind":"score","teamId":"family","value":{"kind":"literal","value":1}}
    ]}));
    let mut g = game(&source);
    step(&mut g, json!([]), json!([]));
    assert_eq!(g.data.teams["family"].score, 999_996.0);
}
#[test]
fn timeout_is_external_revision_bound_and_rejects_aba_turns() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["phases"][0]["turnDurationTicks"] = json!(3);
    source["actions"].as_array_mut().unwrap().push(json!({"id":"play-card","trigger":"input","allowedRoles":["player"],"phaseIds":["play"],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"score","teamId":"family","value":{"kind":"literal","value":1}},{"kind":"turn","player":{"kind":"literal","value":{"kind":"player-ref","slot":2}}}]}));
    let mut g = game(&source);
    assert_eq!(g.data.current_player, Some(1));
    let early = json!({"kind":"turn-timeout","playerSlot":1,"seatEpoch":1,"expectedRevision":0,"deadlineTick":3});
    let a = step(&mut g, json!([]), json!([early]));
    assert!(!a.event_outcomes[0].accepted);
    step(&mut g, json!([]), json!([]));
    // Merely passing time cannot change the turn, and an expired player cannot act.
    let expired = step(
        &mut g,
        json!([command(1, 0, "play-card", 1, None)]),
        json!([]),
    );
    assert!(!expired.outcomes[0].accepted);
    assert_eq!(g.data.current_player, Some(1));
    let timeout = json!({"kind":"turn-timeout","playerSlot":1,"seatEpoch":1,"expectedRevision":g.data.revision,"deadlineTick":3});
    let accepted = step(&mut g, json!([]), json!([timeout.clone()]));
    assert!(accepted.event_outcomes[0].accepted);
    assert_eq!(g.data.current_player, Some(2));
    let revision = g.data.revision;
    let duplicate = step(&mut g, json!([]), json!([timeout]));
    assert!(!duplicate.event_outcomes[0].accepted);
    assert_eq!(g.data.revision, revision);
    let wrong_player = step(
        &mut g,
        json!([command(2, revision, "play-card", 1, None)]),
        json!([]),
    );
    assert!(!wrong_player.outcomes[0].accepted);
    assert_eq!(
        nullable(
            &projection::private(&g.program, &g.data, 1)
                .unwrap()
                .last_input_seq
        ),
        None
    );
    for _ in 0..3 {
        let deadline = g.data.turn_deadline.unwrap();
        while g.data.tick + 1 < deadline {
            step(&mut g, json!([]), json!([]));
        }
        let event = json!({"kind":"turn-timeout","playerSlot":g.data.current_player.unwrap(),"seatEpoch":1,"expectedRevision":g.data.revision,"deadlineTick":deadline});
        assert!(step(&mut g, json!([]), json!([event])).event_outcomes[0].accepted);
    }
    assert_eq!(g.data.current_player, Some(1));
    let stale = step(
        &mut g,
        json!([command(3, 0, "play-card", 1, None)]),
        json!([]),
    );
    assert!(!stale.outcomes[0].accepted);
    assert_eq!(g.data.teams["family"].score, 0.0);
    let valid = command(4, g.data.revision, "play-card", 1, None);
    assert!(step(&mut g, json!([valid]), json!([])).outcomes[0].accepted);
    assert_eq!(g.data.teams["family"].score, 1.0);
}

fn shot_rules(dimension: &str, wall: bool) -> Value {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/2d-race.json")).unwrap();
    source["dimension"] = json!(dimension);
    source["mode"] = json!("competitive-action");
    source["enabledModes"] = json!(["competitive-action"]);
    source["phases"][0]["mode"] = json!("competitive-action");
    let hero = source["entities"][0].clone();
    let mut blocker = hero.clone();
    blocker["id"] = json!("blocker");
    blocker["owner"] = json!("world");
    blocker["maxInstances"] = json!(1);
    blocker["fields"] = json!([]);
    blocker["controller"] = json!("none");
    blocker["bodyKind"] = json!("static");
    source["entities"] = json!([hero, blocker]);
    let mut positions = vec![
        json!({"entityId":1,"generation":1,"definitionId":"hero","ownerSlot":1,"position":[0,0,0],"rotation":[0,0,0,1],"fields":[],"playerBinding":true}),
        json!({"entityId":2,"generation":1,"definitionId":"hero","ownerSlot":2,"position":[4,0,0],"rotation":[0,0,0,1],"fields":[],"playerBinding":true}),
    ];
    if wall {
        positions.push(json!({"entityId":10,"generation":1,"definitionId":"blocker","ownerSlot":null,"position":[2,0,0],"rotation":[0,0,0,1],"fields":[],"playerBinding":false}));
    }
    source["initialState"]["entities"] = json!(positions);
    source["assets"] = json!([{"id":"round","kind":"sphere","radius":0.5}]);
    source["actions"] = json!([{"id":"shoot","trigger":"input","allowedRoles":["player"],"phaseIds":["play"],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"hitscan","actorDefinitionId":"hero","targetDefinitionId":"hero","iteratorId":"hit","direction":[{"kind":"literal","value":1},{"kind":"literal","value":0},{"kind":"literal","value":0}],"maxDistance":10,"cooldownTicks":3,"onHit":[{"kind":"score","teamId":"family","value":{"kind":"literal","value":1}}]}]}]);
    if dimension == "3d" {
        source["entities"][0]["controller"] = json!("free-3d");
    }
    source
}

#[test]
fn only_fixed_reactions_can_run_outside_the_current_turn() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    let reaction = json!({"id":"hello","trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"reaction","choiceId":1}]});
    let mut mixed = reaction.clone();
    mixed["id"] = json!("mixed");
    mixed["effects"]
        .as_array_mut()
        .unwrap()
        .push(json!({"kind":"score","teamId":"family","value":{"kind":"literal","value":1}}));
    let mut random = reaction.clone();
    random["id"] = json!("random-condition");
    random["condition"] = json!({"kind":"binary","op":"lte","left":{"kind":"literal","value":0},"right":{"kind":"random","stream":"public","minimum":0,"maximum":1}});
    source["actions"]
        .as_array_mut()
        .unwrap()
        .extend([reaction, mixed, random]);
    let mut g = game(&source);
    let before = canonical::json(&g.data.public_rng.public_state()).unwrap();
    for (index, action) in ["hello", "mixed", "random-condition"].iter().enumerate() {
        let frame = json!({"version":1,"tick":index+1,"hostSlot":1,"events":[],"commands":[],"inputs":[{"playerSlot":2,"seatEpoch":1,"seq":index+1,"tick":index+1,"action":action,"values":[]}]});
        let result = g.step(b::parse_kernel_frame(&frame).unwrap()).unwrap();
        assert_eq!(result.outcomes[0].accepted, index == 0);
        assert_eq!(g.data.current_player, Some(1));
    }
    assert_eq!(g.data.teams["family"].score, 0.0);
    assert_eq!(
        canonical::json(&g.data.public_rng.public_state()).unwrap(),
        before
    );
}

#[test]
fn an_ended_round_can_restart_after_the_last_turn_deadline_and_restore() {
    let mut source: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules/cards.json")).unwrap();
    source["phases"][0]["turnDurationTicks"] = json!(3);
    for (id, operation) in [("end", "end"), ("restart", "start")] {
        source["actions"].as_array_mut().unwrap().push(json!({"id":id,"trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"round","operation":operation}]}));
    }
    let mut g = game(&source);
    let frame = |tick: u32, player: u32, action: &str| {
        b::parse_kernel_frame(&json!({"version":1,"tick":tick,"hostSlot":1,"commands":[],"events":[],"inputs":[{"playerSlot":player,"seatEpoch":1,"seq":tick,"tick":tick,"action":action,"values":[]}]})).unwrap()
    };
    assert!(g.step(frame(1, 1, "end")).unwrap().outcomes[0].accepted);
    for _ in 0..5 {
        step(&mut g, json!([]), json!([]));
    }
    assert!(g.data.finished && g.data.tick > g.data.turn_deadline.unwrap());
    let checkpoint = g.checkpoint().unwrap();
    let mut restored = game(&source);
    restored.restore(&checkpoint).unwrap();
    let original = g.step(frame(7, 2, "restart")).unwrap();
    assert!(original.outcomes[0].accepted);
    assert_eq!(
        canonical::json(&original).unwrap(),
        canonical::json(&restored.step(frame(7, 2, "restart")).unwrap()).unwrap()
    );
    let next = step(&mut g, json!([]), json!([]));
    assert_eq!(next.public_state.round, 2);
    assert!(g.data.round_ready && !g.data.finished);
    assert_eq!(g.data.current_player, Some(1));
    assert_eq!(g.data.turn_deadline, Some(11));
}

#[test]
fn rewind_never_crosses_a_round_or_an_aba_phase_boundary() {
    for dimension in ["2d", "3d"] {
        let mut source = shot_rules(dimension, false);
        for (id, effect) in [
            ("end", json!({"kind":"round","operation":"end"})),
            ("restart", json!({"kind":"round","operation":"start"})),
        ] {
            source["actions"].as_array_mut().unwrap().push(json!({"id":id,"trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[effect]}));
        }
        let mut g = game(&source);
        step(&mut g, json!([command(1, 0, "end", 1, None)]), json!([]));
        let restart = command(2, g.data.revision, "restart", 2, None);
        assert!(step(&mut g, json!([restart]), json!([])).outcomes[0].accepted);
        step(&mut g, json!([]), json!([]));
        let old_round = command(3, g.data.revision, "shoot", 1, Some(0));
        assert!(
            !step(&mut g, json!([old_round]), json!([])).outcomes[0].accepted,
            "old round {dimension}"
        );
        assert_eq!(g.data.teams["family"].score, 0.0);

        let mut source = shot_rules(dimension, false);
        let mut other = source["phases"][0].clone();
        other["id"] = json!("other");
        source["phases"].as_array_mut().unwrap().push(other);
        source["actions"][0]["phaseIds"] = json!([]);
        for (id, phase) in [("next", "other"), ("back", "play")] {
            source["actions"].as_array_mut().unwrap().push(json!({"id":id,"trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":[],"condition":{"kind":"literal","value":true},"effects":[{"kind":"phase","phaseId":phase}]}));
        }
        let mut g = game(&source);
        step(&mut g, json!([command(1, 0, "next", 1, None)]), json!([]));
        let back = command(2, g.data.revision, "back", 1, None);
        step(&mut g, json!([back]), json!([]));
        let old_phase = command(3, g.data.revision, "shoot", 1, Some(0));
        assert!(
            !step(&mut g, json!([old_phase]), json!([])).outcomes[0].accepted,
            "old phase {dimension}"
        );
        let current_phase = command(4, g.data.revision, "shoot", 1, Some(2));
        assert!(step(&mut g, json!([current_phase]), json!([])).outcomes[0].accepted);
        assert_eq!(g.data.teams["family"].score, 1.0);
    }
}
#[test]
fn rewind_is_bounded_occluded_immutable_deduplicated_and_preserved_by_restore() {
    for dimension in ["2d", "3d"] {
        let source = shot_rules(dimension, false);
        let mut g = game(&source);
        step(&mut g, json!([]), json!([]));
        // The target moves after tick zero. The query must use old geometry, without rewinding live state.
        g.data.entity_mut(2).unwrap().position = [4.0, 4.0, 0.0];
        let shot = command(1, g.data.revision, "shoot", 1, Some(0));
        let result = step(&mut g, json!([shot.clone()]), json!([]));
        assert!(result.outcomes[0].accepted, "{dimension}");
        assert_eq!(g.data.teams["family"].score, 1.0);
        assert_eq!(g.data.entity(2).unwrap().position[1], 4.0);
        let checkpoint = g.checkpoint().unwrap();
        let mut restored = game(&source);
        restored.restore(&checkpoint).unwrap();
        let duplicate_command = command(2, g.data.revision, "shoot", 1, Some(0));
        let duplicate = step(&mut g, json!([duplicate_command.clone()]), json!([]));
        let restored_duplicate = step(&mut restored, json!([duplicate_command]), json!([]));
        assert_eq!(
            canonical::json(&duplicate).unwrap(),
            canonical::json(&restored_duplicate).unwrap()
        );
        assert!(!duplicate.outcomes[0].accepted);
        assert_eq!(g.data.teams["family"].score, 1.0);
        let future = command(3, g.data.revision, "shoot", 1, Some(1000));
        assert!(!step(&mut g, json!([future]), json!([])).outcomes[0].accepted);
        for _ in 0..7 {
            step(&mut g, json!([]), json!([]));
        }
        let old = command(4, g.data.revision, "shoot", 1, Some(0));
        assert!(!step(&mut g, json!([old]), json!([])).outcomes[0].accepted);
        let old_tick = restored.data.tick;
        assert!(old_tick > 0);
        assert_eq!(restored.data.teams["family"].score, 1.0);
        let mut blocked = game(&shot_rules(dimension, true));
        let miss = step(
            &mut blocked,
            json!([command(1, 0, "shoot", 1, Some(0))]),
            json!([]),
        );
        assert!(miss.outcomes[0].accepted);
        assert_eq!(blocked.data.teams["family"].score, 0.0);
        let mut future_game = game(&source);
        assert!(
            !step(
                &mut future_game,
                json!([command(1, 0, "shoot", 1, Some(1000))]),
                json!([])
            )
            .outcomes[0]
                .accepted
        );
        let mut duplicate_game = game(&source);
        let original = command(1, 0, "shoot", 1, Some(0));
        step(&mut duplicate_game, json!([original.clone()]), json!([]));
        for _ in 0..3 {
            step(&mut duplicate_game, json!([]), json!([]));
        }
        let mut redelivery = original;
        redelivery["cursor"] = json!(2);
        redelivery["expectedRevision"] = json!(duplicate_game.data.revision);
        redelivery["authorizedRewindTick"] = json!(duplicate_game.data.tick);
        assert!(!step(&mut duplicate_game, json!([redelivery]), json!([])).outcomes[0].accepted);
        assert_eq!(duplicate_game.data.teams["family"].score, 1.0);
    }
}
