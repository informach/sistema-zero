//! Validação estrutural do contrato gerado. Semântica e autorização são verificações adicionais.
use super::bindings_generated as bindings;
use serde::{de::DeserializeOwned, Deserialize, Deserializer, Serialize, Serializer};
use serde_json::{Map, Value};
use std::sync::OnceLock;

#[derive(Debug, Clone, PartialEq)]
pub struct ShapeError {
    pub path: String,
    pub reason: &'static str,
}
fn error(path: &str, reason: &'static str) -> ShapeError {
    ShapeError {
        path: path.into(),
        reason,
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum Nullable<T> {
    Value(T),
    Null(()),
}
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ConstU32<const N: u32>;
impl<const N: u32> Serialize for ConstU32<N> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_u32(N)
    }
}
impl<'de, const N: u32> Deserialize<'de> for ConstU32<N> {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = u32::deserialize(deserializer)?;
        if value == N {
            Ok(Self)
        } else {
            Err(serde::de::Error::custom("Versão inválida"))
        }
    }
}
fn schemas() -> &'static Value {
    static SCHEMAS: OnceLock<Value> = OnceLock::new();
    SCHEMAS.get_or_init(|| {
        serde_json::from_str(include_str!("schema_bundle.generated.json"))
            .expect("Schema gerado inválido")
    })
}
fn string_bytes(value: &str) -> usize {
    serde_json::to_string(value).expect("String JSON").len()
}
fn preflight(
    value: &Value,
    nodes: &mut usize,
    depth: usize,
    max_nodes: usize,
) -> Result<usize, ShapeError> {
    *nodes += 1;
    if *nodes > max_nodes || depth > bindings::MAX_JSON_DEPTH {
        return Err(error("$", "budget"));
    }
    Ok(match value {
        Value::Null => 4,
        Value::Bool(v) => {
            if *v {
                4
            } else {
                5
            }
        }
        Value::Number(_) => 24,
        Value::String(v) => string_bytes(v),
        Value::Array(values) => {
            let mut bytes = 2 + values.len().saturating_sub(1);
            for child in values {
                bytes += preflight(child, nodes, depth + 1, max_nodes)?;
            }
            bytes
        }
        Value::Object(values) => {
            let mut bytes = 2 + values.len().saturating_sub(1);
            for (key, child) in values {
                bytes += string_bytes(key) + 1 + preflight(child, nodes, depth + 1, max_nodes)?;
            }
            bytes
        }
    })
}
fn scalar_equal(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Number(a), Value::Number(b)) => a.as_f64() == b.as_f64(),
        _ => a == b,
    }
}
fn pattern_matches(pattern: &str, value: &str) -> bool {
    let mut chars = value.chars();
    let first = chars.next();
    match pattern {
        "^[a-z][a-z0-9_-]*$" => {
            first.is_some_and(|c| c.is_ascii_lowercase())
                && chars
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_' || c == '-')
        }
        "^[0-9][A-Za-z0-9.!+_-]*$" => {
            first.is_some_and(|c| c.is_ascii_digit())
                && chars.all(|c| c.is_ascii_alphanumeric() || ".!+_-".contains(c))
        }
        _ => panic!("Pattern não qualificado"),
    }
}
fn check(schema: &Value, value: &Value, path: &str) -> Result<(), ShapeError> {
    if let Some(reference) = schema["$ref"].as_str() {
        return check(&schemas()[&reference[8..]], value, path);
    }
    if let Some(expected) = schema.get("const") {
        return if scalar_equal(value, expected) {
            Ok(())
        } else {
            Err(error(path, "shape"))
        };
    }
    if let Some(options) = schema["enum"].as_array() {
        return if options.iter().any(|v| scalar_equal(v, value)) {
            Ok(())
        } else {
            Err(error(path, "shape"))
        };
    }
    if let Some(branches) = schema["anyOf"].as_array() {
        let mut best = error(path, "shape");
        for branch in branches {
            match check(branch, value, path) {
                Ok(()) => return Ok(()),
                Err(issue) => {
                    if issue.path.len() > best.path.len() {
                        best = issue
                    }
                }
            }
        }
        return Err(best);
    }
    let valid = match schema["type"].as_str().expect("Tipo do schema") {
        "null" => value.is_null(),
        "boolean" => value.is_boolean(),
        "number" | "integer" => value.as_f64().is_some_and(|v| {
            v.is_finite()
                && (schema["type"] != "integer" || v.fract() == 0.0)
                && schema["minimum"].as_f64().is_none_or(|min| v >= min)
                && schema["maximum"].as_f64().is_none_or(|max| v <= max)
        }),
        "string" => value.as_str().is_some_and(|v| {
            let length = v.chars().count() as u64;
            schema["minLength"].as_u64().is_none_or(|n| length >= n)
                && schema["maxLength"].as_u64().is_none_or(|n| length <= n)
                && schema["pattern"]
                    .as_str()
                    .is_none_or(|pattern| pattern_matches(pattern, v))
        }),
        "array" => {
            let Some(values) = value.as_array() else {
                return Err(error(path, "shape"));
            };
            let length = values.len() as u64;
            if schema["minItems"].as_u64().is_some_and(|n| length < n)
                || schema["maxItems"].as_u64().is_some_and(|n| length > n)
            {
                false
            } else {
                for (index, child) in values.iter().enumerate() {
                    check(&schema["items"], child, &format!("{path}[{index}]"))?;
                }
                true
            }
        }
        "object" => {
            let Some(values) = value.as_object() else {
                return Err(error(path, "shape"));
            };
            let properties = schema["properties"]
                .as_object()
                .expect("Propriedades do schema");
            for (key, child_schema) in properties {
                if let Some(expected) = child_schema.get("const") {
                    if values.get(key).is_none_or(|v| !scalar_equal(v, expected)) {
                        return Err(error(&format!("{path}.{key}"), "shape"));
                    }
                }
            }
            if values.len() != properties.len() {
                false
            } else {
                for (key, child_schema) in properties {
                    let at = format!("{path}.{key}");
                    let child = values.get(key).ok_or_else(|| error(&at, "shape"))?;
                    check(child_schema, child, &at)?;
                }
                true
            }
        }
        _ => panic!("Tipo não qualificado"),
    };
    if valid {
        Ok(())
    } else {
        Err(error(path, "shape"))
    }
}
fn normalize(value: &Value) -> Value {
    match value {
        Value::Number(n) => {
            if let Some(v) = n.as_f64() {
                if v.fract() == 0.0 && v.abs() <= 4_294_967_295.0 {
                    return if v >= 0.0 {
                        Value::from(v as u64)
                    } else {
                        Value::from(v as i64)
                    };
                }
            }
            value.clone()
        }
        Value::Array(items) => Value::Array(items.iter().map(normalize).collect()),
        Value::Object(items) => Value::Object(
            items
                .iter()
                .map(|(k, v)| (k.clone(), normalize(v)))
                .collect::<Map<_, _>>(),
        ),
        _ => value.clone(),
    }
}
pub fn validate(name: &str, value: &Value) -> Result<(), ShapeError> {
    let bytes = match name {
        "RulesArtifact" => bindings::MAX_RULES_BYTES,
        "SharedValue" => bindings::limits::MAX_CONTROL_ENVELOPE_BYTES,
        "KernelFrame" => bindings::limits::MAX_KERNEL_STEP_BYTES,
        _ => bindings::ABI_BUFFER_BYTES,
    };
    let nodes = if bytes == bindings::ABI_BUFFER_BYTES {
        bindings::limits::MAX_STATE_JSON_NODES
    } else {
        bindings::MAX_JSON_NODES
    };
    if preflight(value, &mut 0, 0, nodes)? > bytes {
        return Err(error("$", "budget"));
    }
    let schema = schemas().get(name).expect("Raiz qualificada");
    check(schema, value, "$")
}
pub fn parse<T: DeserializeOwned>(name: &str, value: &Value) -> Result<T, ShapeError> {
    validate(name, value)?;
    serde_json::from_value(normalize(value)).map_err(|_| error("$", "shape"))
}
