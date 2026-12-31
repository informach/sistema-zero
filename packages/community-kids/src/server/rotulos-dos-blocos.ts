import {
  Accessibility,
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpFromLine,
  AtSign,
  Award,
  Axis3D,
  Backpack,
  BadgeCheck,
  Bird,
  Blend,
  Bold,
  Bomb,
  Bot,
  Box,
  BoxSelect,
  Braces,
  BrickWall,
  BringToFront,
  Building2,
  Calculator,
  Calendar,
  Camera,
  Car,
  CarFront,
  ChartColumn,
  Check,
  ChevronsUp,
  Circle,
  CircleCheck,
  CircleDot,
  CircleHelp,
  CircleOff,
  CirclePlay,
  CircleStop,
  CircleX,
  Clapperboard,
  ClipboardList,
  Clock,
  Cloud,
  CloudFog,
  CloudSun,
  Code,
  Coins,
  Compass,
  Copy,
  CornerDownLeft,
  Crosshair,
  Cuboid,
  Database,
  Dices,
  DoorClosed,
  DoorOpen,
  Download,
  Eclipse,
  Equal,
  Eraser,
  Eye,
  FastForward,
  FileText,
  Film,
  Fingerprint,
  Flag,
  Flame,
  FlaskConical,
  Focus,
  Footprints,
  Gamepad2,
  Gauge,
  Ghost,
  Gift,
  Globe,
  Grid2X2,
  Grid3X3,
  Group,
  Hand,
  Handshake,
  Hash,
  Heart,
  HeartCrack,
  HeartPulse,
  Hourglass,
  House,
  Image,
  Images,
  Italic,
  Keyboard,
  KeyRound,
  Landmark,
  Layers,
  Lightbulb,
  Link,
  List,
  ListChecks,
  ListOrdered,
  ListPlus,
  Lock,
  type LucideIcon,
  Magnet,
  Map as MapIcon,
  MapPin,
  MapPinPlus,
  Maximize2,
  Medal,
  Megaphone,
  MessageCircle,
  Minus,
  Monitor,
  Mountain,
  MousePointerClick,
  Move,
  MoveHorizontal,
  MoveUp,
  MoveVertical,
  Music,
  Navigation,
  Network,
  Package,
  PaintBucket,
  Paintbrush,
  Palette,
  Palmtree,
  PanelTop,
  Pause,
  PawPrint,
  Pencil,
  PenLine,
  Pentagon,
  PersonStanding,
  Play,
  Plus,
  PlusCircle,
  Puzzle,
  Radio,
  RectangleHorizontal,
  Recycle,
  RefreshCw,
  Repeat,
  Repeat2,
  Rocket,
  RotateCcw,
  RotateCw,
  Route,
  Ruler,
  Sailboat,
  Save,
  Scan,
  Scissors,
  Search,
  Send,
  SendToBack,
  Settings,
  Shapes,
  Shield,
  ShoppingCart,
  Shuffle,
  Sigma,
  Signpost,
  Skull,
  Sparkles,
  Sprout,
  Square,
  Star,
  Stars,
  Sun,
  SunMoon,
  Swords,
  Tag,
  Target,
  TextCursor,
  Timer,
  ToggleRight,
  Tornado,
  TrafficCone,
  Trash2,
  TreePine,
  Triangle,
  Trophy,
  Type,
  Undo2,
  User,
  UserMinus,
  UserPlus,
  UserRoundCheck,
  Users,
  Variable,
  Vibrate,
  Volume2,
  WandSparkles,
  Waves,
  Waypoints,
  Wifi,
  Wind,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react'
import { nomeDaGaveta } from '@/lib/gaveta-visual'

export interface BlocoDoPerfil {
  type: string
  nome: string
  figura?: string
  icone?: LucideIcon
}

// O texto do Blockly inclui espaços para valores, como "Criar sprite em x y largura altura cor".
// A legenda curta e o desenho dependem da ação, nunca do primeiro caractere do nome da gaveta.
const ACOES: Record<string, readonly [LucideIcon, string?]> = {
  sz_js_class_op: [Paintbrush, 'Alterar a classe visual'],
  sz_js_class: [Braces, 'Criar classe'],
  sz_t3d_physics_static_object: [Box, 'Tornar o objeto sólido'],
  sz_t3d_physics_static_city: [Landmark, 'Tornar os prédios sólidos'],
  sz_gk_rpg_on_foe_turn: [Swords, 'Vez do inimigo no RPG'],
  sz_gk_cards_on_enemy_turn: [Layers, 'Vez do inimigo nas cartas'],
  sz_frame_start: [Flag],
  sz_frame_events: [Zap],
  sz_frame_loops: [Repeat],
  sz_js_var_create: [Tag, 'Criar variável'],
  sz_js_var_assign: [Pencil, 'Alterar variável'],
  sz_js_var_increment: [Plus],
  sz_js_if_else: [Waypoints, 'Se, senão se e senão'],
  sz_js_repeat: [Repeat2, 'Repetir'],
  sz_val_number: [Hash],
  sz_val_text: [Type],
  sz_val_color: [Palette],
  sz_val_variable: [Variable],
  sz_val_bool: [ToggleRight],
  sz_val_compare: [Equal],
  sz_val_logic: [Blend],
  sz_val_not: [CircleOff],
  sz_math_arithmetic: [Calculator],
  sz_js_function: [Braces, 'Criar função'],
  sz_js_call_function: [Code],
  sz_val_call_function: [Sigma],
  sz_js_return: [CornerDownLeft],
  sz_val_arg: [Tag],
  sz_g2d_setup_stage: [Monitor, 'Preparar a tela do jogo'],
  sz_g2d_set_scene: [ArrowLeftRight, 'Mudar o estado do jogo'],
  sz_g2d_scene_is: [CircleHelp, 'Verificar o estado do jogo'],
  sz_g2d_restart: [RotateCcw],
  sz_g2d_create_sprite: [Square, 'Criar sprite'],
  sz_g2d_create_image_sprite: [Image, 'Criar sprite com imagem'],
  sz_g2d_draw_sprite: [Pencil],
  sz_g2d_set_image: [Images, 'Trocar imagem do sprite'],
  sz_g2d_destroy_sprite: [Trash2],
  sz_g2d_set_sprite_data: [Save, 'Guardar dado no sprite'],
  sz_g2d_sprite_data: [Database, 'Ler dado do sprite'],
  sz_g2d_set_position: [MapPin, 'Posicionar o sprite'],
  sz_g2d_set_size: [Maximize2, 'Mudar tamanho do sprite'],
  sz_g2d_set_velocity: [FastForward, 'Definir velocidade do sprite'],
  sz_g2d_apply_velocity: [Move, 'Mover com a velocidade definida'],
  sz_g2d_jump_on_ground: [ArrowUpFromLine, 'Pular na tela'],
  sz_g2d_jump_terrain: [Mountain, 'Pular no terreno'],
  sz_g2d_on_key: [Keyboard],
  sz_g2d_on_jump: [ArrowUp, 'Quando o personagem pular'],
  sz_g2d_on_sprite_click: [MousePointerClick, 'Quando tocar no sprite'],
  sz_g2d_key_down: [Check],
  sz_g2d_touches: [Blend, 'Os sprites estão encostando?'],
  sz_g2d_on_overlap: [Zap, 'Quando dois sprites se encostarem'],
  sz_g2d_create_group: [Group],
  sz_g2d_draw_group: [Shapes],
  sz_g2d_add_to_group: [PlusCircle],
  sz_g2d_draw_score: [Trophy, 'Mostrar placar'],
  sz_g2d_draw_pixel_score: [Hash, 'Escrever placar pixel'],
  sz_g2d_load_vector_campaign_level: [Flag, 'Carregar fase'],
  sz_g2d_world_follow_camera: [Camera, 'Seguir o personagem'],
  sz_g2d_play_fx: [Volume2],
  sz_g2d_update_each_frame: [RefreshCw],
  sz_g2d_every_seconds: [Timer, 'Repetir em intervalos'],
  sz_g2d_after_seconds: [Hourglass, 'Depois de alguns segundos'],
  sz_w3d_setup: [Globe, 'Criar o mundo'],
  sz_w3d_terrain: [Mountain, 'Criar morros'],
  sz_w3d_path: [Route, 'Desenhar trilha'],
  sz_w3d_water: [Waves, 'Pôr água'],
  sz_w3d_car: [Car, 'Criar carrinho'],
  sz_w3d_horn: [Megaphone, 'Ligar buzina'],
  sz_w3d_car_lights: [Lightbulb, 'Acender faróis'],
  sz_w3d_car_paint: [Paintbrush, 'Pintar carrinho'],
  sz_w3d_daynight: [SunMoon, 'Dia e noite'],
  multiplayer_when_started: [Flag],
  multiplayer_when_player_joined: [UserPlus],
  multiplayer_when_player_left: [UserMinus],
  multiplayer_player_count: [Users],
  multiplayer_set_team: [Handshake, 'Colocar na equipe'],
  multiplayer_current_player: [UserRoundCheck],
  multiplayer_pass_turn: [ArrowRightLeft, 'Passar a vez'],
  multiplayer_follow_player: [Camera],
  multiplayer_my_player: [User],
  multiplayer_for_each_player: [Repeat],
  multiplayer_is_connected: [Wifi, 'O jogador está conectado?'],
  multiplayer_bind_player: [Fingerprint, 'Associar ao jogador'],
  multiplayer_spawn_shared: [PlusCircle, 'Criar para todos'],
  multiplayer_define_shared: [Database, 'Definir valor compartilhado'],
  multiplayer_set_shared: [Pencil, 'Mudar valor compartilhado'],
  multiplayer_shared_value: [Eye],
  multiplayer_when_shared_changed: [RefreshCw],
  multiplayer_request_action: [Hand, 'Pedir ação da partida'],
  multiplayer_define_action_rule: [ClipboardList, 'Definir regra da ação'],
  multiplayer_team_score: [Trophy],
  multiplayer_set_team_score: [Pencil, 'Mudar os pontos da equipe'],
  multiplayer_define_objective: [Target, 'Criar objetivo coletivo'],
  multiplayer_when_objective_completed: [CircleCheck],
  multiplayer_start_round: [CirclePlay],
  multiplayer_is_my_turn: [CircleHelp, 'É a minha vez?'],
  multiplayer_submit_turn: [Send, 'Enviar jogada'],
  multiplayer_end_round: [CircleStop],
  multiplayer_use_player_controls: [Gamepad2, 'Usar controles do jogador'],
  multiplayer_confirm_point: [Plus, 'Confirmar ponto da equipe'],
  multiplayer_round_result: [Medal],
  multiplayer_declare_winner: [Award, 'Anunciar o vencedor'],
  sz_jt_lembrar_lista: [ListOrdered, 'Lembrar a lista'],
  sz_jt_esconder_depois: [Timer, 'Mostrar e esconder'],
  sz_jt_ordem_da_lista: [Repeat, 'Escolher a ordem da lista'],
  sz_jt_espalhar: [Move, 'Espalhar na cena'],
  sz_jt_parecido: [Shuffle, 'Misturar com outra figura'],
  sz_jt_quantos_achar: [Search, 'Quantos procurar'],
  sz_jt_vale_tocar: [Hand, 'Escolher o que vale tocar'],
  sz_jt_deixar_passar: [ArrowRight, 'Escolher o que deixar passar'],
  sz_jt_ritmo_do_toque: [Clock, 'Mudar o ritmo do toque'],
  sz_jt_alvo_do_salto: [Target, 'Posicionar o alvo'],
  sz_jt_forca_do_salto: [Gauge, 'Ajustar a força do salto'],
  sz_jt_margem_do_salto: [Ruler, 'Ajustar a distância até o alvo'],
  sz_jt_segredo_da_dupla: [Eye, 'Mostrar em segredo'],
  sz_jt_opcoes_da_dupla: [Shuffle, 'Misturar as opções da dupla'],
  sz_jt_passar_aparelho: [Users, 'Passar o aparelho'],
  sz_jt_host: [User],
  sz_jt_object: [Puzzle],
  sz_jt_pick: [Hand, 'Escolher entre opções'],
  sz_jt_ask: [CircleHelp],
  sz_jt_answer: [Check, 'Resposta certa'],
  sz_jt_wrong: [X, 'Respostas erradas'],
  sz_jt_get: [Eye],
  sz_jt_calc: [Calculator],
  sz_jt_pattern: [Repeat, 'Repetir padrão'],
  sz_jt_sequence: [ListOrdered, 'Criar sequência'],
  sz_jt_to_sort: [ArrowDown, 'Pôr números em ordem'],
  sz_jt_to_sort_boxes: [Package, 'Separar itens em caixas'],
  sz_jt_box_when: [Waypoints, 'Escolher a caixa pela regra'],
  sz_jt_box_rest: [Box, 'Guardar o restante'],
  sz_jt_item_has: [Search, 'Conferir o que o item tem'],
  sz_jt_item_number: [Hash, 'Número do item'],
  sz_jt_and: [Blend, 'E'],
  sz_jt_or: [Shuffle, 'Ou'],
  sz_jt_not: [CircleOff],
  sz_jt_build_pieces: [Shapes, 'Peças para montar'],
  sz_jt_grid: [Grid3X3, 'Criar a malha'],
  sz_jt_robot_start: [Bot, 'Posicionar o robô'],
  sz_jt_treasure: [Gift, 'Esconder tesouro'],
  sz_jt_wall: [BrickWall, 'Colocar parede'],
  sz_jt_robot_commands: [Route, 'Comandos do robô'],
  sz_jt_scene_step: [Clapperboard, 'Criar cena'],
  sz_jt_choice: [Waypoints, 'Escolher a próxima cena'],
  sz_jt_show: [Eye, 'Mostrar a pergunta'],
  sz_jt_mechanic: [ListChecks],
  sz_jt_rounds: [Flag, 'Definir número de rodadas'],
  sz_jt_on_miss_mode: [Undo2, 'Escolher o que fazer ao errar'],
  sz_jt_harder: [ArrowUp, 'Aumentar a dificuldade'],
  sz_jt_time: [Timer, 'Tempo para responder'],
  sz_jt_on_hit: [CircleCheck],
  sz_jt_on_miss: [CircleX],
  sz_jt_on_end: [Flag],
  sz_jt_say: [MessageCircle],
  sz_jt_scene: [Image],
  sz_jt_title: [Type],
  sz_jt_win_sound: [Volume2],
  sz_jt_draw: [Dices, 'Sortear a rodada'],
}

// Símbolos comuns às extensões. Sem uma figura que represente a ação, vale o nome visível sozinho.
const SIMBOLOS = new Map<string, LucideIcon>()
function associar(icone: LucideIcon, termos: string) {
  for (const termo of termos.split(' ')) SIMBOLOS.set(termo, icone)
}

associar(Accessibility, 'motion')
associar(Activity, 'perf reduced')
associar(ArrowDown, 'down drop fall gravity ground')
associar(ArrowLeftRight, 'slide')
associar(ArrowRight, 'arrow pass way')
associar(ArrowRightLeft, 'turn')
associar(ArrowUpFromLine, 'jump')
associar(AtSign, 'playerid')
associar(Axis3D, 'axes')
associar(Backpack, 'bag inventory')
associar(BadgeCheck, 'exists has')
associar(Bird, 'flap fly')
associar(
  Blend,
  'alpha arrays collide collider collides collision fade inside join opacity overlap touch touches touching',
)
associar(Bold, 'strong')
associar(Bomb, 'bomb explode explosion explosive')
associar(Box, 'body entity model wireframe')
associar(BoxSelect, 'area hitbox region zone')
associar(Braces, 'css decl js rule')
associar(BrickWall, 'fence solid wall')
associar(BringToFront, 'front')
associar(Building2, 'building city district')
associar(Calculator, 'atan2 hypot math minmax trig')
associar(Calendar, 'date')
associar(Camera, 'camera')
associar(Car, 'car driving ride tire vehicle')
associar(CarFront, 'crash')
associar(ChartColumn, 'chart stats')
associar(ChevronsUp, 'ladder')
associar(Circle, 'arc circle ellipse')
associar(CircleDot, 'ball')
associar(CircleOff, 'hide null')
associar(CircleStop, 'break stop')
associar(Clapperboard, 'cutscene scene')
associar(ClipboardList, 'mission quest')
associar(Clock, 'cooldown interval promise seconds time timeout')
associar(Cloud, 'balloon balloonpath cloud')
associar(CloudFog, 'fog')
associar(CloudSun, 'clouds daynight season sky weather')
associar(Code, 'class console constructor ctor function member method')
associar(Coins, 'coins')
associar(Compass, 'angle')
associar(Copy, 'clone instances mold molds template')
associar(CornerDownLeft, 'return')
associar(Crosshair, 'aim aiming catch caught nearest seek shooter target')
associar(Cuboid, 'object perspective vector3d')
associar(Database, 'data dataset json storage')
associar(Dices, 'chance dice random')
associar(DoorClosed, 'exit')
associar(DoorOpen, 'door enter load')
associar(Download, 'import')
associar(Eclipse, 'dark shadow shadows')
associar(Eraser, 'clear cull offscreen prune')
associar(Eye, 'blur near patrol show visible')
associar(FastForward, 'speed')
associar(FileText, 'desc file p span')
associar(Film, 'anim animate animation animations keyframes sheet')
associar(Flag, 'campaign checkpoint finish flag goal race rivals start')
associar(Flame, 'campfire fire flame')
associar(FlaskConical, 'potion')
associar(Focus, 'center focus')
associar(Footprints, 'stomp walk wander')
associar(Gamepad2, 'controls game gamepad keys platformer')
associar(Gauge, 'thrust vel velocity')
associar(Ghost, 'enemy')
associar(Gift, 'give')
associar(Globe, 'world')
associar(Grid2X2, 'space tile')
associar(Grid3X3, 'board cell cells grid matrix')
associar(Group, 'group')
associar(Hand, 'button drag friction')
associar(Hash, 'count')
associar(Heart, 'alive health life')
associar(HeartCrack, 'damage hurt inflict')
associar(HeartPulse, 'heal')
associar(Hourglass, 'await wait')
associar(House, 'barn house')
associar(Image, 'backdrop background bg image')
associar(Italic, 'em')
associar(KeyRound, 'keydown')
associar(Keyboard, 'input key')
associar(Layers, 'card cards index layer level overflow pile stack')
associar(Lightbulb, 'lamp light lighthouse lights')
associar(Link, 'link')
associar(List, 'array li list menu options ul')
associar(ListChecks, 'ask form option')
associar(ListPlus, 'push')
associar(Lock, 'lock')
associar(Magnet, 'physics')
associar(MapIcon, 'map minimap tilemap')
associar(MapPin, 'marker place point pos position')
associar(MapPinPlus, 'spawn')
associar(Maximize2, 'resize scale size')
associar(Medal, 'achievement reward xp')
associar(Megaphone, 'alert horn')
associar(MessageCircle, 'comment emote say talk whisper')
associar(Minus, 'subtract')
associar(Monitor, 'desktop device fullscreen media render renderer responsive screen')
associar(Mountain, 'crater flatten terrain')
associar(
  MousePointerClick,
  'action click cursor hover mouse mousemove mouseover onclick pick pointer pressed select',
)
associar(Move, 'move moving offset transform translate vector2d')
associar(MoveHorizontal, 'arrows line width')
associar(MoveUp, 'bounce')
associar(MoveVertical, 'height')
associar(Music, 'music tone')
associar(Navigation, 'direction face facing forward nav step towards yaw')
associar(Network, 'connect network')
associar(Package, 'collect collectible item')
associar(PaintBucket, 'fill')
associar(Palette, 'appearance color gradient look material paint texture')
associar(Palmtree, 'islands')
associar(
  PanelTop,
  'align border display flex gap header html justify main margin padding stage structure',
)
associar(Pause, 'pause paused')
associar(PawPrint, 'animals creature dino wild')
associar(PenLine, 'edit')
associar(Pencil, 'canvas draw stroke')
associar(Pentagon, 'polygon polyline')
associar(PersonStanding, 'char character characters hero npc person sprite')
associar(Play, 'continue play resume')
associar(Plus, 'add')
associar(PlusCircle, 'create')
associar(Puzzle, 'part')
associar(Radio, 'signal')
associar(RectangleHorizontal, 'rect rectangle')
associar(Recycle, 'recycle')
associar(RefreshCw, 'update')
associar(Repeat, 'for repeat while')
associar(Rocket, 'launch rocket ship')
associar(RotateCcw, 'reset respawn restart restore')
associar(RotateCw, 'rot rotate rotation spin')
associar(Route, 'crosser path road rows stickpath track trail traverse wrap')
associar(Ruler, 'distance meters')
associar(Sailboat, 'boat')
associar(Save, 'save saved')
associar(Scan, 'fov')
associar(Scissors, 'clip')
associar(Search, 'search')
associar(Send, 'fetch submit throw thrower')
associar(SendToBack, 'back')
associar(Settings, 'attribute config prop property quality setup style')
associar(Shapes, 'defs primitive shape svg symbol use')
associar(Shield, 'invasion invincible shield')
associar(ShoppingCart, 'buy')
associar(Shuffle, 'scatter shuffle')
associar(Signpost, 'sign')
associar(Skull, 'dead death kill kills')
associar(Sparkles, 'burst confetti effect effects emitter evolve fireflies fx particles special')
associar(Sprout, 'crops grass seed')
associar(Square, 'div footer section slot')
associar(Star, 'fireworks star')
associar(Stars, 'starfield')
associar(Sun, 'ambient flash intensity')
associar(Swords, 'attack battle battler encounter foe luta swing trainer')
associar(Target, 'bowling hit pins shoot shot')
associar(TextCursor, 'spacing')
associar(Timer, 'dt frame frames timer')
associar(ToggleRight, 'state')
associar(Tornado, 'tornado')
associar(TrafficCone, 'traffic')
associar(Trash2, 'destroy remove')
associar(TreePine, 'forest tree')
associar(Triangle, 'triangle')
associar(Trophy, 'score')
associar(Type, 'font h1 h2 h3 label letters text textarea title')
associar(Undo2, 'knockback')
associar(User, 'player super this')
associar(Users, 'each riders team')
associar(Variable, 'new value var variable')
associar(Vibrate, 'shake')
associar(Volume2, 'ambience noise sound volume')
associar(WandSparkles, 'blink')
associar(Waves, 'shockwave swim water waterfall wave')
associar(Waypoints, 'bridge case child curve element selector switch ternary transition tween')
associar(Wind, 'drift wind windmill')
associar(Zap, 'emit event power powerup trigger')
associar(ZoomIn, 'zoom')

export function apresentacaoDoBloco(type: string, label: string): BlocoDoPerfil {
  const [acao, curto] = ACOES[type] ?? []
  const nome = curto ?? nomeDaGaveta(label)
  if (acao) return { type, nome, icone: acao }
  // A última palavra específica distingue, por exemplo, car_speed de car_lights.
  const partes = type.split('_')
  for (let i = partes.length - 1; i >= 2; i--) {
    const icone = SIMBOLOS.get(partes[i] ?? '')
    if (icone) return { type, nome, icone }
  }
  return { type, nome }
}
