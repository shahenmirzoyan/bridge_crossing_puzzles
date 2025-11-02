// UI rendering (nodes, character, game over indicators)
import { CONFIG } from '../core/constants.js';

export class UIRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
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
      
      // Render wooden platform from above (isometric/top-down view)
      // Top surface (circular when viewed from above)
      const woodColor = isCurrent ? CONFIG.COLORS.PLATFORM_SELECTED : CONFIG.COLORS.PLATFORM_WOOD;
      
      // Platform shadow (larger and offset for depth)
      this.ctx.save();
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(node.x + 3, platformY + 3, radius * 1.1, radius * 1.1, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
      
      // Platform top (circular, viewed from above)
      this.ctx.fillStyle = woodColor;
      this.ctx.beginPath();
      this.ctx.arc(node.x, platformY, radius, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Wood grain circles (concentric rings from above)
      this.ctx.strokeStyle = CONFIG.COLORS.PLATFORM_WOOD_DARK;
      this.ctx.lineWidth = 1.5;
      for (let j = 1; j <= 3; j++) {
        const ringRadius = (radius * j) / 4;
        this.ctx.beginPath();
        this.ctx.arc(node.x, platformY, ringRadius, 0, Math.PI * 2);
        this.ctx.stroke();
      }
      
      // Platform edge/rim (3D effect)
      this.ctx.strokeStyle = CONFIG.COLORS.PLATFORM_WOOD_DARK;
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(node.x, platformY, radius, 0, Math.PI * 2);
      this.ctx.stroke();
      
      // Highlight on top surface (light coming from top-left)
      const highlightGradient = this.ctx.createRadialGradient(
        node.x - radius * 0.3, platformY - radius * 0.3, 0,
        node.x, platformY, radius
      );
      highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
      highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      this.ctx.fillStyle = highlightGradient;
      this.ctx.beginPath();
      this.ctx.arc(node.x, platformY, radius, 0, Math.PI * 2);
      this.ctx.fill();
      
      if (sinkingProgress > 0) {
        this.ctx.restore();
      }
    }
    
    // Render character avatar from above (top-down/isometric view)
    if (gameState.characterPosition) {
      const x = gameState.characterPosition.x;
      const y = gameState.characterPosition.y;
      const animTime = Date.now() * CONFIG.CHARACTER_ANIMATION_SPEED;
      
      // Determine facing direction based on movement
      let angle = 0;
      if (gameState.characterTarget) {
        const dx = gameState.characterTarget.x - gameState.characterPosition.x;
        const dy = gameState.characterTarget.y - gameState.characterPosition.y;
        angle = Math.atan2(dy, dx);
      } else if (gameState.currentNode !== null && gameState.path.length > 1) {
        const prevNodeId = gameState.path[gameState.path.length - 2];
        const prevNode = gameState.graph.nodes[prevNodeId];
        const dx = x - prevNode.x;
        const dy = y - prevNode.y;
        angle = Math.atan2(dy, dx);
      }
      
      // Walking animation (bobbing up and down when viewed from above)
      const walkOffset = gameState.characterTarget ? Math.sin(animTime) * 2 : 0;
      const sizeVariation = gameState.characterTarget ? Math.abs(Math.sin(animTime)) * 2 : 0;
      
      this.ctx.save();
      this.ctx.translate(x, y);
      this.ctx.rotate(angle);
      
      // Character shadow (oval, slightly offset)
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(2, 2, CONFIG.CHARACTER_SIZE * 0.7 + sizeVariation, CONFIG.CHARACTER_SIZE * 0.5, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Character body (top-down view - oval/ellipse shape)
      const bodyWidth = CONFIG.CHARACTER_SIZE + sizeVariation;
      const bodyHeight = CONFIG.CHARACTER_SIZE * 0.6;
      
      // Body
      this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_BODY;
      this.ctx.beginPath();
      this.ctx.ellipse(0, walkOffset, bodyWidth, bodyHeight, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Head (circular from above, slightly forward in direction of movement)
      const headOffset = gameState.characterTarget ? 3 : 0;
      this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_HEAD;
      this.ctx.beginPath();
      this.ctx.arc(headOffset, walkOffset - bodyHeight * 0.7, bodyHeight * 0.8, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Eyes (dots from above, indicating direction)
      this.ctx.fillStyle = '#000';
      const eyeOffset = bodyHeight * 0.3;
      this.ctx.beginPath();
      this.ctx.arc(headOffset - 2, walkOffset - bodyHeight * 0.7 - eyeOffset, 1.5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(headOffset + 2, walkOffset - bodyHeight * 0.7 - eyeOffset, 1.5, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Arms (extended, indicating movement direction)
      if (gameState.characterTarget) {
        const armSwing = Math.sin(animTime + Math.PI) * 3;
        this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_BODY;
        
        // Left arm (swinging)
        this.ctx.beginPath();
        this.ctx.ellipse(-bodyWidth * 0.7 + armSwing, walkOffset, bodyHeight * 0.4, bodyHeight * 0.2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Right arm (swinging opposite)
        this.ctx.beginPath();
        this.ctx.ellipse(bodyWidth * 0.7 - armSwing, walkOffset, bodyHeight * 0.4, bodyHeight * 0.2, 0, 0, Math.PI * 2);
        this.ctx.fill();
      }
      
      // Legs (viewed from above - two circles/ovals)
      this.ctx.fillStyle = CONFIG.COLORS.CHARACTER_LEGS;
      const legOffset = gameState.characterTarget ? Math.sin(animTime) * 3 : 0;
      
      // Left leg (behind)
      this.ctx.beginPath();
      this.ctx.ellipse(-bodyWidth * 0.25, walkOffset + bodyHeight * 0.5 + legOffset, bodyHeight * 0.3, bodyHeight * 0.4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Right leg (forward)
      this.ctx.beginPath();
      this.ctx.ellipse(bodyWidth * 0.25, walkOffset + bodyHeight * 0.5 - legOffset, bodyHeight * 0.3, bodyHeight * 0.4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Body outline
      this.ctx.strokeStyle = '#2C3E50';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.ellipse(0, walkOffset, bodyWidth, bodyHeight, 0, 0, Math.PI * 2);
      this.ctx.stroke();
      
      this.ctx.restore();
    }
    
    // Render game over indicators (circles around unsunk nodes)
    if (gameState.state === CONFIG.GAME_STATES.GAME_OVER) {
      const unsunkNodes = gameState.getUnsunkNodes();
      
      for (const { node } of unsunkNodes) {
        // Animated circle
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
        
        this.ctx.save();
        this.ctx.strokeStyle = CONFIG.COLORS.GAME_OVER_CIRCLE;
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([5, 5]);
        this.ctx.globalAlpha = pulse;
        this.ctx.beginPath();
        this.ctx.arc(
          node.x,
          node.y,
          CONFIG.NODE_RADIUS + 20,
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
