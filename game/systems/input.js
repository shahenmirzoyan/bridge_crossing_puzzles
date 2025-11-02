// Input handling system
export class InputSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clickHandlers = [];
    this.mousemoveHandlers = [];
  }
  
  initialize() {
    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      this.mouseDown = true;
      
      for (const handler of this.clickHandlers) {
        handler(this.mouseX, this.mouseY);
      }
    });
    
    this.canvas.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      
      for (const handler of this.mousemoveHandlers) {
        handler(this.mouseX, this.mouseY);
      }
    });
  }
  
  onClick(handler) {
    this.clickHandlers.push(handler);
  }
  
  onMouseMove(handler) {
    this.mousemoveHandlers.push(handler);
  }
}
