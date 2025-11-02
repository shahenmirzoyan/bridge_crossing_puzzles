// Ripple effects system for water animations
import { CONFIG } from '../core/constants.js';

export class RippleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ripples = [];
  }

  worldToScreen(worldX, worldY, graphCenter) {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    if (graphCenter) {
      const isoX = worldX - worldY;
      const isoY = (worldX + worldY) * CONFIG.PERSPECTIVE_SCALE_Y;
      const screenX = centerX + (isoX - graphCenter.isoX);
      const screenY = centerY + (isoY - graphCenter.isoY);
      return { x: screenX, y: screenY };
    } else {
      const isoX = centerX + (worldX - worldY);
      const isoY = centerY + (worldX + worldY) * CONFIG.PERSPECTIVE_SCALE_Y;
      return { x: isoX, y: isoY };
    }
  }

  createRipple(x, y, size = 'small', graphCenter = null) {
    let maxRadius, maxLife, opacity, waveCount;

    switch (size) {
      case 'large': // Node sinking
        maxRadius = 150;
        maxLife = 2000;
        opacity = 0.8;
        waveCount = 4;
        break;
      case 'medium': // Log sinking
        maxRadius = 100;
        maxLife = 1500;
        opacity = 0.7;
        waveCount = 3;
        break;
      case 'small': // Click
      default:
        maxRadius = 60;
        maxLife = 1000;
        opacity = 0.5;
        waveCount = 2;
        break;
    }

    this.ripples.push({
      x,
      y,
      radius: 0,
      maxRadius,
      life: 0,
      maxLife,
      opacity,
      waveCount,
      startTime: Date.now()
    });
  }

  createWorldRipple(worldX, worldY, size, graphCenter) {
    const screenPos = this.worldToScreen(worldX, worldY, graphCenter);

    let maxRadius, maxLife, opacity, waveCount;

    switch (size) {
      case 'large':
        maxRadius = 150;
        maxLife = 2000;
        opacity = 0.8;
        waveCount = 4;
        break;
      case 'medium':
        maxRadius = 100;
        maxLife = 1500;
        opacity = 0.7;
        waveCount = 3;
        break;
      default:
        maxRadius = 60;
        maxLife = 1000;
        opacity = 0.5;
        waveCount = 2;
        break;
    }

    // Add splash particles for larger ripples
    if (size === 'large' || size === 'medium') {
      const particleCount = size === 'large' ? 12 : 8;
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const speed = size === 'large' ? 2 : 1.5;
        this.ripples.push({
          x: screenPos.x,
          y: screenPos.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: size === 'large' ? 4 : 3,
          maxRadius: size === 'large' ? 4 : 3,
          life: 0,
          maxLife: 800,
          opacity: 0.7,
          waveCount: 0,
          startTime: Date.now(),
          isParticle: true
        });
      }
    }

    this.ripples.push({
      x: screenPos.x,
      y: screenPos.y,
      radius: 0,
      maxRadius,
      life: 0,
      maxLife,
      opacity,
      waveCount,
      startTime: Date.now()
    });
  }

  update() {
    const now = Date.now();
    this.ripples = this.ripples.filter(ripple => {
      ripple.life = now - ripple.startTime;

      // Update particle positions
      if (ripple.isParticle) {
        ripple.x += ripple.vx;
        ripple.y += ripple.vy;
        ripple.vy += 0.1; // Gravity
      }

      return ripple.life < ripple.maxLife;
    });
  }

  render(ctx) {
    for (const ripple of this.ripples) {
      const progress = ripple.life / ripple.maxLife;

      if (ripple.isParticle) {
        // Render splash particles
        const opacity = ripple.opacity * (1 - progress);
        const size = ripple.radius * (1 - progress * 0.5);

        ctx.save();
        ctx.fillStyle = `rgba(184, 212, 232, ${opacity})`;
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Render expanding ripple waves
        for (let i = 0; i < ripple.waveCount; i++) {
          const waveDelay = i * 0.15;
          const waveProgress = Math.max(0, Math.min(1, (progress - waveDelay) / (1 - waveDelay)));

          if (waveProgress <= 0) continue;

          const radius = ripple.radius + (ripple.maxRadius * waveProgress);
          const opacity = ripple.opacity * (1 - waveProgress) * (1 - i * 0.2);

          ctx.save();
          ctx.strokeStyle = `rgba(184, 212, 232, ${opacity})`;
          ctx.lineWidth = 3 - i;
          ctx.beginPath();

          // Elliptical ripple for isometric view
          ctx.ellipse(
            ripple.x,
            ripple.y,
            radius,
            radius * CONFIG.PERSPECTIVE_SCALE_Y,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  clear() {
    this.ripples = [];
  }
}