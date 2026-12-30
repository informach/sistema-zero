//! O controle que fica sem dono (29/12/2026): quando ninguém mais pode mandar a soltura da seta, o
//! kernel solta o controle sozinho.
//!
//! - **O fim da rodada** (`result` ou `round end`): depois do fim o kernel recusa o efeito `control`,
//!   da entrada e das regras. Antes, a velocidade do último controle ficava e o personagem seguia
//!   andando para sempre na mesma direção (a corrida do Turtle no e2e da MP-51,
//!   `docs/qa/multiplayer/MP-51-E2E-E-NATIVO-20261229.md`).
//! - **A fase de turnos que vem de uma fase sem vez** (o híbrido): todos andavam; a vez fica com a
//!   primeira vaga e a seta das outras é recusada, inclusive a soltura (o corte da MP-34; a troca de
//!   vez já soltava desde o lote C2 do passo 3).
use super::{bindings_generated as b, canonical, session::Simulation};
use serde_json::{json, Value};

const SPEED: f64 = 5.0;

fn game(source: &str) -> Simulation {
    let init = json!({"version":1,"rules":source,"rulesHash":canonical::hash_text(source.as_bytes()),"kernelHash":"a".repeat(64),"simulationId":"a0000000-0000-4000-8000-000000000002","seed":{"public":[11,22,55,66],"private":[33,44,77,88,99,111,222,333]},"players":[1,2,3,4],"hostSlot":1});
    Simulation::new(b::parse_kernel_init(&init).unwrap()).unwrap()
}

/// O personagem de cada vaga: `top-down` sem gravidade (o andar é tudo o que o move) ou
/// `platformer` com gravidade e sem chão (cai enquanto anda).
#[derive(Clone, Copy, PartialEq)]
enum Hero {
    TopDown,
    Falling,
}

fn phase(id: &str, mode: &str, next: Option<&str>, after: Option<u32>) -> Value {
    let transition = match after {
        Some(ticks) => {
            json!({"kind":"binary","op":"lte","left":{"kind":"literal","value":ticks},"right":{"kind":"phase-elapsed-ticks"}})
        }
        None => json!({"kind":"literal","value":false}),
    };
    let turn = if mode == "turn-based" {
        json!(300)
    } else {
        Value::Null
    };
    json!({"id":id,"mode":mode,"turnDurationTicks":turn,"joinPolicy":"lobby-only","nextPhaseId":next,"transition":transition})
}

/// Heróis das vagas 1 e 2 (entidades 1 e 2) e a caixa do mundo (entidade 20), que uma regra de tick
/// empurra enquanto a rodada não acabou. `andar` é a seta; `fim` dá o resultado (vencedor 1);
/// `acabar` encerra a rodada sem vencedor; `recomecar` abre a rodada seguinte.
fn rules(dimension: &str, mode: &str, phases: Value, hero: Hero) -> String {
    let three = dimension == "3d";
    let body = |gravity: f64| json!({"sensor":false,"gravityScale":gravity,"friction":0,"restitution":0,"linearDamping":0,"angularDamping":0,"moveSpeed":SPEED,"jumpSpeed":0,"maxSpeed":20});
    let collider = json!([{"id":"corpo","assetId":"forma","position":[0,0,0],"rotation":[0,0,0,1]}]);
    let (controller, gravity) = match hero {
        Hero::TopDown => ("top-down", 0.0),
        Hero::Falling => ("platformer", 1.0),
    };
    let heroi = json!({"id":"heroi","owner":"player","bodyKind":"dynamic","controller":controller,"maxInstances":4,
        "fields":[],"physics":body(gravity),"colliders":collider});
    let caixa = json!({"id":"caixa","owner":"world","bodyKind":"dynamic","controller":"top-down","maxInstances":1,
        "fields":[],"physics":body(0.0),"colliders":collider});
    let control = |target: Value, x: Value| json!({"kind":"control","target":target,"axes":[x,{"kind":"literal","value":0},{"kind":"literal","value":0}],"jump":{"kind":"literal","value":false}});
    let input = |id: &str, arguments: Value, effects: Value| json!({"id":id,"trigger":"input","allowedRoles":["player"],"phaseIds":[],"arguments":arguments,"condition":{"kind":"literal","value":true},"effects":effects});
    let andar = input(
        "andar",
        json!([{"id":"x","valueType":{"kind":"number","minimum":-1,"maximum":1}}]),
        json!([control(json!({"kind":"actor","definitionId":"heroi"}), json!({"kind":"argument","argumentId":"x"}))]),
    );
    let fim = input(
        "fim",
        json!([]),
        json!([{"kind":"result","winner":{"kind":"literal","value":{"kind":"player-ref","slot":1}}}]),
    );
    let acabar = input("acabar", json!([]), json!([{"kind":"round","operation":"end"}]));
    let recomecar = input("recomecar", json!([]), json!([{"kind":"round","operation":"start"}]));
    let empurra = json!({"id":"empurra","trigger":"tick","allowedRoles":[],"phaseIds":[],"arguments":[],
        "condition":{"kind":"unary","op":"not","value":{"kind":"round-finished"}},
        "effects":[control(json!({"kind":"fixed","entityId":20,"generation":1}), json!({"kind":"literal","value":1}))]});
    let place = |id: u32, definition: &str, x: f64, owner: Option<u32>| {
        json!({"entityId":id,"generation":1,"definitionId":definition,"ownerSlot":owner,"position":[x,0,0],"rotation":[0,0,0,1],"fields":[],"playerBinding":owner.is_some()})
    };
    let enabled = phases
        .as_array()
        .unwrap()
        .iter()
        .map(|p| p["mode"].clone())
        .collect::<Vec<_>>();
    let half = if three {
        json!([0.5, 0.5, 0.5])
    } else {
        json!([0.5, 0.5, 0])
    };
    let rules = json!({
        "version":1,"abiVersion":1,"protocolVersion":1,"limitsVersion":1,"compilerVersion":"1.0.0",
        "dimension":dimension,"mode":mode,"enabledModes":enabled,
        "phases":phases.clone(),"initialPhaseId":phases[0]["id"].clone(),
        "entities":[heroi,caixa],"globals":[],"teams":[],"objectives":[],
        "actions":[andar,fim,acabar,recomecar,empurra],
        "initialState":{"entities":[place(1,"heroi",0.0,Some(1)),place(2,"heroi",10.0,Some(2)),place(20,"caixa",-10.0,None)],"globals":[]},
        "assets":[{"kind":"box","id":"forma","halfExtents":half}]
    });
    serde_json::to_string(&rules).unwrap()
}

struct Match {
    game: Simulation,
    seq: u32,
}
impl Match {
    fn new(source: &str) -> Self {
        Self {
            game: game(source),
            seq: 0,
        }
    }
    /// Um tick com as entradas `(vaga, ação, valores)`; devolve se cada uma foi aceita.
    fn step(&mut self, inputs: &[(u32, &str, Value)]) -> Vec<bool> {
        let tick = self.game.data.tick + 1;
        let inputs = inputs
            .iter()
            .map(|(slot, action, values)| {
                self.seq += 1;
                json!({"playerSlot":slot,"seatEpoch":1,"seq":self.seq,"tick":tick,"action":action,"values":values})
            })
            .collect::<Vec<_>>();
        let frame = b::parse_kernel_frame(&json!({"version":1,"tick":tick,"hostSlot":1,"inputs":inputs,"commands":[],"events":[]})).unwrap();
        let result = self.game.step(frame).unwrap();
        result.outcomes.iter().map(|o| o.accepted).collect()
    }
    fn velocity(&self, id: u32) -> [f64; 3] {
        self.game.data.entity(id).unwrap().velocity
    }
    fn position(&self, id: u32) -> [f64; 3] {
        self.game.data.entity(id).unwrap().position
    }
}

fn same(a: [f64; 3], b: [f64; 3]) -> bool {
    a.iter().zip(b).all(|(x, y)| (x - y).abs() < 1e-9)
}

/// As duas vagas seguram a seta (a 2 para a esquerda), a vaga 1 encerra a rodada e segue segurando
/// a seta: o andar de tudo para no tick do fim e nada se move depois; o vencedor e o placar ficam.
fn walk_then_end(dimension: &str, mode: &str, end: &str) {
    let source = rules(
        dimension,
        mode,
        json!([phase("play", mode, None, None)]),
        Hero::TopDown,
    );
    let mut m = Match::new(&source);
    let turns = mode == "turn-based";
    for _ in 0..10 {
        let accepted = m.step(&[(1, "andar", json!([1])), (2, "andar", json!([-1]))]);
        // Nos turnos, a vez é da vaga 1: a seta da 2 é recusada.
        assert_eq!(accepted, vec![true, !turns]);
    }
    assert_eq!(m.velocity(1)[0], SPEED);
    assert_eq!(m.velocity(2)[0], if turns { 0.0 } else { -SPEED });
    assert_eq!(m.velocity(20)[0], SPEED);

    // Uma entrada por vaga em cada tick: o fim vai no lugar da seta, que volta logo depois.
    assert_eq!(m.step(&[(1, end, json!([]))]), vec![true]);
    assert!(m.game.data.finished);
    for id in [1, 2, 20] {
        assert_eq!(m.velocity(id), [0.0; 3], "{dimension} {mode} {end}: entidade {id}");
    }
    let stopped = [m.position(1), m.position(2), m.position(20)];
    for _ in 0..30 {
        // Depois do fim, a seta segurada é recusada (como antes) e ninguém anda.
        let accepted = m.step(&[(1, "andar", json!([1])), (2, "andar", json!([-1]))]);
        assert_eq!(accepted, vec![false, false]);
    }
    for (index, id) in [1, 2, 20].into_iter().enumerate() {
        assert!(
            same(m.position(id), stopped[index]),
            "{dimension} {mode} {end}: a entidade {id} andou depois do fim: {:?} -> {:?}",
            stopped[index],
            m.position(id)
        );
    }
    assert_eq!(
        m.game.data.winner,
        if end == "fim" { Some(1) } else { None }
    );

    // A rodada seguinte: a seta volta a andar e a caixa volta a ser empurrada.
    assert_eq!(m.step(&[(1, "recomecar", json!([]))]), vec![true]);
    m.step(&[]);
    assert!(!m.game.data.finished);
    assert_eq!(m.step(&[(1, "andar", json!([1]))]), vec![true]);
    m.step(&[]);
    assert_eq!(m.velocity(1)[0], SPEED);
    assert_eq!(m.velocity(20)[0], SPEED);
    assert!(m.position(1)[0] > stopped[0][0]);
}

#[test]
fn round_result_stops_every_control_in_2d_action() {
    walk_then_end("2d", "competitive-action", "fim");
}

#[test]
fn round_result_stops_every_control_in_2d_turns() {
    walk_then_end("2d", "turn-based", "fim");
}

#[test]
fn round_end_stops_every_control_in_2d_cooperation() {
    walk_then_end("2d", "cooperative", "acabar");
}

#[test]
fn round_end_stops_every_control_in_3d_action() {
    walk_then_end("3d", "competitive-action", "acabar");
}

#[test]
fn round_result_stops_every_control_in_3d_turns() {
    walk_then_end("3d", "turn-based", "fim");
}

#[test]
fn round_end_stops_every_control_in_3d_turns() {
    walk_then_end("3d", "turn-based", "acabar");
}

/// O plataforma com gravidade e sem chão: no fim, o andar para e a queda (da física) continua.
fn falling_hero_keeps_falling(dimension: &str, mode: &str) {
    let source = rules(
        dimension,
        mode,
        json!([phase("play", mode, None, None)]),
        Hero::Falling,
    );
    let mut m = Match::new(&source);
    for _ in 0..10 {
        m.step(&[(1, "andar", json!([1]))]);
    }
    assert_eq!(m.velocity(1)[0], SPEED);
    assert_eq!(m.step(&[(1, "fim", json!([]))]), vec![true]);
    let at_end = m.velocity(1);
    assert_eq!(at_end[0], 0.0);
    assert_eq!(at_end[2], 0.0);
    assert!(at_end[1] < 0.0, "{dimension}: a queda parou no fim: {at_end:?}");
    let x = m.position(1)[0];
    let y = m.position(1)[1];
    for _ in 0..10 {
        m.step(&[(1, "andar", json!([1]))]);
    }
    assert!((m.position(1)[0] - x).abs() < 1e-9);
    assert!(m.position(1)[1] < y);
    assert!(m.velocity(1)[1] < at_end[1]);
}

#[test]
fn at_the_end_the_walk_stops_and_the_fall_goes_on_in_2d() {
    falling_hero_keeps_falling("2d", "competitive-action");
}

#[test]
fn at_the_end_the_walk_stops_and_the_fall_goes_on_in_3d() {
    falling_hero_keeps_falling("3d", "turn-based");
}

/// O híbrido: na cooperação as duas vagas andam; quando a fase de turnos começa, a vez é da vaga 1
/// e a 2, que segue segurando a seta (recusada fora da vez), para no tick da troca de fase. A
/// vaga 1, com a vez, continua andando.
fn turns_phase_after_cooperation(dimension: &str) {
    let phases = json!([
        phase("juntos", "cooperative", Some("vez"), Some(10)),
        phase("vez", "turn-based", None, None)
    ]);
    // O modo da regra é o dominante (a cooperação), como o Core escreve.
    let source = rules(dimension, "cooperative", phases, Hero::TopDown);
    let mut m = Match::new(&source);
    let hold = [(1, "andar", json!([1])), (2, "andar", json!([-1]))];
    loop {
        // A troca de fase vem no fim do tick: a seta da vaga 2 ainda valeu nele.
        assert_eq!(m.step(&hold), vec![true, true]);
        if m.game.data.phase != "juntos" {
            break;
        }
        assert_eq!(m.velocity(2)[0], -SPEED);
    }
    assert_eq!(m.game.data.current_player, Some(1));
    assert_eq!(m.velocity(1)[0], SPEED);
    assert_eq!(m.velocity(2), [0.0; 3], "{dimension}: a vaga 2 seguiu andando fora da vez");
    let waiting = m.position(2);
    let walking = m.position(1)[0];
    for _ in 0..30 {
        assert_eq!(m.step(&hold), vec![true, false]);
    }
    assert!(
        same(m.position(2), waiting),
        "{dimension}: a vaga 2 andou na vez da 1"
    );
    assert!(m.position(1)[0] > walking + 1.0);
}

#[test]
fn turns_phase_after_cooperation_releases_who_waits_in_2d() {
    turns_phase_after_cooperation("2d");
}

#[test]
fn turns_phase_after_cooperation_releases_who_waits_in_3d() {
    turns_phase_after_cooperation("3d");
}
