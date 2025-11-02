// Background and water effects rendering
import { CONFIG } from '../core/constants.js';

export class BackgroundRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }
  
  render() {
    if (!this.ctx) {
      console.error('BackgroundRenderer: ctx not available');
      return;
    }
    
    // Ensure canvas dimensions are set
    if (!this.canvas.width || !this.canvas.height) {
      console.error('BackgroundRenderer: Canvas dimensions not set', {
        width: this.canvas.width,
        height: this.canvas.height
      });
      return;
    }
    
    // Water fills entire screen (isometric view from above)
    const waterGradient = this.ctx.createRadialGradient(
      this.canvas.width / 2, this.canvas.height / 2, 0,
      this.canvas.width / 2, this.canvas.height / 2, Math.max(this.canvas.width, this.canvas.height)
    );
    waterGradient.addColorStop(0, CONFIG.COLORS.WATER);
    waterGradient.addColorStop(0.7, CONFIG.COLORS.WATER);
    waterGradient.addColorStop(1, CONFIG.COLORS.WATER_DEEP);
    
    this.ctx.fillStyle = waterGradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Water ripple/wave effect across entire screen
    this.drawWaterRipples();
  }
  
  drawWaterRipples() {
    const time = Date.now() * 0.001;
    
    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    this.ctx.lineWidth = 1.5;
    
    // Draw wavy lines for water texture across entire screen
    for (let i = 0; i < 8; i++) {
      this.ctx.beginPath();
      const offset = (time * 15 + i * 25) % 80;
      const startY = offset;
      
      for (let x = 0; x < this.canvas.width; x += 5) {
        const wave = Math.sin((x / 60) + time * 0.8 + i * 0.5) * 4;
        const y = startY + (x / this.canvas.width) * this.canvas.height + wave;
        if (x === 0) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }
      }
      
      this.ctx.stroke();
    }
    
    // Additional diagonal ripples for depth
    for (let i = 0; i < 5; i++) {
      this.ctx.beginPath();
      const offsetX = (time * 10 + i * 40) % this.canvas.width;
      
      for (let y = 0; y < this.canvas.height; y += 5) {
        const wave = Math.sin((y / 50) + time * 0.6 + i * 0.7) * 3;
        const x = offsetX + (y / this.canvas.height) * 50 + wave;
        if (y === 0) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }
      }
      
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }
}
