// Pure game logic functions (no rendering dependencies)
import { DEFAULT_GRAPH, CONFIG } from './constants.js';

export function createGraph(nodes, edges) {
  return {
    nodes: nodes.map((node, i) => ({ ...node, id: i })),
    edges: edges.map(edge => ({ ...edge }))
  };
}

export function getDefaultGraph() {
  return createGraph(DEFAULT_GRAPH.nodes, DEFAULT_GRAPH.edges);
}

export function getNodeAtPosition(graph, x, y, radius) {
  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    const dx = x - node.x;
    const dy = y - node.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= radius) {
      return i;
    }
  }
  return null;
}

// Calculate graph center for proper positioning
export function getGraphCenter(graph) {
  if (!graph || !graph.nodes || graph.nodes.length === 0) {
    return { x: 0, y: 0, isoX: 0, isoY: 0 };
  }

  // Find bounding box of nodes
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const node of graph.nodes) {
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

// Convert screen coordinates to world coordinates (inverse isometric)
export function screenToWorld(screenX, screenY, canvasWidth, canvasHeight, graphCenter = null) {
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  if (graphCenter) {
    // Get position relative to canvas center
    const relX = screenX - centerX;
    const relY = screenY - centerY;

    // Add back the graph center offset to get isometric coordinates
    const isoX = relX + graphCenter.isoX;
    const isoY = relY + graphCenter.isoY;

    // Inverse isometric transform
    // isoX = x - y
    // isoY = (x + y) * PERSPECTIVE_SCALE_Y
    // Solve for x and y:
    // From isoY: x + y = isoY / PERSPECTIVE_SCALE_Y
    // From isoX: x - y = isoX
    // Adding: 2x = isoX + isoY / PERSPECTIVE_SCALE_Y
    // Subtracting: 2y = isoY / PERSPECTIVE_SCALE_Y - isoX

    const worldX = (isoX + isoY / CONFIG.PERSPECTIVE_SCALE_Y) / 2;
    const worldY = (isoY / CONFIG.PERSPECTIVE_SCALE_Y - isoX) / 2;

    return { x: worldX, y: worldY };
  } else {
    // No graph center, simple inverse transform from canvas center
    const relX = screenX - centerX;
    const relY = screenY - centerY;

    const worldX = (relX + relY / CONFIG.PERSPECTIVE_SCALE_Y) / 2;
    const worldY = (relY / CONFIG.PERSPECTIVE_SCALE_Y - relX) / 2;

    return { x: worldX, y: worldY };
  }
}

export function getAdjacentNodes(graph, nodeId, usedEdges) {
  const adjacent = [];

  for (const edge of graph.edges) {
    let otherNodeId = null;

    if (edge.from === nodeId && !usedEdges.has(getEdgeKey(edge.from, edge.to))) {
      otherNodeId = edge.to;
    } else if (edge.to === nodeId && !usedEdges.has(getEdgeKey(edge.from, edge.to))) {
      otherNodeId = edge.from;
    }

    if (otherNodeId !== null) {
      adjacent.push(otherNodeId);
    }
  }

  return adjacent;
}

function getEdgeKey(from, to) {
  return `${Math.min(from, to)}-${Math.max(from, to)}`;
}

export function canMoveToNode(gameState, targetNodeId) {
  if (gameState.currentNode === null) return false;
  if (gameState.characterTarget !== null) return false; // Already moving
  if (gameState.currentNode === targetNodeId) return false; // Can't move to current node

  const edgeKey = gameState.getEdgeKey(gameState.currentNode, targetNodeId);
  const edge = gameState.graph.edges.find(e =>
    gameState.getEdgeKey(e.from, e.to) === edgeKey
  );

  if (!edge) return false;
  if (gameState.isEdgeUsed(edge)) return false;

  return true;
}

export function getNodeCenter(node) {
  return { x: node.x, y: node.y };
}