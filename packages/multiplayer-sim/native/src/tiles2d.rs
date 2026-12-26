//! Contato de peças (lote C2 do passo 3, 26/12/2026): o corpo `tile-platformer` reproduz, no
//! kernel, o resolvedor de peças da campanha do Jogo 2D Avançado (`collideTilemap` e
//! `stepCampaign` do motor), em vez da colisão contínua e do CCD do Rapier.
//!
//! A célula tem 1 unidade (um tile de 16 px da campanha). Em cada passo de física (1/60 s, o mesmo
//! passo fixo da campanha) o corpo faz o que o herói da campanha faz:
//!
//! 1. coiote medido antes da gravidade (o chão do passo anterior vale por 0,1 s);
//! 2. gravidade, com o teto só da QUEDA (`maxSpeed`), e "no chão" volta a falso;
//! 3. anda pela velocidade e varre o caminho em pedaços de meia célula (até 16);
//! 4. em cada pedaço, resolve as células sólidas que a caixa ocupa, linha de cima para baixo e
//!    coluna da esquerda para a direita, pelo eixo de MENOR sobreposição. A sonda da direita e a
//!    de baixo ficam 1/16 de célula (1 px) para dentro: a célula de baixo só é vista depois de 1 px
//!    (o herói parado afunda até 0,87 px e sai da borda já caindo), a emenda de duas células às
//!    vezes empurra para a frente, e na quina o corpo sobe quando a sobreposição vertical é a menor;
//! 5. as caixas cinemáticas não-sensoras (a plataforma móvel) são resolvidas depois, pelos centros,
//!    e quem pousou numa delta anda com ela depois do passo do Rapier (a ordem da campanha: o
//!    herói primeiro, o cenário depois).
//!
//! A velocidade horizontal é a do controle: a campanha zera `vx` ao bater, mas reescreve `vx` das
//! teclas no começo de todo passo, então zerar aqui pararia o segundo passo do tick, que a campanha
//! anda. O estado (posição e velocidade em f64, "no chão" e coiote) fica aqui, fora do f32 do Rapier;
//! o Rapier recebe a pose a cada passo, para os sensores e os contatos.
use super::{bindings_generated::limits, model::Handle};
use serde::{Deserialize, Serialize};

/// A sonda recuada da campanha (`x + w - 1`, `y + h - 1` em px), em células.
pub const INSET: f64 = 1.0 / 16.0;
/// A varredura anda em pedaços de meia célula (`max(4, tilePx / 2)` px na campanha).
pub const SWEEP_PIECE: f64 = 0.5;
/// Teto de pedaços da varredura num passo (o mesmo da campanha).
pub const SWEEP_MAX: u32 = 16;
/// Tempo de coiote da campanha (`CAMPAIGN_PHYSICS.coiote`), em segundos.
pub const COYOTE: f64 = 0.1;
/// Gravidade do mundo 2D do kernel (a do Rapier), em unidades/s².
pub const GRAVITY: f64 = 9.81;
/// Maior meia largura (ou meia altura) da caixa de um corpo de peças, em células.
pub const MAX_HALF_EXTENT: f64 = 8.0;
pub const DT: f64 = 1.0 / limits::PHYSICS_HZ as f64;

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Aabb {
    pub min: [f64; 2],
    pub max: [f64; 2],
}
impl Aabb {
    fn contains(&self, point: [f64; 2]) -> bool {
        self.min[0] < point[0]
            && point[0] < self.max[0]
            && self.min[1] < point[1]
            && point[1] < self.max[1]
    }
    fn overlaps(&self, other: &Aabb) -> bool {
        self.min[0] < other.max[0]
            && other.min[0] < self.max[0]
            && self.min[1] < other.max[1]
            && other.min[1] < self.max[1]
    }
    pub fn moved(&self, offset: [f64; 2]) -> Aabb {
        Aabb {
            min: [self.min[0] + offset[0], self.min[1] + offset[1]],
            max: [self.max[0] + offset[0], self.max[1] + offset[1]],
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TileBody {
    pub handle: Handle,
    pub position: [f64; 2],
    pub velocity: [f64; 2],
    pub half: [f64; 2],
    pub gravity: f64,
    pub fall: f64,
    pub on_ground: bool,
    pub coyote: f64,
}

impl TileBody {
    /// O pulo do controle vale se a campanha pularia no passo seguinte: com o coiote que o começo
    /// do passo vai medir (o chão do último passo ou o coiote que ainda sobra), e nunca subindo.
    pub fn jump_ready(&self) -> bool {
        self.velocity[1] <= 0.0 && (self.on_ground || self.coyote - DT > 0.0)
    }
    fn bounds(&self) -> Aabb {
        Aabb {
            min: [
                self.position[0] - self.half[0],
                self.position[1] - self.half[1],
            ],
            max: [
                self.position[0] + self.half[0],
                self.position[1] + self.half[1],
            ],
        }
    }
    /// Um passo de física. Devolve a caixa cinemática em que o corpo pousou, se pousou.
    pub fn step(&mut self, solids: &[Aabb], movers: &[Aabb]) -> Option<usize> {
        // Subindo (o pulo do controle acabou de sair), o coiote acabou: a campanha zera o coiote
        // no passo do pulo.
        self.coyote = if self.velocity[1] > 0.0 {
            0.0
        } else if self.on_ground {
            COYOTE
        } else {
            (self.coyote - DT).max(0.0)
        };
        self.velocity[1] -= self.gravity * DT;
        if self.velocity[1] < -self.fall {
            self.velocity[1] = -self.fall;
        }
        self.on_ground = false;
        let start = self.position;
        self.position[0] += self.velocity[0] * DT;
        self.position[1] += self.velocity[1] * DT;
        let dx = self.position[0] - start[0];
        let dy = self.position[1] - start[1];
        // Só as caixas sólidas perto do caminho entram na conta (uma célula de folga).
        let from = Aabb {
            min: [start[0] - self.half[0], start[1] - self.half[1]],
            max: [start[0] + self.half[0], start[1] + self.half[1]],
        };
        let to = self.bounds();
        let region = Aabb {
            min: [
                from.min[0].min(to.min[0]) - 1.0,
                from.min[1].min(to.min[1]) - 1.0,
            ],
            max: [
                from.max[0].max(to.max[0]) + 1.0,
                from.max[1].max(to.max[1]) + 1.0,
            ],
        };
        let near = solids
            .iter()
            .filter(|b| b.overlaps(&region))
            .copied()
            .collect::<Vec<_>>();
        let distance = dx.abs().max(dy.abs());
        let pieces = if distance > SWEEP_PIECE {
            ((distance / SWEEP_PIECE).ceil() as u32).min(SWEEP_MAX)
        } else {
            1
        };
        if pieces > 1 {
            self.position = start;
            let sx = dx / pieces as f64;
            let sy = dy / pieces as f64;
            for _ in 0..pieces {
                self.position[0] += sx;
                self.position[1] += sy;
                self.cells(&near);
            }
        } else {
            self.cells(&near);
        }
        let mut landed = None;
        for (index, mover) in movers.iter().enumerate() {
            if self.resolve(mover.min, mover.max, true) {
                landed = Some(index);
            }
        }
        landed
    }
    /// As células que a caixa ocupa AGORA, com a sonda da direita e a de baixo recuadas.
    fn cells(&mut self, solids: &[Aabb]) {
        let b = self.bounds();
        let c0 = b.min[0].floor() as i64;
        let c1 = (b.max[0] - INSET).floor() as i64;
        let top = b.max[1].ceil() as i64 - 1;
        let bottom = (b.min[1] + INSET).ceil() as i64 - 1;
        let mut row = top;
        while row >= bottom {
            for column in c0..=c1 {
                let x = column as f64;
                let y = row as f64;
                if solids.iter().any(|s| s.contains([x + 0.5, y + 0.5])) {
                    self.resolve([x, y], [x + 1.0, y + 1.0], false);
                }
            }
            row -= 1;
        }
    }
    /// `resolveSolid` da campanha (y para cima): empurra pelo eixo de menor sobreposição e só
    /// marca "no chão" no pouso. Devolve se pousou.
    fn resolve(&mut self, min: [f64; 2], max: [f64; 2], by_center: bool) -> bool {
        let b = self.bounds();
        let overlap_x = b.max[0].min(max[0]) - b.min[0].max(min[0]);
        let overlap_y = b.max[1].min(max[1]) - b.min[1].max(min[1]);
        if overlap_x <= 0.0 || overlap_y <= 0.0 {
            return false;
        }
        if overlap_x < overlap_y {
            let leftward = if by_center {
                self.position[0] < (min[0] + max[0]) / 2.0
            } else {
                b.min[0] < min[0]
            };
            self.position[0] += if leftward { -overlap_x } else { overlap_x };
            return false;
        }
        let upward = if by_center {
            self.position[1] > (min[1] + max[1]) / 2.0
        } else {
            b.max[1] > max[1]
        };
        if upward {
            self.position[1] += overlap_y;
            if self.velocity[1] < 0.0 {
                self.velocity[1] = 0.0;
                self.on_ground = true;
                return true;
            }
        } else {
            self.position[1] -= overlap_y;
            if self.velocity[1] > 0.0 {
                self.velocity[1] = 0.0;
            }
        }
        false
    }
}
