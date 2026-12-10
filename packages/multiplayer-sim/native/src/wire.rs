//! Validação estrutural do contrato gerado. Semântica e autorização são verificações adicionais.
use super::bindings_generated as bindings;
use serde::{de::DeserializeOwned, Deserialize, Deserializer, Serialize, Serializer};
use serde_json::{Map, Value};

pub enum Literal {
    Null,
    Boolean(bool),
    Number(f64),
    Text(&'static str),
}
pub enum Schema {
    Ref(&'static str),
    Const(Literal),
    Enum(&'static [Literal]),
    AnyOf(&'static [Schema]),
    Null,
    Boolean,
    Number {
        integer: bool,
        minimum: Option<f64>,
        maximum: Option<f64>,
    },
    Text {
        minimum: Option<usize>,
        maximum: Option<usize>,
        pattern: Option<&'static str>,
    },
    Array {
        minimum: usize,
        maximum: usize,
        items: &'static Schema,
    },
    Object(&'static [(&'static str, Schema)]),
}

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
fn scalar_equal(value: &Value, literal: &Literal) -> bool {
    match literal {
        Literal::Null => value.is_null(),
        Literal::Boolean(v) => value.as_bool() == Some(*v),
        Literal::Number(v) => value.as_f64() == Some(*v),
        Literal::Text(v) => value.as_str() == Some(*v),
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
fn check(schema: &Schema, value: &Value, path: &str) -> Result<(), ShapeError> {
    let valid = match schema {
        Schema::Ref(name) => {
            return check(
                bindings::compiled_schema(name).expect("Referência qualificada"),
                value,
                path,
            )
        }
        Schema::Const(expected) => scalar_equal(value, expected),
        Schema::Enum(options) => options.iter().any(|expected| scalar_equal(value, expected)),
        Schema::AnyOf(branches) => {
            let mut best = error(path, "shape");
            for branch in *branches {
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
        Schema::Null => value.is_null(),
        Schema::Boolean => value.is_boolean(),
        Schema::Number {
            integer,
            minimum,
            maximum,
        } => value.as_f64().is_some_and(|v| {
            v.is_finite()
                && (!integer || v.fract() == 0.0)
                && minimum.is_none_or(|min| v >= min)
                && maximum.is_none_or(|max| v <= max)
        }),
        Schema::Text {
            minimum,
            maximum,
            pattern,
        } => value.as_str().is_some_and(|v| {
            let length = v.chars().count();
            minimum.is_none_or(|min| length >= min)
                && maximum.is_none_or(|max| length <= max)
                && pattern.is_none_or(|p| pattern_matches(p, v))
        }),
        Schema::Array {
            minimum,
            maximum,
            items,
        } => {
            let Some(values) = value.as_array() else {
                return Err(error(path, "shape"));
            };
            let length = values.len();
            if length < *minimum || length > *maximum {
                false
            } else {
                for (index, child) in values.iter().enumerate() {
                    check(items, child, &format!("{path}[{index}]"))?;
                }
                true
            }
        }
        Schema::Object(properties) => {
            let Some(values) = value.as_object() else {
                return Err(error(path, "shape"));
            };
            for (key, child_schema) in *properties {
                if let Schema::Const(expected) = child_schema {
                    if values.get(*key).is_none_or(|v| !scalar_equal(v, expected)) {
                        return Err(error(&format!("{path}.{key}"), "shape"));
                    }
                }
            }
            if values.len() != properties.len() {
                false
            } else {
                for (key, child_schema) in *properties {
                    let at = format!("{path}.{key}");
                    let child = values.get(*key).ok_or_else(|| error(&at, "shape"))?;
                    check(child_schema, child, &at)?;
                }
                true
            }
        }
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
        "KernelFrame" | "PredictionFrame" => bindings::limits::MAX_KERNEL_STEP_BYTES,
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
    let schema = bindings::compiled_schema(name).expect("Raiz qualificada");
    check(schema, value, "$")
}
pub fn parse<T: DeserializeOwned>(name: &str, value: &Value) -> Result<T, ShapeError> {
    validate(name, value)?;
    serde_json::from_value(normalize(value)).map_err(|_| error("$", "shape"))
}
