// Pure game logic functions (no rendering dependencies)
import { DEFAULT_GRAPH } from './constants.js';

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
