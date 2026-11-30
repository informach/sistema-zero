use super::{bindings_generated as bindings, wire};
use serde::Deserialize;
use serde_json::{json, Value};

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Case {
    id: String,
    root: String,
    valid: bool,
    value: Value,
}

#[test]
fn shared_corpus_has_identical_decisions_and_real_typed_bindings() {
    let cases: Vec<Case> =
        serde_json::from_str(include_str!("../../tests/fixtures/rule-wire-corpus.json")).unwrap();
    assert!(cases.len() >= 20);
    for case in cases {
        let accepted = match case.root.as_str() {
            "RulesArtifact" => bindings::parse_rules_artifact(&case.value).is_ok(),
            "PublicState" => bindings::parse_public_state(&case.value).is_ok(),
            "PrivateState" => bindings::parse_private_state(&case.value).is_ok(),
            _ => panic!("Raiz desconhecida"),
        };
        assert_eq!(accepted, case.valid, "{}", case.id);
    }
}
#[test]
fn nullable_fields_are_required_and_numeric_integer_tokens_agree_with_javascript() {
    let value: Value = serde_json::from_str(
        r#"{"version":1.0,"tick":0.0,"revision":0.0,"playerSlot":1.0,"seatEpoch":1.0,"entities":[]}"#,
    )
    .unwrap();
    let parsed = bindings::parse_private_state(&value).unwrap();
    assert_eq!(parsed.player_slot.0, 1);
    assert!(bindings::parse_public_state(&json!({"version":1,"tick":0,"revision":0,"phaseId":"play","mode":"cooperative","globals":[],"entities":[]})).is_err());
}
#[test]
fn preflight_bounds_recursion_before_schema_or_serde() {
    let mut value = json!(true);
    for _ in 0..65 {
        value = json!([value]);
    }
    assert_eq!(
        wire::validate("RulesArtifact", &value).unwrap_err().reason,
        "budget"
    );
}
