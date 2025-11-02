// Bridges (edges) rendering
import { CONFIG } from '../core/constants.js';

export class BridgesRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }
  
  render(gameState) {
    if (!gameState.graph) return;
    
    // Render all edges/bridges as logs
    for (const edge of gameState.graph.edges) {
      const fromNode = gameState.graph.nodes[edge.from];
      const toNode = gameState.graph.nodes[edge.to];
      
      if (!fromNode || !toNode) continue;
      
      const isUsed = gameState.isEdgeUsed(edge);
      const burningProgress = isUsed ? gameState.getEdgeCrumblingProgress(edge) : 0;
      const isBurning = gameState.isEdgeBurning ? gameState.isEdgeBurning(edge) : false;
      
      if (isUsed && burningProgress >= 1) {
        // Fully burned - don't render
        continue;
      }
      
      // Calculate log position and angle
      const dx = toNode.x - fromNode.x;
      const dy = toNode.y - fromNode.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);
      
      const logWidth = CONFIG.LOG_WIDTH;
      const logLength = length;
      
      this.ctx.save();
      this.ctx.translate(fromNode.x, fromNode.y);
      this.ctx.rotate(angle);
      
      // Log shadow (oval from above view, already rotated)
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      this.ctx.beginPath();
      this.ctx.ellipse(logLength / 2, logWidth + 3, logLength * 0.5, logWidth * 0.4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Log body (wood) - viewed from above as a rounded rectangle/ellipse
      if (!isBurning) {
        // Normal wooden log (elliptical from above)
        this.ctx.fillStyle = CONFIG.COLORS.LOG_WOOD;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, logLength / 2, logWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Wood grain/rings (concentric circles from above)
        this.ctx.strokeStyle = CONFIG.COLORS.LOG_WOOD_DARK;
        this.ctx.lineWidth = 1;
        for (let i = 5; i < logLength; i += 12) {
          const ringRadius = Math.min(i, logLength - i) * 0.15;
          this.ctx.beginPath();
          this.ctx.arc(i, 0, ringRadius, 0, Math.PI * 2);
          this.ctx.stroke();
        }
        
        // Log highlight (top-down lighting)
        const highlightGradient = this.ctx.createLinearGradient(0, -logWidth / 2, 0, logWidth / 2);
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        this.ctx.fillStyle = highlightGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, logLength / 2, logWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Log outline
        this.ctx.strokeStyle = CONFIG.COLORS.LOG_WOOD_DARK;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, logLength / 2, logWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.stroke();
      } else {
        // Burning log (shrinking ellipse)
        const fireIntensity = Math.sin(Date.now() * 0.01) * 0.3 + 0.7;
        const burnAmount = burningProgress;
        
        // Remaining wood (shrinking as it burns)
        const remainingWidth = logWidth * (1 - burnAmount * 0.5);
        const remainingLength = logLength * (1 - burnAmount * 0.2);
        
        this.ctx.fillStyle = CONFIG.COLORS.LOG_WOOD;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, remainingLength / 2, remainingWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Fire effect on burning part (from above - circular fire)
        this.drawFire(this.ctx, logLength / 2, 0, remainingLength, remainingWidth, fireIntensity);
      }
      
      this.ctx.restore();
    }
  }
  
  drawFire(ctx, centerX, centerY, width, height, intensity) {
    const time = Date.now() * 0.01;
    const radius = Math.max(width, height) * 0.5;
    
    // Fire viewed from above - circular/radial pattern
    for (let i = 0; i < 4; i++) {
      const layerRadius = radius * (1 + i * 0.3) * intensity;
      const layerIntensity = intensity * (1 - i * 0.15);
      
      ctx.save();
      ctx.globalAlpha = layerIntensity;
      
      // Radial gradient for fire (from above)
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, layerRadius);
      if (i === 0) {
        gradient.addColorStop(0, CONFIG.COLORS.FIRE_YELLOW);
        gradient.addColorStop(0.5, CONFIG.COLORS.FIRE_ORANGE);
        gradient.addColorStop(1, CONFIG.COLORS.FIRE_RED);
      } else {
        gradient.addColorStop(0, CONFIG.COLORS.FIRE_ORANGE);
        gradient.addColorStop(0.7, CONFIG.COLORS.FIRE_RED);
        gradient.addColorStop(1, 'rgba(255, 107, 53, 0)');
      }
      
      ctx.fillStyle = gradient;
      
      // Wavy circular fire (viewed from above)
      ctx.beginPath();
      const points = 32;
      for (let j = 0; j <= points; j++) {
        const angle = (j / points) * Math.PI * 2;
        const wave = Math.sin(angle * 3 + time) * 5 + Math.cos(angle * 2 + time * 0.7) * 3;
        const r = layerRadius + wave;
        const px = centerX + Math.cos(angle) * r;
        const py = centerY + Math.sin(angle) * r;
        
        if (j === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    
    // Embers/sparks floating around (from above view - circular sparks)
    for (let i = 0; i < 8; i++) {
      const sparkAngle = (i / 8) * Math.PI * 2 + time;
      const sparkDistance = radius * 0.7 + Math.sin(time * 2 + i) * radius * 0.3;
      const sparkX = centerX + Math.cos(sparkAngle) * sparkDistance;
      const sparkY = centerY + Math.sin(sparkAngle) * sparkDistance;
      const sparkSize = 1.5 + Math.sin(time * 3 + i) * 0.5;
      
      ctx.save();
      ctx.globalAlpha = intensity * 0.9;
      ctx.fillStyle = CONFIG.COLORS.FIRE_YELLOW;
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
