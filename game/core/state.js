// Game state management
import { CONFIG } from './constants.js';

export class GameState {
  constructor() {
    this.state = CONFIG.GAME_STATES.SELECTING_START;
    this.graph = null; // Will be set from logic
    this.currentNode = null;
    this.path = []; // History of nodes visited
    this.crumblingEdges = new Map(); // edgeKey -> timestamp when crumbling started
    this.sinkingNodes = new Map(); // nodeId -> timestamp when sinking started
    this.sunkNodes = new Set();
    this.characterPosition = null;
    this.characterTarget = null; // { x, y } coordinates
    this.targetNodeId = null; // Track target node ID
    this.characterProgress = 0; // 0 to 1
  }
  
  setGraph(graph) {
    this.graph = graph;
  }
  
  selectStartNode(nodeId) {
    if (this.state !== CONFIG.GAME_STATES.SELECTING_START) return false;
    
    this.currentNode = nodeId;
    this.path = [nodeId];
    this.characterPosition = { ...this.graph.nodes[nodeId] };
    this.state = CONFIG.GAME_STATES.PLAYING;
    return true;
  }
  
  moveToNode(targetNodeId) {
    if (this.state !== CONFIG.GAME_STATES.PLAYING) return false;
    if (this.currentNode === null) return false;
    if (this.currentNode === targetNodeId) return false; // Can't move to current node
    if (this.characterTarget !== null) return false; // Already moving
    
    const edgeKey = this.getEdgeKey(this.currentNode, targetNodeId);
    const edge = this.graph.edges.find(e => 
      this.getEdgeKey(e.from, e.to) === edgeKey
    );
    
    if (!edge || this.isEdgeUsed(edge)) return false;
    
    // Mark edge as crumbling
    this.crumblingEdges.set(edgeKey, Date.now());
    
    // Start moving character
    this.targetNodeId = targetNodeId;
    this.characterTarget = { ...this.graph.nodes[targetNodeId] };
    this.characterProgress = 0;
    
    return true;
  }
  
  updateCharacterMovement() {
    if (!this.characterTarget || this.characterPosition === null) return;
    
    const dx = this.characterTarget.x - this.characterPosition.x;
    const dy = this.characterTarget.y - this.characterPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 1) {
      // Arrived at target
      this.currentNode = this.targetNodeId;
      this.path.push(this.currentNode);
      this.characterPosition = { ...this.characterTarget };
      this.characterTarget = null;
      this.targetNodeId = null;
      this.characterProgress = 1;
      
      // Check if we need to sink nodes or end game
      this.updateNodeStates();
      this.checkGameState();
    } else {
      const moveDistance = CONFIG.CHARACTER_SPEED;
      this.characterProgress = Math.min(1, this.characterProgress + moveDistance / distance);
      this.characterPosition.x += (dx / distance) * moveDistance;
      this.characterPosition.y += (dy / distance) * moveDistance;
    }
  }
  
  updateNodeStates() {
    // Check which nodes have no available edges and should sink
    for (let i = 0; i < this.graph.nodes.length; i++) {
      if (this.sunkNodes.has(i) || this.sinkingNodes.has(i)) continue;
      if (i === this.currentNode) continue; // Don't sink current node
      
      const hasAvailableEdges = this.graph.edges.some(edge => {
        const edgeKey = this.getEdgeKey(edge.from, edge.to);
        const isUsed = this.isEdgeUsed(edge);
        return (edge.from === i || edge.to === i) && !isUsed;
      });
      
      if (!hasAvailableEdges) {
        this.sinkingNodes.set(i, Date.now());
      }
    }
  }
  
  checkGameState() {
    if (this.state !== CONFIG.GAME_STATES.PLAYING) return;
    
    // Check if character can move
    const canMove = this.graph.edges.some(edge => {
      const edgeKey = this.getEdgeKey(edge.from, edge.to);
      const isUsed = this.isEdgeUsed(edge);
      return (edge.from === this.currentNode || edge.to === this.currentNode) && !isUsed;
    });
    
    if (!canMove) {
      // Check if there are unsunken nodes
      const hasUnsunkNodes = this.graph.nodes.some((node, i) => 
        i !== this.currentNode && 
        !this.sunkNodes.has(i) && 
        !this.sinkingNodes.has(i)
      );
      
      if (hasUnsunkNodes) {
        this.state = CONFIG.GAME_STATES.GAME_OVER;
      } else {
        this.state = CONFIG.GAME_STATES.WON;
      }
    }
  }
  
  update() {
    // Update sinking nodes
    const now = Date.now();
    for (const [nodeId, startTime] of this.sinkingNodes.entries()) {
      // Node sinks after a delay (for animation)
      if (now - startTime > 500) {
        this.sunkNodes.add(nodeId);
        this.sinkingNodes.delete(nodeId);
      }
    }
    
    this.updateCharacterMovement();
  }
  
  getEdgeKey(from, to) {
    return `${Math.min(from, to)}-${Math.max(from, to)}`;
  }
  
  isEdgeUsed(edge) {
    const edgeKey = this.getEdgeKey(edge.from, edge.to);
    return this.crumblingEdges.has(edgeKey);
  }
  
  getEdgeCrumblingProgress(edge) {
    const edgeKey = this.getEdgeKey(edge.from, edge.to);
    const startTime = this.crumblingEdges.get(edgeKey);
    if (!startTime) return 0;
    
    const elapsed = Date.now() - startTime;
    return Math.min(1, elapsed / CONFIG.LOG_CRUMBLE_DURATION);
  }
  
  isEdgeBurning(edge) {
    const progress = this.getEdgeCrumblingProgress(edge);
    return progress > 0 && progress < 1;
  }
  
  getNodeSinkingProgress(nodeId) {
    const startTime = this.sinkingNodes.get(nodeId);
    if (!startTime) return 0;
    
    const elapsed = Date.now() - startTime;
    return Math.min(1, elapsed / 500);
  }
  
  getUnsunkNodes() {
    return this.graph.nodes
      .map((node, i) => ({ node, id: i }))
      .filter(({ id }) => 
        id !== this.currentNode && 
        !this.sunkNodes.has(id) && 
        !this.sinkingNodes.has(id)
      );
  }
}
