import * as fabric from 'fabric';

// Base Arrow
export class Arrow extends fabric.Line {
  static type = 'arrow';
  isDouble: boolean = false;
  isDashed: boolean = false;

  constructor(points: number[], options: any) {
    super(points as [number, number, number, number], options);
    this.isDouble = options.isDouble || false;
    this.isDashed = !!options.strokeDashArray;
  }

  _render(ctx: CanvasRenderingContext2D) {
    super._render(ctx);

    const p1 = { x: this.x1, y: this.y1 };
    const p2 = { x: this.x2, y: this.y2 };
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const headLength = 15 + (this.strokeWidth || 2) * 2;

    this.drawHead(ctx, p2, angle, headLength);
    if (this.isDouble) {
      this.drawHead(ctx, p1, angle + Math.PI, headLength);
    }
  }

  private drawHead(ctx: CanvasRenderingContext2D, point: { x: number, y: number }, angle: number, headLength: number) {
    ctx.save();
    ctx.translate(point.x - this.left - this.width / 2, point.y - this.top - this.height / 2);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLength, headLength / 2);
    ctx.lineTo(-headLength, -headLength / 2);
    ctx.closePath();
    ctx.fillStyle = this.stroke as string;
    ctx.fill();
    ctx.restore();
  }
}

// Curved Arrow
export class CurvedArrow extends fabric.Path {
  static type = 'curvedArrow';
  constructor(path: any, options: any) {
    super(path, options);
  }

  _render(ctx: CanvasRenderingContext2D) {
    super._render(ctx);
    const pathData = this.path as any[];
    if (pathData.length < 2) return;
    const q = pathData[1];
    const cx = q[1], cy = q[2], x2 = q[3], y2 = q[4];
    const angle = Math.atan2(y2 - cy, x2 - cx);
    const headLength = 15 + (this.strokeWidth || 2) * 2;
    ctx.save();
    ctx.translate(x2 - this.left - this.width / 2, y2 - this.top - this.height / 2);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-headLength, headLength / 2);
    ctx.lineTo(-headLength, -headLength / 2);
    ctx.closePath();
    ctx.fillStyle = this.stroke as string;
    ctx.fill();
    ctx.restore();
  }
}

// Vision Cone
export class VisionCone extends fabric.Group {
  static type = 'visionCone';
  constructor(color: string, options: any) {
    const cone = new fabric.Path('M 0 0 L -40 150 A 40 15 0 0 0 40 150 Z', {
      fill: new fabric.Gradient({
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: 0, y2: 150 },
        colorStops: [{ offset: 0, color: color }, { offset: 1, color: 'transparent' }]
      }),
      originX: 'center',
      originY: 'top'
    });
    const base = new fabric.Ellipse({
      rx: 40, ry: 15, left: 0, top: 150,
      fill: 'transparent', stroke: color, strokeWidth: 2, strokeDashArray: [5, 5],
      originX: 'center', originY: 'center'
    });
    super([cone, base], { ...options, originX: 'center', originY: 'top' });
  }
}

// Spotlight Cylinder
export class Spotlight extends fabric.Group {
  static type = 'spotlight';
  constructor(color: string, options: any) {
    const cylinder = new fabric.Rect({
      width: 80, height: 150,
      fill: new fabric.Gradient({
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: 0, y2: 150 },
        colorStops: [{ offset: 0, color: 'transparent' }, { offset: 1, color: color }]
      }),
      originX: 'center', originY: 'bottom'
    });
    const base = new fabric.Ellipse({
      rx: 40, ry: 15, left: 0, top: 0,
      fill: 'transparent', stroke: color, strokeWidth: 2, strokeDashArray: [5, 5],
      originX: 'center', originY: 'center'
    });
    super([cylinder, base], { ...options, originX: 'center', originY: 'bottom' });
  }
}

// Dashed Ring
export class DashedRing extends fabric.Ellipse {
  static type = 'dashedRing';
  constructor(options: any) {
    super({
      fill: 'transparent',
      strokeWidth: 4,
      strokeDashArray: [10, 5],
      ...options
    });
  }
}

// Stacked 3D Ring
export class StackedRing extends fabric.Group {
  static type = 'stackedRing';
  constructor(color: string, options: any) {
    const ring1 = new fabric.Ellipse({
      rx: 50, ry: 20, fill: 'transparent', stroke: color, strokeWidth: 4, strokeDashArray: [10, 5]
    });
    const ring2 = new fabric.Ellipse({
      rx: 50, ry: 20, top: 10, fill: 'transparent', stroke: color, strokeWidth: 4, strokeDashArray: [10, 5], opacity: 0.5
    });
    super([ring1, ring2], options);
  }
}

// Player Label
export class PlayerLabel extends fabric.Group {
  static type = 'playerLabel';
  constructor(text: string, color: string, options: any) {
    const rect = new fabric.Rect({
      width: 120, height: 40, fill: '#1a1a1a', stroke: color, strokeWidth: 2, rx: 5, ry: 5, originX: 'center', originY: 'center'
    });
    const labelText = new fabric.IText(text, {
      fontSize: 16, fontFamily: 'Inter', fill: '#fff', fontWeight: 'bold', originX: 'center', originY: 'center'
    });
    const accent = new fabric.Rect({
      width: 4, height: 40, fill: color, left: -60, top: 0, originX: 'left', originY: 'center'
    });
    super([rect, accent, labelText], { ...options, originX: 'center', originY: 'center' });
  }
}

// Solid Vision Cone
export class SolidCone extends fabric.Triangle {
  static type = 'solidCone';
  constructor(color: string, options: any) {
    super({
      width: 80,
      height: 100,
      fill: color,
      ...options,
      originX: 'center',
      originY: 'top'
    });
  }
}

// Player Icon (Circle marker with number)
export class PlayerIcon extends fabric.Group {
  static type = 'playerIcon';
  constructor(number: string, color: string, options: any) {
    const circle = new fabric.Circle({
      radius: 20,
      fill: color,
      stroke: '#fff',
      strokeWidth: 2,
      originX: 'center',
      originY: 'center'
    });
    const text = new fabric.IText(number, {
      fontSize: 20,
      fontFamily: 'Inter',
      fill: '#fff',
      fontWeight: 'bold',
      originX: 'center',
      originY: 'center'
    });
    super([circle, text], { ...options, originX: 'center', originY: 'center' });
  }
}

// Striped Pattern Helper
export function createStripedPattern(color: string) {
  const patternCanvas = document.createElement('canvas');
  patternCanvas.width = 20;
  patternCanvas.height = 20;
  const pctx = patternCanvas.getContext('2d');
  if (pctx) {
    pctx.strokeStyle = color;
    pctx.lineWidth = 4;
    pctx.beginPath();
    pctx.moveTo(0, 20);
    pctx.lineTo(20, 0);
    pctx.stroke();
  }
  return new fabric.Pattern({ source: patternCanvas, repeat: 'repeat' });
}
