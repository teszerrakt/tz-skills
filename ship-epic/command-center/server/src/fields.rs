use serde_json::{Map, Value};

/// A request body. Every field is optional and is read by the name and the length the caller expects.
#[derive(Debug, Default)]
pub struct Fields(Map<String, Value>);

impl Fields {
    /// A field as a string, cut to a length. Anything that is not a string reads as empty.
    pub fn text(&self, name: &str, max_length: usize) -> String {
        self.0.get(name).map_or_default(|value| cut(value, max_length))
    }

    pub fn list(&self, name: &str) -> &[Value] {
        self.0.get(name).and_then(Value::as_array).map_or(&[], Vec::as_slice)
    }

    pub fn value(&self, name: &str) -> Option<&Value> {
        self.0.get(name).filter(|value| !value.is_null())
    }

    pub fn flag(&self, name: &str) -> Option<bool> {
        self.0.get(name)?.as_bool()
    }

    pub fn whole_number(&self, name: &str) -> Option<i64> {
        self.0.get(name)?.as_i64()
    }

    pub fn is_list(&self, name: &str) -> bool {
        self.0.get(name).is_some_and(Value::is_array)
    }
}

impl From<Map<String, Value>> for Fields {
    fn from(fields: Map<String, Value>) -> Self {
        Self(fields)
    }
}

pub fn cut(value: &Value, max_length: usize) -> String {
    value.as_str().unwrap_or_default().chars().take(max_length).collect()
}

/// The body a test posts.
#[cfg(test)]
pub fn body(value: Value) -> Fields {
    match value {
        Value::Object(fields) => Fields(fields),
        other => panic!("a body is an object, not {other}"),
    }
}
