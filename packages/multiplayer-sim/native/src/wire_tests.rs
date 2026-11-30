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
        r#"{"version":1.0,"tick":0.0,"revision":0.0,"playerSlot":1.0,"seatEpoch":1.0,"lastInputSeq":null,"entities":[]}"#,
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

#[test]
fn confirmed_decimal_roundtrip_preserves_every_f64_bit() {
    for original in [
        -0.015324534848332405_f64,
        1.0000000000000002,
        0.10000000000000002,
    ] {
        let encoded = super::canonical::json(&original).unwrap();
        let parsed: Value = serde_json::from_slice(&encoded).unwrap();
        assert_eq!(parsed.as_f64().unwrap().to_bits(), original.to_bits());
    }
}

#[test]
fn compiled_metadata_preserves_every_constraint_from_the_owner_schemas() {
    use wire::{Literal, Schema};
    fn literal(v: &Literal) -> Value {
        match v {
            Literal::Null => Value::Null,
            Literal::Boolean(v) => json!(v),
            Literal::Number(v) => json!(v),
            Literal::Text(v) => json!(v),
        }
    }
    fn schema(v: &Schema) -> Value {
        match v {
            Schema::Ref(name) => json!({"$ref":format!("#/$defs/{name}")}),
            Schema::Const(v) => json!({"const":literal(v)}),
            Schema::Enum(values) => json!({"enum":values.iter().map(literal).collect::<Vec<_>>()}),
            Schema::AnyOf(values) => json!({"anyOf":values.iter().map(schema).collect::<Vec<_>>()}),
            Schema::Null => json!({"type":"null"}),
            Schema::Boolean => json!({"type":"boolean"}),
            Schema::Number {
                integer,
                minimum,
                maximum,
            } => {
                let mut value = json!({"type":if *integer{"integer"}else{"number"}});
                if let Some(min) = minimum {
                    value["minimum"] = json!(min);
                }
                if let Some(max) = maximum {
                    value["maximum"] = json!(max);
                }
                value
            }
            Schema::Text {
                minimum,
                maximum,
                pattern,
            } => {
                let mut value = json!({"type":"string"});
                if let Some(min) = minimum {
                    value["minLength"] = json!(min);
                }
                if let Some(max) = maximum {
                    value["maxLength"] = json!(max);
                }
                if let Some(pattern) = pattern {
                    value["pattern"] = json!(pattern);
                }
                value
            }
            Schema::Array {
                minimum,
                maximum,
                items,
            } => {
                json!({"type":"array","minItems":minimum,"maxItems":maximum,"items":schema(items)})
            }
            Schema::Object(fields) => {
                json!({"type":"object","additionalProperties":false,"required":fields.iter().map(|(key,_)|key).collect::<Vec<_>>(),"properties":fields.iter().map(|(key,value)|(key.to_string(),schema(value))).collect::<serde_json::Map<_,_>>()})
            }
        }
    }
    // All properties are required by the qualified subset. Their set, unlike effect/union order,
    // has no semantic ordering. No other array is sorted or removed for this comparison.
    fn required_set(value: &mut Value) {
        match value {
            Value::Object(fields) => {
                if let Some(Value::Array(required)) = fields.get_mut("required") {
                    required.sort_by(|a, b| a.as_str().cmp(&b.as_str()));
                }
                for child in fields.values_mut() {
                    required_set(child);
                }
            }
            Value::Array(values) => {
                for child in values {
                    required_set(child)
                }
            }
            _ => (),
        }
    }
    let owner: Value = serde_json::from_str(include_str!("schema_bundle.generated.json")).unwrap();
    for (name, source) in owner.as_object().unwrap() {
        let mut source = source.clone();
        required_set(&mut source);
        let compiled = schema(bindings::compiled_schema(name).unwrap());
        assert_eq!(
            super::canonical::json(&compiled).unwrap(),
            super::canonical::json(&source).unwrap(),
            "{name}"
        );
    }
}
