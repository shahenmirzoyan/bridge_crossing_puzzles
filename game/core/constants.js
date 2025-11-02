// Game configuration constants
export const CONFIG = {
  // Canvas settings
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 600,
  
  // 3D Perspective settings
  PERSPECTIVE_ANGLE: Math.PI / 6, // 30 degrees - pseudo-3D angle
  PERSPECTIVE_SCALE_Y: 0.5, // Y-axis scaling for depth
  PERSPECTIVE_OFFSET: 0.3, // Offset for isometric look
  
  // Node settings (platforms)
  NODE_RADIUS: 35,
  NODE_SELECTED_RADIUS: 40,
  NODE_SINKING_SPEED: 2,
  PLATFORM_HEIGHT: 15,
  
  // Edge/Bridge settings (logs)
  LOG_WIDTH: 12,
  LOG_HEIGHT: 8, // Height in 3D view
  LOG_CRUMBLE_DURATION: 800, // ms - how long burning takes
  BURN_ANIMATION_SPEED: 0.02,
  
  // Character settings
  CHARACTER_SIZE: 18,
  CHARACTER_HEIGHT: 24, // Height of character in 3D
  CHARACTER_SPEED: 2.5,
  RUN_CYCLE_SPEED: 0.6, // Speed of running cycle (animations per second)
  RUN_FRAMES: 8, // Number of frames in running cycle
  
  // Colors
  COLORS: {
    PLATFORM_WOOD: '#8B6F47',
    PLATFORM_WOOD_DARK: '#6B5637',
    PLATFORM_WOOD_LIGHT: '#A6875A',
    PLATFORM_SELECTED: '#D4A574',
    LOG_WOOD: '#654321',
    LOG_WOOD_DARK: '#3E2723',
    LOG_BURNING: '#FF6B35',
    LOG_BURNING_BRIGHT: '#FF8C42',
    BACKGROUND: '#E8F4F8',
    WATER: '#4A90E2',
    WATER_DEEP: '#2E5C8A',
    CHARACTER_HEAD: '#FFD93D',
    CHARACTER_BODY: '#6BCAE2',
    CHARACTER_LEGS: '#4A90E2',
    TEXT: '#2C3E50',
    GAME_OVER_CIRCLE: '#FF0000',
    FIRE_ORANGE: '#FF8C42',
    FIRE_RED: '#FF6B35',
    FIRE_YELLOW: '#FFD93D'
  },
  
  // Animation settings
  ANIMATION_FPS: 60,
  
  // Game state
  GAME_STATES: {
    MENU: 'menu',
    SELECTING_START: 'selecting_start',
    PLAYING: 'playing',
    GAME_OVER: 'game_over',
    WON: 'won'
  }
};

// Default graph layout (can be randomized or loaded from levels)
export const DEFAULT_GRAPH = {
  nodes: [
    { id: 0, x: 200, y: 150 },
    { id: 1, x: 400, y: 150 },
    { id: 2, x: 600, y: 150 },
    { id: 3, x: 300, y: 300 },
    { id: 4, x: 500, y: 300 },
    { id: 5, x: 400, y: 450 }
  ],
  edges: [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 0, to: 3 },
    { from: 1, to: 3 },
    { from: 1, to: 4 },
    { from: 2, to: 4 },
    { from: 3, to: 5 },
    { from: 4, to: 5 }
  ]
};
