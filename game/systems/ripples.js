// Ripple effects system for water animations
export class RippleSystem {
  constructor() {
    this.ripples = [];
  }
  
  createRipple(x, y) {
    this.ripples.push({
      x,
      y,
      radius: 0,
      maxRadius: 100,
      life: 0,
      maxLife: 1000, // ms
      opacity: 0.6,
      startTime: Date.now()
    });
  }
  
  update() {
    const now = Date.now();
    this.ripples = this.ripples.filter(ripple => {
      ripple.life = now - ripple.startTime;
      return ripple.life < ripple.maxLife;
    });
  }
  
  render(ctx) {
    for (const ripple of this.ripples) {
      const progress = ripple.life / ripple.maxLife;
      const radius = ripple.radius + (ripple.maxRadius * progress);
      const opacity = ripple.opacity * (1 - progress);
      
      ctx.save();
      ctx.strokeStyle = `rgba(184, 212, 232, ${opacity})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  
  clear() {
    this.ripples = [];
  }
}
