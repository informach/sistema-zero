use super::bindings_generated as b;
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Error {
    Invalid,
    Budget,
    Runtime,
    Protocol,
    Stale,
    Admission,
}
pub type Result<T> = std::result::Result<T, Error>;
impl Error {
    pub fn status(self) -> i32 {
        match self {
            Self::Invalid => b::STATUS_RULES_INVALID,
            Self::Budget => b::STATUS_RULES_BUDGET_EXCEEDED,
            Self::Runtime => b::STATUS_RUNTIME_BUDGET_EXCEEDED,
            Self::Protocol => b::STATUS_PROTOCOL_MISMATCH,
            Self::Stale => b::STATUS_STALE_GENERATION,
            Self::Admission => b::STATUS_ADMISSION_PENDING,
        }
    }
    pub fn code(self) -> b::KernelErrorCode {
        match self {
            Self::Invalid => b::KernelErrorCode::RulesInvalid,
            Self::Budget => b::KernelErrorCode::RulesBudgetExceeded,
            Self::Runtime => b::KernelErrorCode::RuntimeBudgetExceeded,
            Self::Protocol => b::KernelErrorCode::ProtocolMismatch,
            Self::Stale => b::KernelErrorCode::StaleGeneration,
            Self::Admission => b::KernelErrorCode::AdmissionPending,
        }
    }
}
pub fn ensure(condition: bool) -> Result<()> {
    if condition {
        Ok(())
    } else {
        Err(Error::Invalid)
    }
}
