// Bridges (edges) rendering
import { CONFIG } from '../core/constants.js';

export class BridgesRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  // Calculate graph center for proper positioning
  getGraphCenter(gameState) {
    if (!gameState || !gameState.graph || !gameState.graph.nodes || gameState.graph.nodes.length === 0) {
      return { x: 0, y: 0, isoX: 0, isoY: 0 };
    }

    // Find bounding box of nodes
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const node of gameState.graph.nodes) {
      minX = Math.min(minX, node.x);
      maxX = Math.max(maxX, node.x);
      minY = Math.min(minY, node.y);
      maxY = Math.max(maxY, node.y);
    }

    // Calculate center in world space
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    // Convert center to isometric to get visual center
    const isoCenterX = centerX - centerY;
    const isoCenterY = (centerX + centerY) * CONFIG.PERSPECTIVE_SCALE_Y;

    return {
      x: centerX,
      y: centerY,
      isoX: isoCenterX,
      isoY: isoCenterY
    };
  }

  // Convert world coordinates to isometric/pseudo-3D screen coordinates
  toIsometric(x, y, z = 0, graphCenter = null) {
    // Canvas center
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    if (graphCenter) {
      // Apply isometric transform
      const isoX = x - y;
      const isoY = (x + y) * CONFIG.PERSPECTIVE_SCALE_Y - z * 0.7;

      // Center the graph on screen by offsetting from graph center
      const screenX = centerX + (isoX - graphCenter.isoX);
      const screenY = centerY + (isoY - graphCenter.isoY);

      return { x: screenX, y: screenY };
    } else {
      // No centering, just transform
      const isoX = centerX + (x - y);
      const isoY = centerY + (x + y) * CONFIG.PERSPECTIVE_SCALE_Y - z * 0.7;
      return { x: isoX, y: isoY };
    }
  }

  render(gameState) {
    if (!gameState.graph) return;

    // Calculate graph center for proper centering
    const graphCenter = this.getGraphCenter(gameState);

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

      // Convert to isometric coordinates (with graph center offset)
      const logZ = CONFIG.LOG_HEIGHT;
      const fromIso = this.toIsometric(fromNode.x, fromNode.y, logZ, graphCenter);
      const toIso = this.toIsometric(toNode.x, toNode.y, logZ, graphCenter);
      const fromIsoGround = this.toIsometric(fromNode.x, fromNode.y, 0, graphCenter);
      const toIsoGround = this.toIsometric(toNode.x, toNode.y, 0, graphCenter);

      const logLength = Math.sqrt(
        Math.pow(toIso.x - fromIso.x, 2) +
        Math.pow(toIso.y - fromIso.y, 2)
      );
      const logAngle = Math.atan2(toIso.y - fromIso.y, toIso.x - fromIso.x);
      const logWidth = CONFIG.LOG_WIDTH;

      this.ctx.save();
      this.ctx.translate(fromIso.x, fromIso.y);
      this.ctx.rotate(logAngle);

      // Log shadow (on ground)
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      this.ctx.beginPath();
      this.ctx.ellipse(
        logLength / 2,
        (fromIsoGround.y - fromIso.y) + 2,
        logLength / 2,
        logWidth * 0.4,
        0, 0, Math.PI * 2
      );
      this.ctx.fill();

      // Log body (3D cylinder in isometric)
      if (!isBurning) {
        // Normal wooden log (top surface)
        this.ctx.fillStyle = CONFIG.COLORS.LOG_WOOD;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, logLength / 2, logWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Log sides (3D effect)
        this.ctx.fillStyle = CONFIG.COLORS.LOG_WOOD_DARK;
        const sideHeight = fromIso.y - fromIsoGround.y;
        this.ctx.fillRect(0, 0, logLength, -sideHeight * 0.3);

        // Wood grain lines
        this.ctx.strokeStyle = CONFIG.COLORS.LOG_WOOD_DARK;
        this.ctx.lineWidth = 1;
        for (let i = 8; i < logLength; i += 15) {
          this.ctx.beginPath();
          this.ctx.arc(i, 0, logWidth * 0.2, 0, Math.PI * 2);
          this.ctx.stroke();
        }

        // Log highlight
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
        // Burning log
        const fireIntensity = Math.sin(Date.now() * 0.01) * 0.3 + 0.7;
        const burnAmount = burningProgress;

        // Remaining wood
        const remainingWidth = logWidth * (1 - burnAmount * 0.5);
        const remainingLength = logLength * (1 - burnAmount * 0.2);

        this.ctx.fillStyle = CONFIG.COLORS.LOG_WOOD;
        this.ctx.beginPath();
        this.ctx.ellipse(logLength / 2, 0, remainingLength / 2, remainingWidth / 2, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Fire effect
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