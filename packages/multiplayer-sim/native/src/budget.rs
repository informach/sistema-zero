use super::{
    bindings_generated::limits,
    error::{Error, Result},
};
pub struct Budget {
    pub operations: usize,
}
impl Budget {
    pub fn new() -> Self {
        Self { operations: 0 }
    }
    pub fn charge(&mut self, n: usize) -> Result<()> {
        self.operations = self.operations.saturating_add(n);
        if self.operations > limits::MAX_RULE_OPS_PER_TICK {
            Err(Error::Runtime)
        } else {
            Ok(())
        }
    }
}
