//! Dimension dispatch only. Rules, projections, seeds and checkpoints share one session.
use super::{
    bindings_generated as b,
    error::{ensure, Result},
    model::{Data, Handle},
    program::Program,
    rules::Contacts,
    world2d::World2D,
    world3d::World3D,
};
use serde::{Deserialize, Serialize};
#[derive(Serialize, Deserialize)]
pub enum World {
    TwoD(World2D),
    ThreeD(World3D),
}
impl World {
    pub fn remember(&mut self, program: &Program, data: &Data) {
        if !program.rewind_enabled {
            return;
        }
        match self {
            Self::TwoD(w) => w.history.remember(data.tick, data),
            Self::ThreeD(w) => w.history.remember(data.tick, data),
        }
    }
    pub fn new(dimension: b::RuleDimension) -> Self {
        match dimension {
            b::RuleDimension::V2d => Self::TwoD(World2D::new()),
            b::RuleDimension::V3d => Self::ThreeD(World3D::new()),
        }
    }
    pub fn sync(&mut self, program: &Program, data: &Data) -> Result<()> {
        match self {
            Self::TwoD(w) => w.sync(program, data),
            Self::ThreeD(w) => w.sync(program, data),
        }
    }
    pub fn detect_collisions(&mut self) {
        match self {
            Self::TwoD(w) => w.physics.detect_collisions(&(), &()),
            Self::ThreeD(w) => w.physics.detect_collisions(&(), &()),
        };
        self.refresh_contacts();
    }
    pub fn refresh_contacts(&mut self) {
        match self {
            Self::TwoD(w) => w.refresh_contacts(),
            Self::ThreeD(w) => w.refresh_contacts(),
        }
    }
    pub fn advance(&mut self) {
        match self {
            Self::TwoD(w) => w.advance(),
            Self::ThreeD(w) => w.advance(),
        }
    }
    pub fn read(&mut self, program: &Program, data: &mut Data) -> Result<()> {
        match self {
            Self::TwoD(w) => w.read(program, data),
            Self::ThreeD(w) => w.read(program, data),
        }
    }
    pub fn validate(&self, program: &Program, data: &Data) -> Result<()> {
        match self {
            Self::TwoD(w) => w.history.validate(data, program.rewind_enabled)?,
            Self::ThreeD(w) => w.history.validate(data, program.rewind_enabled)?,
        };
        match self {
            Self::TwoD(w) => {
                ensure(*program.rules.dimension == b::RuleDimension::V2d)?;
                w.validate(program, data)
            }
            Self::ThreeD(w) => {
                ensure(*program.rules.dimension == b::RuleDimension::V3d)?;
                w.validate(program, data)
            }
        }
    }
}
impl Contacts for World {
    fn historical_hit(
        &self,
        program: &Program,
        data: &Data,
        shot: super::rewind::Shot<'_>,
    ) -> super::error::Result<Option<Handle>> {
        match self {
            Self::TwoD(w) => w.history.hit(program, data, shot),
            Self::ThreeD(w) => w.history.hit(program, data, shot),
        }
    }
    fn touching(&self, a: Handle, b: Handle) -> bool {
        match self {
            Self::TwoD(w) => w.touching(a, b),
            Self::ThreeD(w) => w.touching(a, b),
        }
    }
    fn grounded(&self, a: Handle) -> bool {
        match self {
            Self::TwoD(w) => w.grounded(a),
            Self::ThreeD(w) => w.grounded(a),
        }
    }
}
