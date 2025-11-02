// Audio system (placeholder for sound effects)
export class AudioSystem {
  constructor() {
    this.enabled = true;
    this.sounds = {};
  }
  
  playSound(name) {
    if (!this.enabled) return;
    // Placeholder for sound effects
    // In a real implementation, you'd load and play audio files here
    console.log(`Playing sound: ${name}`);
  }
  
  playBridgeCrumbling() {
    this.playSound('bridge_crumble');
  }
  
  playNodeSinking() {
    this.playSound('node_sink');
  }
  
  playGameOver() {
    this.playSound('game_over');
  }
  
  playVictory() {
    this.playSound('victory');
  }
  
  playMove() {
    this.playSound('move');
  }
}
