// Game state management
import { CONFIG } from './constants.js';

export class GameState {
  constructor() {
    this.state = CONFIG.GAME_STATES.SELECTING_START;
    this.graph = null;
    this.currentNode = null;
    this.path = [];
    this.crumblingEdges = new Map();
    this.sinkingNodes = new Map();
    this.sunkNodes = new Set();
    this.characterPosition = null;
    this.characterTarget = null;
    this.targetNodeId = null;
    this.characterProgress = 0;

    // Intermediate log tracking
    this.sinkingLogs = new Map(); // edgeKey -> Map(logIndex -> startTime)
    this.sunkLogs = new Map(); // edgeKey -> Set(logIndex)
    this.currentEdgeKey = null;
    this.currentLogIndex = 0;
    this.totalLogsOnEdge = 0;

    // Ripple callback
    this.onRipple = null;
  }

  setGraph(graph) {
    this.graph = graph;
  }

  setRippleCallback(callback) {
    this.onRipple = callback;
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
    if (this.currentNode === targetNodeId) return false;
    if (this.characterTarget !== null) return false;

    const edgeKey = this.getEdgeKey(this.currentNode, targetNodeId);
    const edge = this.graph.edges.find(e =>
      this.getEdgeKey(e.from, e.to) === edgeKey
    );

    if (!edge || this.isEdgeUsed(edge)) return false;

    // Mark edge as used
    this.crumblingEdges.set(edgeKey, Date.now());

    // Calculate number of logs on this edge
    const fromNode = this.graph.nodes[this.currentNode];
    const toNode = this.graph.nodes[targetNodeId];
    const distance = Math.sqrt(
      Math.pow(toNode.x - fromNode.x, 2) +
      Math.pow(toNode.y - fromNode.y, 2)
    );
    this.totalLogsOnEdge = Math.max(2, Math.floor(distance / 80));

    // Initialize tracking for this edge
    if (!this.sinkingLogs.has(edgeKey)) {
      this.sinkingLogs.set(edgeKey, new Map());
    }
    if (!this.sunkLogs.has(edgeKey)) {
      this.sunkLogs.set(edgeKey, new Set());
    }

    // Start moving character
    this.currentEdgeKey = edgeKey;
    this.currentLogIndex = 0;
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
      this.currentEdgeKey = null;

      this.updateNodeStates();
      this.checkGameState();
    } else {
      const moveDistance = CONFIG.CHARACTER_SPEED;
      const oldProgress = this.characterProgress;
      this.characterProgress = Math.min(1, this.characterProgress + moveDistance / distance);
      this.characterPosition.x += (dx / distance) * moveDistance;
      this.characterPosition.y += (dy / distance) * moveDistance;

      // Check if character has passed over a new log segment
      if (this.currentEdgeKey && this.totalLogsOnEdge > 0) {
        const logIndex = Math.floor(this.characterProgress * this.totalLogsOnEdge);

        if (logIndex > this.currentLogIndex && logIndex < this.totalLogsOnEdge) {
          // Character just moved to a new log - sink the previous one
          this.sinkLog(this.currentEdgeKey, this.currentLogIndex);
          this.currentLogIndex = logIndex;
        }
      }
    }
  }

  sinkLog(edgeKey, logIndex) {
    const logsMap = this.sinkingLogs.get(edgeKey);
    if (!logsMap.has(logIndex)) {
      logsMap.set(logIndex, Date.now());

      // Create ripple at log position
      if (this.onRipple) {
        const edge = this.graph.edges.find(e => this.getEdgeKey(e.from, e.to) === edgeKey);
        if (edge) {
          const fromNode = this.graph.nodes[edge.from];
          const toNode = this.graph.nodes[edge.to];

          // Calculate number of logs
          const distance = Math.sqrt(
            Math.pow(toNode.x - fromNode.x, 2) +
            Math.pow(toNode.y - fromNode.y, 2)
          );
          const numLogs = Math.max(2, Math.floor(distance / 80));

          // Get center position of this log
          const t = (logIndex + 0.5) / numLogs;
          const worldX = fromNode.x + (toNode.x - fromNode.x) * t;
          const worldY = fromNode.y + (toNode.y - fromNode.y) * t;

          this.onRipple(worldX, worldY, 'medium');
        }
      }
    }
  }

  getLogSinkingProgress(edgeKey, logIndex) {
    const logsMap = this.sinkingLogs.get(edgeKey);
    if (!logsMap) return 0;

    const startTime = logsMap.get(logIndex);
    if (!startTime) return 0;

    const elapsed = Date.now() - startTime;
    return Math.min(1, elapsed / 600); // 600ms to sink
  }

  updateNodeStates() {
    for (let i = 0; i < this.graph.nodes.length; i++) {
      if (this.sunkNodes.has(i) || this.sinkingNodes.has(i)) continue;
      if (i === this.currentNode) continue;

      const hasAvailableEdges = this.graph.edges.some(edge => {
        const edgeKey = this.getEdgeKey(edge.from, edge.to);
        const isUsed = this.isEdgeUsed(edge);
        return (edge.from === i || edge.to === i) && !isUsed;
      });

      if (!hasAvailableEdges) {
        this.sinkingNodes.set(i, Date.now());

        // Create large ripple for sinking node
        if (this.onRipple) {
          const node = this.graph.nodes[i];
          this.onRipple(node.x, node.y, 'large');
        }
      }
    }
  }

  checkGameState() {
    if (this.state !== CONFIG.GAME_STATES.PLAYING) return;

    const canMove = this.graph.edges.some(edge => {
      const edgeKey = this.getEdgeKey(edge.from, edge.to);
      const isUsed = this.isEdgeUsed(edge);
      return (edge.from === this.currentNode || edge.to === this.currentNode) && !isUsed;
    });

    if (!canMove) {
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
    const now = Date.now();

    // Update sinking nodes
    for (const [nodeId, startTime] of this.sinkingNodes.entries()) {
      if (now - startTime > 500) {
        this.sunkNodes.add(nodeId);
        this.sinkingNodes.delete(nodeId);
      }
    }

    // Update sinking logs
    for (const [edgeKey, logsMap] of this.sinkingLogs.entries()) {
      const sunkSet = this.sunkLogs.get(edgeKey) || new Set();

      for (const [logIndex, startTime] of logsMap.entries()) {
        if (now - startTime > 600 && !sunkSet.has(logIndex)) {
          sunkSet.add(logIndex);
        }
      }

      this.sunkLogs.set(edgeKey, sunkSet);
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
    return false; // No longer using fire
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