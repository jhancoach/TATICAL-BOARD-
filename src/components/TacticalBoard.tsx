import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { 
  MousePointer2, ArrowUpRight, Spline, Circle as CircleIcon, Square, Pencil, Type, User, Eraser, 
  Undo2, Redo2, ZoomIn, ZoomOut, Grid3X3, Trash2, Download, Image as ImageIcon, Layers, Save, 
  Check, X, Triangle, Zap, Eye, MoveHorizontal, Minus, Maximize2, Type as TypeIcon, Bold
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { 
  Arrow, CurvedArrow, VisionCone, Spotlight, DashedRing, StackedRing, PlayerLabel, createStripedPattern, SolidCone, PlayerIcon
} from '@/src/lib/fabric-custom';

type Tool = 'select' | 'line' | 'dashed-line' | 'arrow' | 'dashed-arrow' | 'curved-arrow' | 'circle' | 'rect' | 'triangle' | 'draw' | 'text' | 'eraser';

const COLORS = {
  red: '#ff3366',
  yellow: '#ffcc00',
  green: '#00ffcc',
  cyan: '#00ffff',
  blue: '#3399ff',
  black: '#000000',
  white: '#ffffff',
  gray: '#666666'
};

const PLAYER_COLORS = {
  red: '#ff3366',
  blue: '#3399ff',
  green: '#00ffcc',
  yellow: '#ffcc00'
};

export default function TacticalBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvas = useRef<fabric.Canvas | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [eraserMode, setEraserMode] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [color, setColor] = useState('#00ffcc');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [opacity, setOpacity] = useState(1);
  const [objects, setObjects] = useState<fabric.FabricObject[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showGrid, setShowGrid] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 1280,
      height: 720,
      backgroundColor: '#111',
      preserveObjectStacking: true,
    });

    fabricCanvas.current = canvas;

    const handleResize = () => {
      canvas.setDimensions({
        width: window.innerWidth - 600,
        height: window.innerHeight - 320,
      });
      canvas.renderAll();
    };

    window.addEventListener('resize', handleResize);

    canvas.on('object:added', () => updateState());
    canvas.on('object:modified', () => updateState());
    canvas.on('object:removed', () => updateState());
    canvas.on('selection:created', () => updateState());
    canvas.on('selection:updated', () => updateState());
    canvas.on('selection:cleared', () => updateState());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      canvas.dispose();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setEraserMode(activeTool === 'eraser');
  }, [activeTool]);

  const updateState = () => {
    if (!fabricCanvas.current) return;
    setObjects([...fabricCanvas.current.getObjects()]);
    // Only save history if not currently erasing (we'll save once on mouse:up)
    if (activeTool !== 'eraser') {
      saveHistory();
    }
  };

  const saveHistory = () => {
    if (!fabricCanvas.current) return;
    const json = JSON.stringify(fabricCanvas.current.toJSON());
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(json);
    if (newHistory.length > 50) newHistory.shift();
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = async () => {
    if (historyIndex > 0 && fabricCanvas.current) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      await fabricCanvas.current.loadFromJSON(JSON.parse(history[prevIndex]));
      fabricCanvas.current.renderAll();
    }
  };

  const redo = async () => {
    if (historyIndex < history.length - 1 && fabricCanvas.current) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      await fabricCanvas.current.loadFromJSON(JSON.parse(history[nextIndex]));
      fabricCanvas.current.renderAll();
    }
  };

  useEffect(() => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;

    canvas.isDrawingMode = activeTool === 'draw';
    if (canvas.isDrawingMode) {
      canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
      canvas.freeDrawingBrush.color = color;
      canvas.freeDrawingBrush.width = strokeWidth;
    }

    canvas.defaultCursor = eraserMode ? 'crosshair' : 'default';
    canvas.hoverCursor = eraserMode ? 'crosshair' : 'move';

    canvas.off('mouse:down');
    canvas.off('mouse:move');
    canvas.off('mouse:up');
    canvas.off('mouse:over');
    canvas.off('mouse:out');

    if (eraserMode) {
      canvas.selection = false;
      canvas.forEachObject(obj => obj.selectable = false);

      canvas.on('mouse:down', (o) => {
        setIsMouseDown(true);
        const target = o.target || canvas.findTarget(o.e, false);
        if (target && !(target as any).data?.isBackground) {
          canvas.remove(target);
          canvas.renderAll();
        }
      });

      canvas.on('mouse:move', (o) => {
        if (!isMouseDown) return;
        const target = o.target || canvas.findTarget(o.e, false);
        if (target && !(target as any).data?.isBackground) {
          canvas.remove(target);
          canvas.renderAll();
        }
      });

      canvas.on('mouse:up', () => {
        setIsMouseDown(false);
        saveHistory(); // Save history once after a drag-erase session
      });

      canvas.on('mouse:over', (o) => {
        const target = o.target;
        if (target && !(target as any).data?.isBackground) {
          (target as any)._originalStroke = target.stroke;
          (target as any)._originalStrokeWidth = target.strokeWidth;
          target.set({ stroke: 'red', strokeWidth: Math.max(target.strokeWidth || 0, 4) });
          canvas.renderAll();
        }
      });

      canvas.on('mouse:out', (o) => {
        const target = o.target;
        if (target && (target as any)._originalStroke !== undefined) {
          target.set({ 
            stroke: (target as any)._originalStroke, 
            strokeWidth: (target as any)._originalStrokeWidth 
          });
          delete (target as any)._originalStroke;
          delete (target as any)._originalStrokeWidth;
          canvas.renderAll();
        }
      });
    } else if (activeTool === 'select') {
      canvas.selection = true;
      canvas.forEachObject(obj => obj.selectable = true);
    } else {
      canvas.selection = false;
      canvas.forEachObject(obj => obj.selectable = false);
      
      let isDown = false;
      let startPoint: fabric.Point;
      let activeObj: fabric.FabricObject | null = null;

      canvas.on('mouse:down', (o) => {
        if (activeTool === 'eraser') {
          const target = canvas.findTarget(o.e, false);
          if (target && !target.data?.isBackground) {
            canvas.remove(target);
            canvas.renderAll();
          }
          return;
        }

        isDown = true;
        const pointer = canvas.getScenePoint(o.e);
        startPoint = pointer;

        const commonProps = { stroke: color, strokeWidth, opacity, fill: 'transparent' };

        switch (activeTool) {
          case 'line': activeObj = new fabric.Line([pointer.x, pointer.y, pointer.x, pointer.y], commonProps); break;
          case 'dashed-line': activeObj = new fabric.Line([pointer.x, pointer.y, pointer.x, pointer.y], { ...commonProps, strokeDashArray: [5, 5] }); break;
          case 'arrow': activeObj = new Arrow([pointer.x, pointer.y, pointer.x, pointer.y], commonProps); break;
          case 'dashed-arrow': activeObj = new Arrow([pointer.x, pointer.y, pointer.x, pointer.y], { ...commonProps, strokeDashArray: [5, 5] }); break;
          case 'curved-arrow': activeObj = new CurvedArrow([['M', pointer.x, pointer.y], ['Q', pointer.x, pointer.y, pointer.x, pointer.y]], commonProps); break;
          case 'circle': activeObj = new fabric.Circle({ ...commonProps, left: pointer.x, top: pointer.y, radius: 0 }); break;
          case 'rect': activeObj = new fabric.Rect({ ...commonProps, left: pointer.x, top: pointer.y, width: 0, height: 0 }); break;
          case 'triangle': activeObj = new fabric.Triangle({ ...commonProps, left: pointer.x, top: pointer.y, width: 0, height: 0 }); break;
          case 'text':
            activeObj = new fabric.IText('Anotação', { left: pointer.x, top: pointer.y, fontSize: 24, fill: color, fontFamily: 'Inter', fontWeight: 'normal' });
            canvas.add(activeObj);
            canvas.setActiveObject(activeObj);
            (activeObj as fabric.IText).enterEditing();
            setActiveTool('select');
            return;
        }
        if (activeObj) canvas.add(activeObj);
      });

      canvas.on('mouse:move', (o) => {
        if (!isDown || !activeObj) return;
        const pointer = canvas.getScenePoint(o.e);

        switch (activeTool) {
          case 'line': case 'dashed-line': case 'arrow': case 'dashed-arrow':
            (activeObj as fabric.Line).set({ x2: pointer.x, y2: pointer.y }); break;
          case 'curved-arrow':
            const midX = (startPoint.x + pointer.x) / 2, midY = (startPoint.y + pointer.y) / 2;
            const dx = pointer.x - startPoint.x, dy = pointer.y - startPoint.y;
            const ctrlX = midX - dy * 0.2, ctrlY = midY + dx * 0.2;
            (activeObj as fabric.Path).set({ path: [['M', startPoint.x, startPoint.y], ['Q', ctrlX, ctrlY, pointer.x, pointer.y]] }); break;
          case 'circle':
            const radius = Math.sqrt(Math.pow(startPoint.x - pointer.x, 2) + Math.pow(startPoint.y - pointer.y, 2)) / 2;
            activeObj.set({ radius, left: Math.min(pointer.x, startPoint.x), top: Math.min(pointer.y, startPoint.y) }); break;
          case 'rect': case 'triangle':
            activeObj.set({ width: Math.abs(startPoint.x - pointer.x), height: Math.abs(startPoint.y - pointer.y), left: Math.min(pointer.x, startPoint.x), top: Math.min(pointer.y, startPoint.y) }); break;
        }
        canvas.renderAll();
      });

      canvas.on('mouse:up', () => { isDown = false; activeObj = null; });
    }
  }, [activeTool, color, strokeWidth, opacity]);

  const addZone = (type: 'striped-circle' | 'striped-rect' | 'solid-circle', zoneColor: string) => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const props = { left: canvas.width! / 2, top: canvas.height! / 2, width: 150, height: 150, opacity: 0.5, originX: 'center' as const, originY: 'center' as const };
    let obj;
    if (type === 'striped-circle') obj = new fabric.Circle({ ...props, radius: 75, fill: createStripedPattern(zoneColor), stroke: zoneColor, strokeWidth: 2 });
    else if (type === 'striped-rect') obj = new fabric.Rect({ ...props, fill: createStripedPattern(zoneColor), stroke: zoneColor, strokeWidth: 2 });
    else obj = new fabric.Circle({ ...props, radius: 75, fill: zoneColor });
    canvas.add(obj); canvas.setActiveObject(obj); canvas.renderAll();
  };

  const addHighlight = (type: 'vision' | 'spotlight' | 'solid-cone', highlightColor: string) => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    let obj;
    const options = { left: canvas.width! / 2, top: canvas.height! / 2 };
    if (type === 'vision') obj = new VisionCone(highlightColor, options);
    else if (type === 'spotlight') obj = new Spotlight(highlightColor, options);
    else obj = new SolidCone(highlightColor, options);
    canvas.add(obj); canvas.setActiveObject(obj); canvas.renderAll();
  };

  const addRing = (type: 'flat' | 'stacked', ringColor: string) => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    let obj;
    const options = { left: canvas.width! / 2, top: canvas.height! / 2, originX: 'center' as const, originY: 'center' as const };
    if (type === 'flat') obj = new DashedRing({ ...options, rx: 50, ry: 20, stroke: ringColor });
    else obj = new StackedRing(ringColor, options);
    canvas.add(obj); canvas.setActiveObject(obj); canvas.renderAll();
  };

  const addPlayer = (text: string, playerColor: string) => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const label = new PlayerLabel(text, playerColor, { left: canvas.width! / 2, top: canvas.height! / 2 });
    canvas.add(label); canvas.setActiveObject(label); canvas.renderAll();
  };

  const addPlayerIcon = (num: string, playerColor: string) => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const icon = new PlayerIcon(num, playerColor, { left: canvas.width! / 2, top: canvas.height! / 2 });
    canvas.add(icon); canvas.setActiveObject(icon); canvas.renderAll();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvas.current) return;
    const reader = new FileReader();
    reader.onload = (f) => {
      const data = f.target?.result as string;
      fabric.Image.fromURL(data).then((img) => {
        const canvas = fabricCanvas.current!;
        const scale = Math.min(1280 / img.width!, 720 / img.height!);
        img.set({ 
          scaleX: scale, 
          scaleY: scale, 
          left: 640, 
          top: 360, 
          originX: 'center', 
          originY: 'center', 
          selectable: false, 
          evented: false 
        });
        const existingBg = canvas.getObjects().find(obj => (obj as any).data?.isBackground);
        if (existingBg) canvas.remove(existingBg);
        (img as any).data = { isBackground: true };
        canvas.add(img); 
        canvas.sendObjectToBack(img); 
        canvas.renderAll();
      });
    };
    reader.readAsDataURL(file);
  };

  const deleteSelected = () => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    canvas.remove(...canvas.getActiveObjects());
    canvas.discardActiveObject();
    canvas.renderAll();
  };

  const exportImage = () => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const dataURL = canvas.toDataURL({ format: 'png', quality: 1 });
    const link = document.createElement('a');
    link.download = `ff-strategy-${Date.now()}.png`;
    link.href = dataURL; link.click();
  };

  const toggleBold = () => {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && active.type === 'i-text') {
      const text = active as fabric.IText;
      text.set('fontWeight', text.fontWeight === 'bold' ? 'normal' : 'bold');
      canvas.renderAll();
    }
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#1f1f1f] text-white font-sans">
      {/* Header */}
      <header className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-[#2a2a2a] z-30">
        <div className="flex items-center gap-3">
          <Zap className="text-accent" size={20} />
          <h1 className="text-lg font-display tracking-tight uppercase font-bold">
            FREE FIRE <span className="text-accent">TACTICAL BOARD</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={undo} className="tool-btn h-9 w-9" title="Desfazer (Ctrl+Z)"><Undo2 size={16} /></button>
          <button onClick={redo} className="tool-btn h-9 w-9" title="Refazer (Ctrl+Y)"><Redo2 size={16} /></button>
          <div className="w-px h-5 bg-white/10 mx-1" />
          <button onClick={() => { setZoom(z => z * 1.1); fabricCanvas.current?.setZoom(zoom * 1.1); }} className="tool-btn h-9 w-9" title="Aumentar Zoom"><ZoomIn size={16} /></button>
          <button onClick={() => { setZoom(z => z * 0.9); fabricCanvas.current?.setZoom(zoom * 0.9); }} className="tool-btn h-9 w-9" title="Diminuir Zoom"><ZoomOut size={16} /></button>
          <div className="w-px h-5 bg-white/10 mx-1" />
          <label className="flex items-center gap-2 bg-accent/10 text-accent px-4 py-1.5 rounded border border-accent/20 cursor-pointer hover:bg-accent/20 transition-all text-xs font-bold" title="Carregar imagem de fundo">
            <ImageIcon size={14} />
            UPLOAD SCREENSHOT
            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
          </label>
          <button onClick={exportImage} className="flex items-center gap-2 bg-accent text-black px-4 py-1.5 rounded font-bold text-xs uppercase hover:bg-accent/80 transition-all shadow-lg shadow-accent/20">
            <Download size={14} /> EXPORT STRATEGY
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Lines + Shapes */}
        <aside className="w-56 border-r border-white/10 bg-[#2a2a2a] flex flex-col overflow-y-auto custom-scrollbar">
          <div className="p-4 space-y-6">
            <div>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Drawing Tools</h3>
              <div className="grid grid-cols-2 gap-2">
                <ToolIconButton active={activeTool === 'line'} onClick={() => setActiveTool('line')} icon={<Minus size={18} />} label="Line" tooltip="Linha Reta" />
                <ToolIconButton active={activeTool === 'dashed-line'} onClick={() => setActiveTool('dashed-line')} icon={<Minus className="opacity-50" size={18} />} label="Dashed" tooltip="Linha Tracejada" />
                <ToolIconButton active={activeTool === 'arrow'} onClick={() => setActiveTool('arrow')} icon={<ArrowUpRight size={18} />} label="Arrow" tooltip="Seta" />
                <ToolIconButton active={activeTool === 'curved-arrow'} onClick={() => setActiveTool('curved-arrow')} icon={<Spline size={18} />} label="Curved" tooltip="Seta Curva" />
                <ToolIconButton active={activeTool === 'circle'} onClick={() => setActiveTool('circle')} icon={<CircleIcon size={18} />} label="Circle" tooltip="Círculo" />
                <ToolIconButton active={activeTool === 'rect'} onClick={() => setActiveTool('rect')} icon={<Square size={18} />} label="Rect" tooltip="Retângulo" />
                <ToolIconButton active={activeTool === 'triangle'} onClick={() => setActiveTool('triangle')} icon={<Triangle size={18} />} label="Triangle" tooltip="Triângulo" />
                <ToolIconButton active={activeTool === 'draw'} onClick={() => setActiveTool('draw')} icon={<Pencil size={18} />} label="Pencil" tooltip="Lápis" />
              </div>
            </div>
            
            <div>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Annotation</h3>
              <div className="grid grid-cols-2 gap-2">
                <ToolIconButton active={activeTool === 'text'} onClick={() => setActiveTool('text')} icon={<TypeIcon size={18} />} label="Text" tooltip="Texto" />
                <button onClick={toggleBold} className="tool-btn flex flex-col items-center justify-center gap-1 p-2 h-14 border border-transparent hover:bg-white/5" title="Negrito">
                  <Bold size={18} />
                  <span className="text-[8px] uppercase font-bold opacity-60">Bold</span>
                </button>
                <ToolIconButton active={activeTool === 'select'} onClick={() => setActiveTool('select')} icon={<MousePointer2 size={18} />} label="Select" tooltip="Selecionar" />
                <ToolIconButton active={activeTool === 'eraser'} onClick={() => setActiveTool('eraser')} icon={<Eraser size={18} />} label="Eraser" tooltip="Borracha" />
              </div>
            </div>

            <div>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Player Icons</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(PLAYER_COLORS).map(([name, c], i) => (
                  <button 
                    key={name} 
                    onClick={() => addPlayerIcon((i + 1).toString(), c)}
                    className="tool-btn flex flex-col items-center justify-center gap-1 p-2 h-14 border border-white/5 hover:bg-white/10"
                    title={`Jogador ${i + 1}`}
                  >
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border border-white/20" style={{ backgroundColor: c }}>{i + 1}</div>
                    <span className="text-[8px] uppercase font-bold opacity-60">P{i + 1}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Canvas Area */}
        <main className="flex-1 relative flex items-center justify-center p-4 bg-[#1f1f1f] overflow-hidden">
          <div className="panel overflow-hidden shadow-2xl relative border border-white/5 rounded bg-[#111]" style={{ width: '1280px', height: '720px', transform: `scale(${Math.min((window.innerWidth - 600) / 1280, (window.innerHeight - 200) / 720)})` }}>
            <canvas ref={canvasRef} />
          </div>
        </main>

        {/* Right Sidebar - Vision + Rings */}
        <aside className="w-72 border-l border-white/10 bg-[#2a2a2a] flex flex-col overflow-y-auto custom-scrollbar">
          <div className="p-5 space-y-6">
            <section>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Vision Fields</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-white/20 uppercase font-bold">Cones</span>
                  <div className="grid grid-cols-4 gap-1">
                    {Object.entries(COLORS).map(([name, c]) => (
                      <button key={name} onClick={() => addHighlight('vision', c)} className="tool-btn aspect-square p-1" title="Vision Cone">
                        <div className="w-full h-full" style={{ background: `linear-gradient(to bottom, ${c}, transparent)`, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-white/20 uppercase font-bold">Spotlights</span>
                  <div className="grid grid-cols-4 gap-1">
                    {Object.entries(COLORS).map(([name, c]) => (
                      <button key={name} onClick={() => addHighlight('spotlight', c)} className="tool-btn aspect-square p-1" title="Spotlight">
                        <div className="w-full h-full" style={{ background: `linear-gradient(to bottom, ${c}, transparent)`, clipPath: 'inset(0 10% 0 10%)' }} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Tactical Rings</h3>
              <div className="space-y-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-white/20 uppercase font-bold">Single Rings</span>
                  <div className="grid grid-cols-4 gap-1">
                    {Object.entries(COLORS).map(([name, c]) => (
                      <button key={name} onClick={() => addRing('flat', c)} className="tool-btn aspect-square p-1" title="Single Ring">
                        <div className="w-full h-2 rounded-full border border-dashed" style={{ borderColor: c }} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] text-white/20 uppercase font-bold">Double Rings</span>
                  <div className="grid grid-cols-4 gap-1">
                    {Object.entries(COLORS).map(([name, c]) => (
                      <button key={name} onClick={() => addRing('stacked', c)} className="tool-btn aspect-square p-1" title="Double Ring">
                        <div className="relative w-full h-3">
                          <div className="absolute inset-0 rounded-full border border-dashed" style={{ borderColor: c }} />
                          <div className="absolute inset-0 top-1 rounded-full border border-dashed opacity-50" style={{ borderColor: c }} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Zones</h3>
              <div className="grid grid-cols-4 gap-1">
                {Object.entries(COLORS).map(([name, c]) => (
                  <button key={name} onClick={() => addZone('striped-circle', c)} className="tool-btn aspect-square relative overflow-hidden" title="Striped Zone">
                    <div className="absolute inset-0" style={{ background: `repeating-linear-gradient(45deg, ${c}, ${c} 1px, transparent 1px, transparent 3px)` }} />
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-3">Properties</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] uppercase font-bold text-white/40">Color <span className="text-accent">{color}</span></div>
                  <div className="grid grid-cols-8 gap-1">
                    {Object.entries(COLORS).map(([name, c]) => (
                      <button key={name} onClick={() => setColor(c)} className={cn("w-full aspect-square rounded-sm border transition-all", color === c ? "border-white scale-110" : "border-transparent")} style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] uppercase font-bold text-white/40">Size <span className="text-accent">{strokeWidth}px</span></div>
                  <input type="range" min="1" max="20" value={strokeWidth} onChange={(e) => setStrokeWidth(parseInt(e.target.value))} className="w-full h-1 bg-white/10 rounded-full appearance-none accent-accent" />
                </div>
              </div>
            </section>

            <section className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">Layers</h3>
                <Layers size={12} className="text-white/20" />
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-0.5">
                {objects.slice().reverse().map((obj, i) => (
                  <div key={i} className="flex items-center justify-between p-1.5 rounded bg-white/5 text-[9px] uppercase font-bold text-white/60 hover:bg-white/10 group">
                    <span className="truncate">{obj.type}</span>
                    <button onClick={() => { fabricCanvas.current?.remove(obj); fabricCanvas.current?.renderAll(); }} className="text-white/20 hover:text-red-500"><Trash2 size={10} /></button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );

  function saveProject() {
    const canvas = fabricCanvas.current;
    if (!canvas) return;
    const json = JSON.stringify(canvas.toJSON());
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = 'tactical-board-pro.json';
    link.href = URL.createObjectURL(blob);
    link.click();
  }
}

function ToolIconButton({ active, onClick, icon, label, tooltip }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; tooltip?: string }) {
  return (
    <button onClick={onClick} className={cn("tool-btn flex flex-col items-center justify-center gap-1 p-2 h-16 border border-transparent transition-all", active ? "bg-accent/10 border-accent/30 text-accent shadow-[0_0_10px_rgba(0,255,204,0.1)]" : "hover:bg-white/5")} title={tooltip}>
      {icon}
      <span className="text-[8px] uppercase font-bold tracking-tighter opacity-60">{label}</span>
    </button>
  );
}
