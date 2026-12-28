//! Contato de peças (lote C2 do passo 3, 26/12/2026) e as peças da campanha (MP-35, 27/12/2026):
//! o corpo `tile-platformer` reproduz, no kernel, o herói da campanha do Jogo 2D Avançado
//! (`stepCampaign`, `collideTilemap` e `proBumpTile` do motor), em vez da colisão contínua e do CCD
//! do Rapier.
//!
//! A célula tem 1 unidade (um tile de 16 px da campanha). Em cada passo de física (1/60 s, o mesmo
//! passo fixo da campanha) o corpo faz o que o herói da campanha faz, na mesma ordem:
//!
//! 1. o aperto do pulo (a borda do pulo segurado, medida a cada passo), o coiote (o chão do passo
//!    anterior vale por 0,1 s) e o buffer (o aperto vale por 0,1 s);
//! 2. a água e a escada da célula do centro: na água o andar e o correr valem 0,6; com cima ou baixo
//!    na escada ou na água o corpo sobe ou desce na velocidade de subir ou de nadar, sem gravidade;
//! 3. senão, a gravidade (a da água dentro dela), com o teto só da QUEDA (`maxSpeed`); "no chão"
//!    volta a falso; com o buffer e o coiote (ou dentro da água) sai o pulo; com o pulo solto, a
//!    subida é cortada;
//! 4. anda pela velocidade e varre o caminho em pedaços de meia célula (até 16);
//! 5. em cada pedaço, resolve as células sólidas que a caixa ocupa, linha de cima para baixo e
//!    coluna da esquerda para a direita, pelo eixo de MENOR sobreposição. A sonda da direita e a
//!    de baixo ficam 1/16 de célula (1 px) para dentro: a célula de baixo só é vista depois de 1 px
//!    (o herói parado afunda até 0,87 px e sai da borda já caindo), a emenda de duas células às
//!    vezes empurra para a frente, e na quina o corpo sobe quando a sobreposição vertical é a menor;
//! 6. a plataforma de passar por baixo: só segura caindo, quando o pé cruza o topo dela no passo;
//! 7. a cabeçada: subindo, se a subida parou numa célula sólida, a célula acima do centro é a que
//!    ele bateu (o bloco de prêmio da campanha);
//! 8. as caixas cinemáticas não-sensoras (a plataforma móvel) são resolvidas depois, pelos centros,
//!    e quem pousou numa delas anda com ela depois do passo do Rapier (a ordem da campanha: o
//!    herói primeiro, o cenário depois).
//!
//! As constantes da campanha que as regras não trazem (correr, água, nado, escada, corte do pulo,
//! buffer e coiote) ficam aqui, em células: são as de `CAMPAIGN_PHYSICS` divididas por 16, e o
//! `game2dAdvancedPhysics.test.ts` do Estúdio confere os números neste texto. A gravidade, o andar,
//! o pulo e o teto da queda vêm das regras (`physics`).
//!
//! O estado (posição e velocidade em f64, "no chão", coiote, buffer e o pulo do passo anterior) fica
//! aqui, fora do f32 do Rapier; o Rapier recebe a pose a cada passo, para os sensores e os contatos.
use super::{
    bindings_generated::limits,
    model::{Handle, TileInput},
};
use serde::{Deserialize, Serialize};

/// A sonda recuada da campanha (`x + w - 1`, `y + h - 1` em px), em células.
pub const INSET: f64 = 1.0 / 16.0;
/// A varredura anda em pedaços de meia célula (`max(4, tilePx / 2)` px na campanha).
pub const SWEEP_PIECE: f64 = 0.5;
/// Teto de pedaços da varredura num passo (o mesmo da campanha).
pub const SWEEP_MAX: u32 = 16;
/// Tempo de coiote da campanha (`CAMPAIGN_PHYSICS.coiote`), em segundos.
pub const COYOTE: f64 = 0.1;
/// Buffer do pulo da campanha (`CAMPAIGN_PHYSICS.buffer`): o aperto vale por 0,1 s.
pub const BUFFER: f64 = 0.1;
/// Corte do pulo (`CAMPAIGN_PHYSICS.corteDoPulo`, 85 px/s): com o pulo solto, a subida para aqui.
pub const JUMP_CUT: f64 = 85.0 / 16.0;
/// Correr (`CAMPAIGN_PHYSICS.correr`, 118 px/s).
pub const RUN: f64 = 118.0 / 16.0;
/// Na água, o andar e o correr valem isto (`CAMPAIGN_PHYSICS.fatorDaAgua`).
pub const WATER_FACTOR: f64 = 0.6;
/// Gravidade na água (`CAMPAIGN_PHYSICS.gravidadeNaAgua`, 180 px/s²).
pub const WATER_GRAVITY: f64 = 180.0 / 16.0;
/// Pulo na água (`CAMPAIGN_PHYSICS.puloNaAgua`, 120 px/s): sai a qualquer momento dentro dela.
pub const WATER_JUMP: f64 = 120.0 / 16.0;
/// Nadar com cima ou baixo (`CAMPAIGN_PHYSICS.nadar`, 62 px/s).
pub const SWIM: f64 = 62.0 / 16.0;
/// Subir e descer a escada (`CAMPAIGN_PHYSICS.escada`, 62 px/s).
pub const CLIMB: f64 = 62.0 / 16.0;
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
    pub fn contains(&self, point: [f64; 2]) -> bool {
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

/// O centro da célula que contém o ponto, com a régua da campanha (`Math.floor(px / 16)`, y para
/// baixo): a coluna é o `floor` de x; a linha de cima de uma célula da campanha é dela, então, com o
/// y para cima, o ponto na borda entre duas células é da célula de BAIXO.
pub fn cell_of(point: [f64; 2]) -> [f64; 2] {
    [point[0].floor() + 0.5, point[1].ceil() - 0.5]
}

/// Uma célula está numa zona quando o centro dela está dentro de uma das caixas.
pub fn inside(boxes: &[Aabb], cell: [f64; 2]) -> bool {
    boxes.iter().any(|b| b.contains(cell))
}

/// As peças do mundo que o corpo de peças vê num passo.
pub struct TileWorld<'a> {
    /// Caixas paradas que seguram por todos os lados (o chão, os blocos).
    pub solids: &'a [Aabb],
    /// A plataforma de passar por baixo.
    pub one_way: &'a [Aabb],
    pub water: &'a [Aabb],
    pub ladder: &'a [Aabb],
    /// As caixas cinemáticas não-sensoras na pose de agora (a plataforma móvel).
    pub movers: &'a [Aabb],
}

/// O que um passo do corpo de peças devolve ao mundo.
pub struct StepOutcome {
    /// A caixa cinemática em que o corpo pousou, se pousou.
    pub landed: Option<usize>,
    /// O centro da célula da cabeçada, se a subida parou numa célula sólida.
    pub bump: Option<[f64; 2]>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TileBody {
    pub handle: Handle,
    pub position: [f64; 2],
    pub velocity: [f64; 2],
    pub half: [f64; 2],
    pub gravity: f64,
    pub fall: f64,
    /// O andar (`moveSpeed`) e o pulo (`jumpSpeed`) das regras, em unidades/s.
    pub walk: f64,
    pub jump: f64,
    pub on_ground: bool,
    pub coyote: f64,
    pub buffer: f64,
    /// O pulo segurado no passo anterior: o aperto é a borda, medida a cada passo (a campanha lê a
    /// tecla a cada passo fixo).
    pub held: bool,
    /// O último controle das regras (eixos e pulo segurado).
    pub input: TileInput,
}

impl TileBody {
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
    /// Um passo de física (o `stepCampaign` do herói da campanha, sem as coisas da fase).
    pub fn step(&mut self, world: &TileWorld) -> StepOutcome {
        let pressed = self.input.jump && !self.held;
        self.held = self.input.jump;
        self.coyote = if self.on_ground {
            COYOTE
        } else {
            (self.coyote - DT).max(0.0)
        };
        self.buffer = if pressed {
            BUFFER
        } else {
            (self.buffer - DT).max(0.0)
        };
        let here = cell_of(self.position);
        let in_water = inside(world.water, here);
        let on_ladder = inside(world.ladder, here);
        let [x, y, run] = self.input.axes;
        let speed = (if run > 0.0 { RUN } else { self.walk })
            * (if in_water { WATER_FACTOR } else { 1.0 });
        self.velocity[0] = x * speed;
        if (on_ladder || in_water) && y != 0.0 {
            // Sem gravidade e sem mexer no "no chão" (a campanha não chama a gravidade aqui).
            self.velocity[1] = y * if in_water { SWIM } else { CLIMB };
        } else {
            self.velocity[1] -= (if in_water { WATER_GRAVITY } else { self.gravity }) * DT;
            if self.velocity[1] < -self.fall {
                self.velocity[1] = -self.fall;
            }
            self.on_ground = false;
            // "No chão" acabou de voltar a falso: o pulo sai pelo coiote (que o começo do passo
            // mediu) ou dentro da água, como na campanha.
            if self.buffer > 0.0 && (self.coyote > 0.0 || in_water) {
                self.velocity[1] = if in_water { WATER_JUMP } else { self.jump };
                self.buffer = 0.0;
                self.coyote = 0.0;
            }
            if !self.input.jump && self.velocity[1] > JUMP_CUT {
                self.velocity[1] = JUMP_CUT;
            }
        }
        let rising = self.velocity[1] > 0.0;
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
        let near = world
            .solids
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
        self.one_way(start[1] - self.half[1], world.one_way);
        // A cabeçada (`proBumpTile`): subindo, a velocidade virou zero na varredura.
        let bump = if rising && self.velocity[1] == 0.0 {
            let top = self.position[1] + self.half[1];
            Some(cell_of([self.position[0], top + INSET]))
        } else {
            None
        };
        let mut landed = None;
        for (index, mover) in world.movers.iter().enumerate() {
            if self.resolve(mover.min, mover.max, true) {
                landed = Some(index);
            }
        }
        StepOutcome { landed, bump }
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
    /// `collideTilemapPlatform` da campanha (y para cima): só segura caindo, quando o pé cruza o
    /// topo da peça neste passo (do pé de antes do movimento ao pé projetado pela velocidade).
    fn one_way(&mut self, from_bottom: f64, platforms: &[Aabb]) {
        if platforms.is_empty() || self.velocity[1] > 0.0 {
            return;
        }
        let b = self.bounds();
        let feet_from = from_bottom.max(b.min[1]);
        let feet_to = b.min[1].min(b.min[1] + self.velocity[1] * DT);
        let c0 = b.min[0].floor() as i64;
        let c1 = (b.max[0] - INSET).floor() as i64;
        // As linhas da campanha de cima para baixo: do pé de antes até uma linha abaixo do projetado.
        let mut row = feet_from.ceil() as i64 - 1;
        let last = feet_to.ceil() as i64 - 2;
        while row >= last {
            let top = row as f64 + 1.0;
            row -= 1;
            // Começou abaixo do topo (mais de 1 px): não é pouso. Não alcança o topo: segue.
            if feet_from < top - INSET || feet_to > top {
                continue;
            }
            for column in c0..=c1 {
                let x = column as f64;
                if !inside(platforms, [x + 0.5, top - 0.5]) || b.max[0] <= x || b.min[0] >= x + 1.0 {
                    continue;
                }
                self.position[1] = top + self.half[1];
                self.velocity[1] = 0.0;
                self.on_ground = true;
                return;
            }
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
