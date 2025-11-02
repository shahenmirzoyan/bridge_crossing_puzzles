// Bridges (edges) rendering - logs sink after character crosses
import { CONFIG } from '../core/constants.js';

export class BridgesRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  getGraphCenter(gameState) {
    if (!gameState || !gameState.graph || !gameState.graph.nodes || gameState.graph.nodes.length === 0) {
      return { x: 0, y: 0, isoX: 0, isoY: 0 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const node of gameState.graph.nodes) {
      minX = Math.min(minX, node.x);
      maxX = Math.max(maxX, node.x);
      minY = Math.min(minY, node.y);
      maxY = Math.max(maxY, node.y);
    }

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const isoCenterX = centerX - centerY;
    const isoCenterY = (centerX + centerY) * CONFIG.PERSPECTIVE_SCALE_Y;

    return {
      x: centerX,
      y: centerY,
      isoX: isoCenterX,
      isoY: isoCenterY
    };
  }

  toIsometric(x, y, z = 0, graphCenter = null) {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    if (graphCenter) {
      const isoX = x - y;
      const isoY = (x + y) * CONFIG.PERSPECTIVE_SCALE_Y - z * 0.7;
      const screenX = centerX + (isoX - graphCenter.isoX);
      const screenY = centerY + (isoY - graphCenter.isoY);
      return { x: screenX, y: screenY };
    } else {
      const isoX = centerX + (x - y);
      const isoY = centerY + (x + y) * CONFIG.PERSPECTIVE_SCALE_Y - z * 0.7;
      return { x: isoX, y: isoY };
    }
  }

  render(gameState) {
    if (!gameState.graph) return;

    const graphCenter = this.getGraphCenter(gameState);

    for (const edge of gameState.graph.edges) {
      const fromNode = gameState.graph.nodes[edge.from];
      const toNode = gameState.graph.nodes[edge.to];

      if (!fromNode || !toNode) continue;

      const isUsed = gameState.isEdgeUsed(edge);
      const sinkingProgress = isUsed ? gameState.getEdgeCrumblingProgress(edge) : 0;

      if (sinkingProgress >= 1) {
        // Fully sunk - don't render
        continue;
      }

      // Adjust log height and transparency for sinking animation
      let logZ = CONFIG.LOG_HEIGHT * (1 - sinkingProgress * 0.8);

      const fromIso = this.toIsometric(fromNode.x, fromNode.y, logZ, graphCenter);
      const toIso = this.toIsometric(toNode.x, toNode.y, logZ, graphCenter);
      const fromIsoGround = this.toIsometric(fromNode.x, fromNode.y, 0, graphCenter);

      const logLength = Math.sqrt(
        Math.pow(toIso.x - fromIso.x, 2) +
        Math.pow(toIso.y - fromIso.y, 2)
      );
      const logAngle = Math.atan2(toIso.y - fromIso.y, toIso.x - fromIso.x);
      const logWidth = CONFIG.LOG_WIDTH * (1 - sinkingProgress * 0.3);

      this.ctx.save();

      // Apply transparency for sinking
      if (sinkingProgress > 0) {
        this.ctx.globalAlpha = 1 - sinkingProgress * 0.5;
      }

      this.ctx.translate(fromIso.x, fromIso.y);
      this.ctx.rotate(logAngle);

      // Log shadow (fades as it sinks)
      this.ctx.fillStyle = `rgba(0, 0, 0, ${0.25 * (1 - sinkingProgress)})`;
      this.ctx.beginPath();
      this.ctx.ellipse(
        logLength / 2,
        (fromIsoGround.y - fromIso.y) + 2,
        logLength / 2,
        logWidth * 0.4,
        0, 0, Math.PI * 2
      );
      this.ctx.fill();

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

      this.ctx.restore();
    }
  }
}