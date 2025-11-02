// UI rendering (nodes, character, game over indicators)
import { CONFIG } from '../core/constants.js';

export class UIRenderer {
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
    if (!gameState || !gameState.graph) {
      console.warn('UIRenderer: No graph in gameState', gameState);
      return;
    }

    if (!gameState.graph.nodes || gameState.graph.nodes.length === 0) {
      console.warn('UIRenderer: Graph has no nodes');
      return;
    }

    // Calculate graph center for proper centering
    const graphCenter = this.getGraphCenter(gameState);

    // Render nodes as wooden platforms
    for (let i = 0; i < gameState.graph.nodes.length; i++) {
      const node = gameState.graph.nodes[i];
      const isCurrent = i === gameState.currentNode;
      const isSunk = gameState.sunkNodes.has(i);
      const sinkingProgress = gameState.getNodeSinkingProgress(i);

      if (isSunk || sinkingProgress >= 1) {
        continue;
      }

      let radius = CONFIG.NODE_RADIUS;
      let platformY = node.y;

      if (isCurrent) {
        radius = CONFIG.NODE_SELECTED_RADIUS;
      }

      // Adjust for sinking animation
      if (sinkingProgress > 0) {
        radius *= (1 - sinkingProgress * 0.5);
        platformY += sinkingProgress * 50; // Sink into water
        const alpha = 1 - sinkingProgress;
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
      }

      // Render wooden platform in pseudo-3D isometric view
      const woodColor = isCurrent ? CONFIG.COLORS.PLATFORM_SELECTED : CONFIG.COLORS.PLATFORM_WOOD;
      const platformZ = CONFIG.PLATFORM_HEIGHT;

      // Convert to isometric coordinates (with graph center offset)
      const isoCenter = this.toIsometric(node.x, platformY, 0, graphCenter);
      const isoTop = this.toIsometric(node.x, platformY, platformZ, graphCenter);

      // Platform shadow (on ground)
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      this.ctx.beginPath();
      this.ctx.ellipse(isoCenter.x + 3, isoCenter.y + 3, radius * 1.2, radius * 0.6, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      // Platform side (3D cylinder effect)
      const sideHeight = isoTop.y - isoCenter.y;
      this.ctx.fillStyle = CONFIG.COLORS.PLATFORM_WOOD_DARK;
      this.ctx.beginPath();
      this.ctx.ellipse(isoCenter.x, isoCenter.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Platform top surface (ellipse in isometric)
      this.ctx.fillStyle = woodColor;
      this.ctx.beginPath();
      this.ctx.ellipse(isoTop.x, isoTop.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Wood grain lines (horizontal on top surface)
      this.ctx.strokeStyle = CONFIG.COLORS.PLATFORM_WOOD_DARK;
      this.ctx.lineWidth = 1;
      for (let j = -2; j <= 2; j++) {
        const offsetY = isoTop.y + (j * 3);
        this.ctx.beginPath();
        this.ctx.ellipse(isoTop.x, offsetY, radius * 0.95, radius * 0.25, 0, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      // Platform top highlight
      const highlightGradient = this.ctx.createLinearGradient(
        isoTop.x - radius, isoTop.y - radius * 0.3,
        isoTop.x + radius, isoTop.y + radius * 0.3
      );
      highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
      highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      this.ctx.fillStyle = highlightGradient;
      this.ctx.beginPath();
      this.ctx.ellipse(isoTop.x, isoTop.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      // Platform outline
      this.ctx.strokeStyle = CONFIG.COLORS.PLATFORM_WOOD_DARK;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.ellipse(isoTop.x, isoTop.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
      this.ctx.stroke();

      if (sinkingProgress > 0) {
        this.ctx.restore();
      }
    }

    // Render 3D character sprite in pseudo-3D isometric view
    // (graphCenter already calculated above)
    if (gameState.characterPosition) {
      const worldX = gameState.characterPosition.x;
      const worldY = gameState.characterPosition.y;
      const isMoving = !!gameState.characterTarget;

      // Determine facing direction based on movement
      let facingRight = true;
      if (gameState.characterTarget) {
        facingRight = gameState.characterTarget.x > worldX;
      } else if (gameState.currentNode !== null && gameState.path.length > 1) {
        const prevNodeId = gameState.path[gameState.path.length - 2];
        const prevNode = gameState.graph.nodes[prevNodeId];
        facingRight = worldX > prevNode.x;
      }

      // Running animation frame
      let frame = 0;
      if (isMoving) {
        const animTime = Date.now() * CONFIG.RUN_CYCLE_SPEED * 0.001;
        frame = Math.floor(animTime * CONFIG.RUN_FRAMES) % CONFIG.RUN_FRAMES;
      }

      // Convert world position to isometric (with graph center offset)
      // Character should be on top of platform
      const charZ = CONFIG.PLATFORM_HEIGHT + CONFIG.CHARACTER_HEIGHT * 0.5;
      const isoPos = this.toIsometric(worldX, worldY, charZ, graphCenter);

      // Character shadow on ground (at platform level)
      const shadowPos = this.toIsometric(worldX, worldY, CONFIG.PLATFORM_HEIGHT, graphCenter);
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(shadowPos.x, shadowPos.y, CONFIG.CHARACTER_SIZE * 0.6, CONFIG.CHARACTER_SIZE * 0.3, 0, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.save();
      this.ctx.translate(isoPos.x, isoPos.y);
      if (!facingRight) {
        this.ctx.scale(-1, 1);
      }

      // Render character sprite in 3D (side view in isometric space)
      this.renderCharacterSprite(frame, isMoving);

      this.ctx.restore();
    }

    // Render game over indicators (circles around unsunk nodes)
    if (gameState.state === CONFIG.GAME_STATES.GAME_OVER) {
      const unsunkNodes = gameState.getUnsunkNodes();

      // (graphCenter already calculated above)

      for (const { node } of unsunkNodes) {
        // Convert to isometric (with graph center offset)
        const isoPos = this.toIsometric(node.x, node.y, CONFIG.PLATFORM_HEIGHT, graphCenter);
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;

        this.ctx.save();
        this.ctx.strokeStyle = CONFIG.COLORS.GAME_OVER_CIRCLE;
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([5, 5]);
        this.ctx.globalAlpha = pulse;
        this.ctx.beginPath();
        this.ctx.ellipse(
          isoPos.x,
          isoPos.y,
          CONFIG.NODE_RADIUS + 20,
          (CONFIG.NODE_RADIUS + 20) * CONFIG.PERSPECTIVE_SCALE_Y,
          0,
          0,
          Math.PI * 2
        );
        this.ctx.stroke();
        this.ctx.restore();
      }
    }

    // Render game state messages
    this.renderGameStateMessages(gameState);
  }

  // Render character sprite with running animation
  renderCharacterSprite(frame, isMoving) {
    const bodyWidth = CONFIG.CHARACTER_SIZE * 0.8;
    const bodyHeight = CONFIG.CHARACTER_SIZE * 0.9;
    const headRadius = CONFIG.CHARACTER_SIZE * 0.4;

    // Calculate running animation values
    const runCycle = frame / CONFIG.RUN_FRAMES;
    const legLift = isMoving ? Math.sin(runCycle * Math.PI * 2) * 8 : 0;
    const armSwing = isMoving ? Math.sin(runCycle * Math.PI * 2) * 20 : 0;
    const bodyBounce = isMoving ? Math.abs(Math.sin(runCycle * Math.PI * 2)) * 2 : 0;

    // Head (at top, with slight bounce) - character base is at platform level
    const baseY = 0; // Character base position (on platform)
    const headY = baseY - CONFIG.CHARACTER_HEIGHT * 0.7 - bodyBounce;
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_HEAD;
    this.ctx.beginPath();
    this.ctx.arc(0, headY, headRadius, 0, Math.PI * 2);
    this.ctx.fill();

    // Head outline
    this.ctx.strokeStyle = '#E6C252';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(0, headY, headRadius, 0, Math.PI * 2);
    this.ctx.stroke();

    // Eyes
    this.ctx.fillStyle = '#1a1a1a';
    this.ctx.beginPath();
    this.ctx.arc(-headRadius * 0.3, headY - headRadius * 0.2, 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.arc(headRadius * 0.3, headY - headRadius * 0.2, 2, 0, Math.PI * 2);
    this.ctx.fill();

    // Body (torso) - positioned below head
    const bodyY = headY + headRadius + bodyHeight * 0.1;
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_BODY;
    this.ctx.fillRect(-bodyWidth / 2, bodyY, bodyWidth, bodyHeight);

    // Body outline
    this.ctx.strokeStyle = '#4A90B8';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(-bodyWidth / 2, bodyY, bodyWidth, bodyHeight);

    // Arms (swinging when running)
    const armWidth = CONFIG.CHARACTER_SIZE * 0.12;
    const armLength = CONFIG.CHARACTER_SIZE * 0.7;
    const armAngle1 = armSwing;
    const armAngle2 = -armSwing;

    // Left arm
    this.ctx.save();
    this.ctx.translate(-bodyWidth / 2, bodyY + bodyHeight * 0.2);
    this.ctx.rotate(armAngle1 * Math.PI / 180);
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_BODY;
    this.ctx.fillRect(-armWidth / 2, 0, armWidth, armLength);
    this.ctx.strokeStyle = '#4A90B8';
    this.ctx.strokeRect(-armWidth / 2, 0, armWidth, armLength);
    // Hand
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_HEAD;
    this.ctx.beginPath();
    this.ctx.arc(0, armLength, armWidth * 0.8, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();

    // Right arm
    this.ctx.save();
    this.ctx.translate(bodyWidth / 2, bodyY + bodyHeight * 0.2);
    this.ctx.rotate(armAngle2 * Math.PI / 180);
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_BODY;
    this.ctx.fillRect(-armWidth / 2, 0, armWidth, armLength);
    this.ctx.strokeStyle = '#4A90B8';
    this.ctx.strokeRect(-armWidth / 2, 0, armWidth, armLength);
    // Hand
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_HEAD;
    this.ctx.beginPath();
    this.ctx.arc(0, armLength, armWidth * 0.8, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();

    // Legs (running animation - alternating lift)
    const legWidth = CONFIG.CHARACTER_SIZE * 0.15;
    const legLength = CONFIG.CHARACTER_SIZE * 0.8;
    const legY = bodyY + bodyHeight - 2; // Slightly adjust leg start position

    const leftLift = frame % 2 === 0 ? legLift : -legLift;
    const rightLift = frame % 2 === 0 ? -legLift : legLift;

    // Left leg
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_LEGS;
    this.ctx.fillRect(-bodyWidth * 0.3 - legWidth / 2, legY, legWidth, legLength + leftLift);
    this.ctx.strokeStyle = '#2E6B8A';
    this.ctx.strokeRect(-bodyWidth * 0.3 - legWidth / 2, legY, legWidth, legLength + leftLift);
    // Foot
    this.ctx.fillStyle = '#2E6B8A';
    this.ctx.fillRect(-bodyWidth * 0.3 - legWidth, legY + legLength + leftLift, legWidth * 2, legWidth);

    // Right leg
    this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_LEGS;
    this.ctx.fillRect(bodyWidth * 0.3 - legWidth / 2, legY, legWidth, legLength + rightLift);
    this.ctx.strokeStyle = '#2E6B8A';
    this.ctx.strokeRect(bodyWidth * 0.3 - legWidth / 2, legY, legWidth, legLength + rightLift);
    // Foot
    this.ctx.fillStyle = '#2E6B8A';
    this.ctx.fillRect(bodyWidth * 0.3 - legWidth, legY + legLength + rightLift, legWidth * 2, legWidth);
  }

  // Helper to darken a color
  darkenColor(color, amount) {
    // Simple color darkening - convert hex to rgb, darken, convert back
    const hex = color.replace('#', '');
    const r = Math.max(0, parseInt(hex.substr(0, 2), 16) * (1 - amount));
    const g = Math.max(0, parseInt(hex.substr(2, 2), 16) * (1 - amount));
    const b = Math.max(0, parseInt(hex.substr(4, 2), 16) * (1 - amount));
    return `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
  }

  renderGameStateMessages(gameState) {
    this.ctx.save();
    this.ctx.fillStyle = CONFIG.COLORS.TEXT;
    this.ctx.font = 'bold 32px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    const centerX = this.canvas.width / 2;
    const centerY = 50;

    if (gameState.state === CONFIG.GAME_STATES.SELECTING_START) {
      this.ctx.fillText('Select a starting node', centerX, centerY);
    } else if (gameState.state === CONFIG.GAME_STATES.GAME_OVER) {
      this.ctx.fillStyle = CONFIG.COLORS.GAME_OVER_CIRCLE;
      this.ctx.fillText('Game Over!', centerX, centerY);
      this.ctx.font = '20px Arial';
      this.ctx.fillText('You are stuck with unsunk nodes remaining', centerX, centerY + 40);
    } else if (gameState.state === CONFIG.GAME_STATES.WON) {
      this.ctx.fillStyle = '#00AA00';
      this.ctx.fillText('Victory!', centerX, centerY);
      this.ctx.font = '20px Arial';
      this.ctx.fillText('You successfully traversed all bridges!', centerX, centerY + 40);
    }

    this.ctx.restore();
  }
}