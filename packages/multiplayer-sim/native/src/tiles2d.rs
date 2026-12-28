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
    bindings_generated::{self as b, limits},
    error::{Error, Result},
    model::{Atom, Handle, TileInput},
};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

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
    pub fn overlaps(&self, other: &Aabb) -> bool {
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
    /// O dano do herói da aventura (MP-35, parte 2): os campos dele lidos no `sync` e escritos de
    /// volta no `read`. Fica fora do checkpoint: os campos são o estado.
    #[serde(skip)]
    pub harm: Option<Harm>,
}

impl TileBody {
    pub fn bounds(&self) -> Aabb {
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

// =================================================================================================
// Os inimigos da campanha (MP-35, parte 2, 28/12/2026): o terrestre, o com espinhos, o casco, o
// voador e o guardião (`proStepCampaignEntity`, `proGroundEntity`, `proShellContact` e
// `hurtHeroForm` do motor), passo a passo, depois dos corpos de peças (a ordem da campanha: o herói
// anda e bate nas peças, depois cada inimigo anda e encosta nele).
//
// - Os de CHÃO (`tile-walker`, `tile-spiky`, `tile-shell`) andam na direção deles; a sonda de um
//   pixel à frente vira quem bate numa célula sólida na altura do centro ou, apoiado, não tem o que
//   segura dois pixels abaixo do pé (o casco chutado não vira na beirada: cai). Caem pela gravidade
//   da campanha, sem teto, e só param numa célula que segura POR CIMA (sólida ou de passar por
//   baixo), pelos dois pés; quem passa dois tiles abaixo do fundo da fase sai do mundo.
// - Os de CAMINHO (`tile-flyer`, `tile-boss`) não caem: a posição é um seno do relógio da fase
//   (`timer` da campanha, que começa com a fase), em volta da origem; o guardião anda mais rápido e
//   mais longe a cada fase da vida (acima de 66% fase 1, acima de 33% fase 2, senão fase 3).
// - O ENCOSTÃO com um herói (caixas que se sobrepõem) é resolvido no MESMO passo: a pisada é o herói
//   caindo com o pé até 9 px dentro do inimigo; ela quica o herói a 180 px/s para cima ali mesmo.
//   O herói invencível derrota quem encosta; o com espinhos machuca até na pisada; o casco recolhe
//   na pisada, sai chutado no encostão (com a graça do chute) e machuca andando ou chutado; o
//   terrestre e o voador saem na pisada; o guardião perde uma vida por pisada. O resto machuca.
// - MACHUCAR é o `hurtHeroForm` sem vidas: protegido, nada; forte ou invencível, volta a pequeno e
//   pisca 1,5 s; pequeno, volta ao ponto de retorno parado (`restartAtCheckpoint`).
//
// O estado de cada inimigo é o dos campos dele (a direção, "no chão", a fase do casco, a graça do
// chute, a vida), que o kernel lê no `sync` e escreve no `read`: as regras, a tela e a previsão
// veem o mesmo estado. O inimigo derrotado sai do mundo (`despawn` no `read`).
// =================================================================================================

/// A janela da pisada (`CAMPAIGN_PHYSICS.janelaDaPisada`, 9 px): o pé do herói, caindo, pode ter
/// entrado até aqui no inimigo e ainda conta como pisada.
pub const STOMP_WINDOW: f64 = 9.0 / 16.0;
/// O quique da pisada (`CAMPAIGN_PHYSICS.quiqueDaPisada`, 180 px/s), para cima.
pub const STOMP_BOUNCE: f64 = 180.0 / 16.0;
/// A gravidade dos inimigos de chão (`CAMPAIGN_PHYSICS.gravidade`, 520 px/s²), sem teto.
pub const ENEMY_GRAVITY: f64 = 520.0 / 16.0;
/// O casco chutado (`CAMPAIGN_PHYSICS.cascoChutado`, 130 px/s).
pub const KICKED_SHELL: f64 = 130.0 / 16.0;
/// A graça do chute (`CAMPAIGN_PHYSICS.gracaDoChute`, 0,35 s).
pub const KICK_GRACE: f64 = 0.35;
/// O pisca do dano (`CAMPAIGN_PHYSICS.piscaAoLevarDano`, 1,5 s), em ticks do kernel (30 por segundo).
pub const HURT_SHIELD_TICKS: f64 = 45.0;
/// Quem passa 2 tiles (32 px) abaixo do fundo da fase, pelo topo, sai do mundo. O compilador da
/// aventura põe o fundo de toda fase no y = 0 (`game2dAdvancedCampaign.ts`).
pub const FALL_LINE: f64 = -2.0;
/// O voador sobe e desce 8 px num seno de 3 rad/s (`Math.sin(timer * 3) * 8`).
pub const FLYER_BOB: f64 = 8.0 / 16.0;
pub const FLYER_BOB_RATE: f64 = 3.0;
/// O guardião salta 16 px por fase da vida num seno de 1,5 rad/s.
pub const BOSS_HOP: f64 = 16.0 / 16.0;
pub const BOSS_HOP_RATE: f64 = 1.5;
/// O curso do guardião cresce 10 px por fase da vida.
pub const BOSS_RANGE_STEP: f64 = 10.0 / 16.0;

/// A fase do casco: anda (1), recolhido (2), chutado (3).
pub const SHELL_WALKING: f64 = 1.0;
pub const SHELL_RETRACTED: f64 = 2.0;
pub const SHELL_KICKED: f64 = 3.0;

/// Os campos de um inimigo (públicos; `Program::validate` exige os do tipo dele). A velocidade é em
/// células/s nos de chão e em rad/s nos de caminho; o alcance e a origem, em células.
pub const FIELD_SPEED: &str = "velocidade";
pub const FIELD_DIRECTION: &str = "direcao";
pub const FIELD_GROUNDED: &str = "no-chao";
pub const FIELD_SHELL: &str = "casco";
pub const FIELD_GRACE: &str = "graca";
pub const FIELD_RANGE: &str = "alcance";
pub const FIELD_ORIGIN_X: &str = "origem-x";
pub const FIELD_ORIGIN_Y: &str = "origem-y";
pub const FIELD_HEALTH: &str = "vida";
pub const FIELD_MAX_HEALTH: &str = "vida-inicial";
/// Os campos do herói que o encostão lê e escreve: o ponto de retorno (obrigatório onde há
/// inimigos), a forma (0 pequeno, 1 forte, 2 invencível) e o tick até o qual ele não se machuca (os
/// dois juntos ou nenhum: sem eles o herói é sempre pequeno e nunca está protegido).
pub const FIELD_RETURN_X: &str = "retorno-x";
pub const FIELD_RETURN_Y: &str = "retorno-y";
pub const FIELD_FORM: &str = "forma";
pub const FIELD_SHIELD: &str = "protegido-ate";

/// O tipo de valor de um campo que o kernel lê.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FieldKind {
    Number,
    Boolean,
}

/// Os inimigos da campanha, pelo controle da definição.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ActorKind {
    Walker,
    Spiky,
    Shell,
    Flyer,
    Boss,
}
impl ActorKind {
    pub fn of(controller: b::EntityDefinitionController) -> Option<Self> {
        match controller {
            b::EntityDefinitionController::TileWalker => Some(Self::Walker),
            b::EntityDefinitionController::TileSpiky => Some(Self::Spiky),
            b::EntityDefinitionController::TileShell => Some(Self::Shell),
            b::EntityDefinitionController::TileFlyer => Some(Self::Flyer),
            b::EntityDefinitionController::TileBoss => Some(Self::Boss),
            _ => None,
        }
    }
    /// Anda no chão (cai e vira na beirada); senão, segue o caminho do seno.
    pub fn ground(self) -> bool {
        matches!(self, Self::Walker | Self::Spiky | Self::Shell)
    }
    /// Os campos que a definição do inimigo declara.
    pub fn fields(self) -> &'static [(&'static str, FieldKind)] {
        match self {
            Self::Walker | Self::Spiky => &[
                (FIELD_SPEED, FieldKind::Number),
                (FIELD_DIRECTION, FieldKind::Number),
                (FIELD_GROUNDED, FieldKind::Boolean),
            ],
            Self::Shell => &[
                (FIELD_SPEED, FieldKind::Number),
                (FIELD_DIRECTION, FieldKind::Number),
                (FIELD_GROUNDED, FieldKind::Boolean),
                (FIELD_SHELL, FieldKind::Number),
                (FIELD_GRACE, FieldKind::Number),
            ],
            Self::Flyer => &[
                (FIELD_SPEED, FieldKind::Number),
                (FIELD_RANGE, FieldKind::Number),
                (FIELD_ORIGIN_X, FieldKind::Number),
                (FIELD_ORIGIN_Y, FieldKind::Number),
            ],
            Self::Boss => &[
                (FIELD_SPEED, FieldKind::Number),
                (FIELD_RANGE, FieldKind::Number),
                (FIELD_ORIGIN_X, FieldKind::Number),
                (FIELD_ORIGIN_Y, FieldKind::Number),
                (FIELD_HEALTH, FieldKind::Number),
                (FIELD_MAX_HEALTH, FieldKind::Number),
            ],
        }
    }
}

/// O dano do herói da aventura no passo (`hurtHeroForm` da campanha, sem vidas).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Harm {
    /// 0 pequeno, 1 forte, 2 invencível (sem o campo `forma`: 0).
    pub form: f64,
    /// O tick até o qual o herói não se machuca (sem o campo `protegido-ate`: 0).
    pub shield: f64,
    pub return_point: [f64; 2],
    /// A forma (e o pisca) mudou neste avanço: o `read` escreve os campos.
    pub changed: bool,
    /// Voltou ao ponto de retorno neste avanço: o `read` marca o teletransporte.
    pub respawned: bool,
}

fn number(fields: &BTreeMap<String, Atom>, id: &str) -> Option<f64> {
    match fields.get(id) {
        Some(Atom::Number(value)) => Some(*value),
        _ => None,
    }
}
fn required_number(fields: &BTreeMap<String, Atom>, id: &str) -> Result<f64> {
    number(fields, id).ok_or(Error::Invalid)
}
fn required_boolean(fields: &BTreeMap<String, Atom>, id: &str) -> Result<bool> {
    match fields.get(id) {
        Some(Atom::Boolean(value)) => Ok(*value),
        _ => Err(Error::Invalid),
    }
}

impl Harm {
    /// O dano do herói pelos campos dele; sem o ponto de retorno, o herói não tem dano.
    pub fn read(fields: &BTreeMap<String, Atom>) -> Option<Harm> {
        let x = number(fields, FIELD_RETURN_X)?;
        let y = number(fields, FIELD_RETURN_Y)?;
        Some(Harm {
            form: number(fields, FIELD_FORM).unwrap_or(0.0),
            shield: number(fields, FIELD_SHIELD).unwrap_or(0.0),
            return_point: [x, y],
            changed: false,
            respawned: false,
        })
    }
    /// Escreve a forma e o pisca nos campos que a definição tem.
    pub fn write(&self, fields: &mut BTreeMap<String, Atom>) {
        if !self.changed {
            return;
        }
        if let Some(slot) = fields.get_mut(FIELD_FORM) {
            *slot = Atom::Number(self.form);
        }
        if let Some(slot) = fields.get_mut(FIELD_SHIELD) {
            *slot = Atom::Number(self.shield);
        }
    }
}

impl TileBody {
    /// `hurtHeroForm` sem vidas, no passo do encostão: protegido, nada; forte ou invencível, volta a
    /// pequeno e pisca 1,5 s; pequeno, volta ao ponto de retorno parado.
    pub fn hurt(&mut self, tick: f64) {
        let Some(harm) = self.harm.as_mut() else {
            return;
        };
        if tick < harm.shield {
            return;
        }
        if harm.form > 0.0 {
            harm.form = 0.0;
            harm.shield = tick + HURT_SHIELD_TICKS;
            harm.changed = true;
        } else {
            self.position = harm.return_point;
            self.velocity = [0.0, 0.0];
            harm.respawned = true;
        }
    }
}

/// A célula do ponto é sólida (`proTileBlocks`).
fn blocks(world: &TileWorld, point: [f64; 2]) -> bool {
    inside(world.solids, cell_of(point))
}
/// A célula segura por cima: sólida ou de passar por baixo (`proTileSupports`).
fn supports_cell(world: &TileWorld, cell: [f64; 2]) -> bool {
    inside(world.solids, cell) || inside(world.one_way, cell)
}

/// Um inimigo da campanha num avanço: refeito dos campos a cada `sync`.
#[derive(Clone, Debug)]
pub struct TileActor {
    pub handle: Handle,
    pub kind: ActorKind,
    pub half: [f64; 2],
    pub position: [f64; 2],
    /// A velocidade vertical dos de chão (para cima positivo).
    pub rise: f64,
    pub speed: f64,
    pub direction: f64,
    pub on_ground: bool,
    pub shell: f64,
    pub grace: f64,
    pub range: f64,
    pub origin: [f64; 2],
    pub health: f64,
    pub max_health: f64,
    /// Saiu do mundo neste avanço (derrotado ou caiu): o `read` o tira.
    pub defeated: bool,
}
impl TileActor {
    pub fn read(
        kind: ActorKind,
        handle: Handle,
        half: [f64; 2],
        position: [f64; 3],
        velocity: [f64; 3],
        fields: &BTreeMap<String, Atom>,
    ) -> Result<TileActor> {
        let ground = kind.ground();
        Ok(TileActor {
            handle,
            kind,
            half,
            position: [position[0], position[1]],
            rise: if ground { velocity[1] } else { 0.0 },
            speed: required_number(fields, FIELD_SPEED)?,
            direction: if ground {
                required_number(fields, FIELD_DIRECTION)?
            } else {
                0.0
            },
            on_ground: if ground {
                required_boolean(fields, FIELD_GROUNDED)?
            } else {
                false
            },
            shell: if kind == ActorKind::Shell {
                required_number(fields, FIELD_SHELL)?
            } else {
                SHELL_WALKING
            },
            grace: if kind == ActorKind::Shell {
                required_number(fields, FIELD_GRACE)?
            } else {
                0.0
            },
            range: if ground {
                0.0
            } else {
                required_number(fields, FIELD_RANGE)?
            },
            origin: if ground {
                [0.0, 0.0]
            } else {
                [
                    required_number(fields, FIELD_ORIGIN_X)?,
                    required_number(fields, FIELD_ORIGIN_Y)?,
                ]
            },
            health: if kind == ActorKind::Boss {
                required_number(fields, FIELD_HEALTH)?
            } else {
                1.0
            },
            max_health: if kind == ActorKind::Boss {
                required_number(fields, FIELD_MAX_HEALTH)?
            } else {
                1.0
            },
            defeated: false,
        })
    }
    pub fn bounds(&self) -> Aabb {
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
    /// A velocidade que vai para a entidade: a do andar e a da queda (os de caminho, zero).
    pub fn velocity(&self) -> [f64; 3] {
        if !self.kind.ground() {
            return [0.0, 0.0, 0.0];
        }
        let walk = if self.kind == ActorKind::Shell && self.shell == SHELL_RETRACTED {
            0.0
        } else if self.kind == ActorKind::Shell && self.shell == SHELL_KICKED {
            self.direction * KICKED_SHELL
        } else {
            self.direction * self.speed
        };
        [walk, self.rise, 0.0]
    }
    /// Escreve o estado nos campos (a vida, a direção, "no chão", a fase do casco e a graça).
    pub fn write(&self, fields: &mut BTreeMap<String, Atom>) {
        let mut set = |id: &str, value: Atom| {
            if let Some(slot) = fields.get_mut(id) {
                *slot = value;
            }
        };
        if self.kind.ground() {
            set(FIELD_DIRECTION, Atom::Number(self.direction));
            set(FIELD_GROUNDED, Atom::Boolean(self.on_ground));
        }
        if self.kind == ActorKind::Shell {
            set(FIELD_SHELL, Atom::Number(self.shell));
            set(FIELD_GRACE, Atom::Number(self.grace));
        }
        if self.kind == ActorKind::Boss {
            set(FIELD_HEALTH, Atom::Number(self.health));
        }
    }
    /// A fase da vida do guardião (`entity.phase` da campanha).
    fn boss_phase(&self) -> f64 {
        let ratio = self.health / self.max_health.max(1.0);
        if ratio > 0.66 {
            1.0
        } else if ratio > 0.33 {
            2.0
        } else {
            3.0
        }
    }
    /// Um passo de física; `clock` é o tempo da fase neste passo, em segundos (o `timer`).
    pub fn step(&mut self, world: &TileWorld, clock: f64) {
        match self.kind {
            ActorKind::Flyer => {
                self.position[0] = self.origin[0] + libm::sin(clock * self.speed) * self.range;
                self.position[1] = self.origin[1] - libm::sin(clock * FLYER_BOB_RATE) * FLYER_BOB;
            }
            ActorKind::Boss => {
                let phase = self.boss_phase();
                self.position[0] = self.origin[0]
                    + libm::sin(clock * self.speed * phase)
                        * (self.range + (phase - 1.0) * BOSS_RANGE_STEP);
                self.position[1] = self.origin[1]
                    + libm::fabs(libm::sin(clock * BOSS_HOP_RATE)) * BOSS_HOP * phase;
            }
            _ => self.walk(world),
        }
    }
    /// O andar de quem anda no chão (`proStepCampaignEntity` e `proGroundEntity`).
    fn walk(&mut self, world: &TileWorld) {
        self.grace = (self.grace - DT).max(0.0);
        let kicked = self.kind == ActorKind::Shell && self.shell == SHELL_KICKED;
        let retracted = self.kind == ActorKind::Shell && self.shell == SHELL_RETRACTED;
        if !retracted {
            let speed = if kicked { KICKED_SHELL } else { self.speed };
            self.position[0] += self.direction * speed * DT;
            let left = self.position[0] - self.half[0];
            let ahead = if self.direction < 0.0 {
                left - INSET
            } else {
                left + 2.0 * self.half[0] + INSET
            };
            let foot = self.position[1] - self.half[1] - 2.0 * INSET;
            // A beirada só vira quem está apoiado; o casco chutado cai dela.
            let edge = !kicked && self.on_ground && !supports_cell(world, cell_of([ahead, foot]));
            if blocks(world, [ahead, self.position[1]]) || edge {
                self.direction = -self.direction;
            }
        }
        self.rise -= ENEMY_GRAVITY * DT;
        self.position[1] += self.rise * DT;
        self.on_ground = false;
        if self.position[1] + self.half[1] < FALL_LINE {
            self.defeated = true;
            return;
        }
        if self.rise > 0.0 {
            return;
        }
        let left = self.position[0] - self.half[0];
        let bottom = self.position[1] - self.half[1];
        let first = cell_of([left + INSET, bottom]);
        let last = cell_of([left + 2.0 * self.half[0] - INSET, bottom]);
        if !supports_cell(world, first) && !supports_cell(world, last) {
            return;
        }
        // O pé no topo da célula em que ele está (`Math.floor(pe / 16) * 16 - h`).
        self.position[1] = first[1] + 0.5 + self.half[1];
        self.rise = 0.0;
        self.on_ground = true;
    }
    /// O encostão com um herói, depois do passo do inimigo. Devolve se as caixas se sobrepõem.
    pub fn touch(&mut self, hero: &mut TileBody, tick: f64) -> bool {
        let own = self.bounds();
        let other = hero.bounds();
        if !own.overlaps(&other) {
            return false;
        }
        let stomp = hero.velocity[1] < 0.0 && own.max[1] - other.min[1] < STOMP_WINDOW;
        if hero.harm.is_some_and(|harm| harm.form == 2.0) {
            self.defeated = true;
            return true;
        }
        match self.kind {
            ActorKind::Spiky => hero.hurt(tick),
            ActorKind::Shell => self.shell_contact(stomp, hero, tick),
            ActorKind::Walker | ActorKind::Flyer => {
                if stomp {
                    hero.velocity[1] = STOMP_BOUNCE;
                    self.defeated = true;
                } else {
                    hero.hurt(tick);
                }
            }
            ActorKind::Boss => {
                if stomp {
                    hero.velocity[1] = STOMP_BOUNCE;
                    self.health -= 1.0;
                    if self.health <= 0.0 {
                        self.defeated = true;
                    }
                } else {
                    hero.hurt(tick);
                }
            }
        }
        true
    }
    /// `proShellContact`: pisar recolhe; encostar no recolhido chuta (para longe do herói); andando
    /// ou chutado, machuca; durante a graça do chute, nada.
    fn shell_contact(&mut self, stomp: bool, hero: &mut TileBody, tick: f64) {
        if stomp {
            hero.velocity[1] = STOMP_BOUNCE;
            self.shell = SHELL_RETRACTED;
            self.grace = KICK_GRACE;
            return;
        }
        if self.shell == SHELL_WALKING {
            hero.hurt(tick);
            return;
        }
        if self.grace > 0.0 {
            return;
        }
        if self.shell == SHELL_RETRACTED {
            self.shell = SHELL_KICKED;
            self.direction = if hero.position[0] - hero.half[0] < self.position[0] - self.half[0] {
                1.0
            } else {
                -1.0
            };
            self.grace = KICK_GRACE;
            return;
        }
        hero.hurt(tick);
    }
}
