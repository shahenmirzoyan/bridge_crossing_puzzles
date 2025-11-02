// Main renderer that orchestrates all rendering
import { BackgroundRenderer } from './background.js';
import { BridgesRenderer } from './bridges.js';
import { UIRenderer } from './ui.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.backgroundRenderer = new BackgroundRenderer(canvas);
    this.bridgesRenderer = new BridgesRenderer(canvas);
    this.uiRenderer = new UIRenderer(canvas);
  }
  
  render(gameState, rippleSystem) {
    if (!this.ctx) {
      console.error('Canvas context not available!');
      return;
    }
    
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Render in order: background, ripples, bridges, UI
    this.backgroundRenderer.render();
    
    if (rippleSystem) {
      rippleSystem.render(this.ctx);
    }
    
    if (gameState && gameState.graph) {
      this.bridgesRenderer.render(gameState);
      this.uiRenderer.render(gameState);
    }
  }
}
