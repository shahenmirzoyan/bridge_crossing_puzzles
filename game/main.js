// Main orchestration file
import { CONFIG, DEFAULT_GRAPH } from './core/constants.js';
import { GameState } from './core/state.js';
import { getDefaultGraph, getNodeAtPosition, canMoveToNode, screenToWorld, getGraphCenter } from './core/logic.js';
import { InputSystem } from './systems/input.js';
import { AudioSystem } from './systems/audio.js';
import { RippleSystem } from './systems/ripples.js';
import { Renderer } from './rendering/renderer.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    if (!canvas) {
      throw new Error('Canvas element is required');
    }

    this.canvas.width = CONFIG.CANVAS_WIDTH;
    this.canvas.height = CONFIG.CANVAS_HEIGHT;

    // Initialize systems
    this.gameState = new GameState();
    this.inputSystem = new InputSystem(canvas);
    this.audioSystem = new AudioSystem();
    this.rippleSystem = new RippleSystem(canvas);
    this.renderer = new Renderer(canvas);

    // Setup ripple callback for game state
    this.gameState.setRippleCallback((worldX, worldY, size) => {
      const graphCenter = getGraphCenter(this.gameState.graph);
      this.rippleSystem.createWorldRipple(worldX, worldY, size, graphCenter);
    });

    // Setup input handlers
    this.inputSystem.initialize();
    this.inputSystem.onClick((x, y) => this.handleClick(x, y));

    // Initialize game
    this.init();

    // Start game loop
    this.lastTime = performance.now();
    this.gameLoop();

    console.log('Game initialized:', {
      canvasSize: { width: this.canvas.width, height: this.canvas.height },
      graphNodes: this.gameState.graph?.nodes?.length || 0,
      graphEdges: this.gameState.graph?.edges?.length || 0
    });
  }

  init() {
    // Load graph (using default for now)
    const graph = getDefaultGraph();
    console.log('Graph loaded:', graph);
    this.gameState.setGraph(graph);
    this.gameState.state = CONFIG.GAME_STATES.SELECTING_START;

    console.log('Game state after init:', {
      hasGraph: !!this.gameState.graph,
      nodeCount: this.gameState.graph?.nodes?.length,
      edgeCount: this.gameState.graph?.edges?.length,
      state: this.gameState.state
    });

    // Initial render
    this.render();
    console.log('Initial render called');
  }

  handleClick(x, y) {
    if (!this.gameState.graph) return;

    // Calculate graph center for proper coordinate conversion
    const graphCenter = getGraphCenter(this.gameState.graph);

    // Convert screen coordinates to world coordinates (isometric inverse)
    const world = screenToWorld(x, y, this.canvas.width, this.canvas.height, graphCenter);

    const nodeRadius = CONFIG.NODE_RADIUS + 10; // Add some click padding
    const nodeId = getNodeAtPosition(this.gameState.graph, world.x, world.y, nodeRadius);

    if (nodeId === null) return;

    // Handle start node selection
    if (this.gameState.state === CONFIG.GAME_STATES.SELECTING_START) {
      if (this.gameState.selectStartNode(nodeId)) {
        this.audioSystem.playMove();
        this.rippleSystem.createRipple(x, y, 'small');
      }
      return;
    }

    // Handle node movement during gameplay
    if (this.gameState.state === CONFIG.GAME_STATES.PLAYING) {
      if (canMoveToNode(this.gameState, nodeId)) {
        if (this.gameState.moveToNode(nodeId)) {
          this.audioSystem.playMove();
          this.rippleSystem.createRipple(x, y, 'small');
        }
      }
    }
  }

  update(deltaTime) {
    this.gameState.update();
    this.rippleSystem.update();

    // Check for state transitions that trigger audio
    if (this.gameState.state === CONFIG.GAME_STATES.GAME_OVER) {
      this.audioSystem.playGameOver();
    } else if (this.gameState.state === CONFIG.GAME_STATES.WON) {
      this.audioSystem.playVictory();
    }
  }

  render() {
    try {
      this.renderer.render(this.gameState, this.rippleSystem);
    } catch (error) {
      console.error('Error during render:', error);
      // Fallback: show error on canvas
      const ctx = this.canvas.getContext('2d');
      ctx.fillStyle = 'red';
      ctx.font = '20px Arial';
      ctx.fillText('Render error: ' + error.message, 50, 100);
    }
  }

  gameLoop(currentTime = performance.now()) {
    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame((time) => this.gameLoop(time));
  }
}

// Initialize game when DOM is loaded
if (typeof window !== 'undefined') {
  const initGame = () => {
    const canvas = document.getElementById('gameCanvas');
    if (canvas) {
      try {
        console.log('Initializing game...');
        new Game(canvas);
        console.log('Game initialization complete');
      } catch (error) {
        console.error('Error initializing game:', error);
        // Show error on canvas
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'red';
        ctx.font = '20px Arial';
        ctx.fillText('Game initialization error. Check console.', 50, 100);
      }
    } else {
      console.error('Canvas element not found!');
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initGame);
  } else {
    // DOM already loaded
    initGame();
  }
} else {
  // For testing without DOM
  console.log('Game module loaded (no window object)');
}