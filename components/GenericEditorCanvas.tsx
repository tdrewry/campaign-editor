 /**
  * @module campaign-editor/components/GenericEditorCanvas
  * @description Generic terrain painter canvas with pan/zoom support.
  * A game-agnostic map editor component that uses the adapter pattern.
  * 
  * Features:
  * - Pan and zoom with mouse/touch gestures
  * - Toggle between top-down and isometric views
  * - Terrain painting with configurable brush sizes
  * - Objective marker placement
  * - Deployment zone definition
  * - Fit-to-view controls
  * 
  * @example
  * ```tsx
  * <GenericEditorCanvas
  *   nodeData={currentNode.nodeData}
  *   activeTool={tool}
  *   adapter={myAdapter}
  *   onNodeDataUpdate={(data) => updateNode({ ...node, nodeData: data })}
  * />
  * ```
  */
 
 import { useRef, useCallback, useState, useEffect, useMemo } from 'react';
 import { BaseFlowNode, BaseNodeData, GridPosition, BaseTerrainTile, BaseObjective, DeploymentZone } from '../types/base';
 import { CampaignEditorAdapter, GenerationResult } from '../types/adapter';
 import { EditorMode, EditorTool, DEFAULT_EDITOR_TOOL } from '../types/editor';
 import { cn } from '@/lib/utils';
 import { ZoomIn, ZoomOut, Maximize, Diamond, Grid3X3 } from 'lucide-react';
 import { Button } from '@/components/ui/button';
 import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
 
 // Default cell sizes
 const DEFAULT_CELL_SIZE = 16;
 const DEFAULT_ISO_TILE_WIDTH = 32;
 const DEFAULT_ISO_TILE_HEIGHT = 16;
 
 /**
  * Props for the GenericEditorCanvas component.
  * 
  * @template TTerrainId - String union of terrain type IDs
  * 
  * @property nodeData - The map data to edit (terrain, objectives, deployment)
  * @property activeTool - Current editor tool state
  * @property adapter - Campaign editor adapter providing terrain types
  * @property onNodeDataUpdate - Callback when map data changes
  * @property cellSize - Pixel size of cells in top-down view (default: 16)
  * @property isoTileWidth - Width of tiles in isometric view (default: 32)
  * @property isoTileHeight - Height of tiles in isometric view (default: 16)
  */
 interface GenericEditorCanvasProps<TTerrainId extends string = string> {
   nodeData: BaseNodeData<TTerrainId>;
   activeTool: EditorTool;
   adapter: CampaignEditorAdapter<TTerrainId, any, any, any, any>;
   onNodeDataUpdate: (nodeData: BaseNodeData<TTerrainId>) => void;
   cellSize?: number;
   isoTileWidth?: number;
   isoTileHeight?: number;
 }
 
 /**
  * Converts grid coordinates to screen position for isometric rendering.
  * @internal
  */
 function isoGridToScreen(gx: number, gy: number, tileW: number, tileH: number): { x: number; y: number } {
   return {
     x: (gx - gy) * (tileW / 2),
     y: (gx + gy) * (tileH / 2),
   };
 }
 
 /**
  * Converts screen position to grid coordinates for isometric mode.
  * @internal
  */
 function isoScreenToGrid(sx: number, sy: number, tileW: number, tileH: number, offsetX: number, offsetY: number): GridPosition {
   const localX = sx - offsetX;
   const localY = sy - offsetY;
   const gxFloat = (localX / (tileW / 2) + localY / (tileH / 2)) / 2;
   const gyFloat = (localY / (tileH / 2) - localX / (tileW / 2)) / 2;
   return {
     x: Math.floor(gxFloat),
     y: Math.floor(gyFloat),
   };
 }
 
 /**
  * Calculates the total canvas size needed for isometric rendering.
  * @internal
  */
 function getIsoCanvasSize(gridW: number, gridH: number, tileW: number, tileH: number): { width: number; height: number; offsetX: number; offsetY: number } {
   const width = (gridW + gridH) * (tileW / 2);
   const height = (gridW + gridH) * (tileH / 2);
   const offsetX = gridH * (tileW / 2);
   const offsetY = tileH / 2;
   return { width, height, offsetX, offsetY };
 }
 
 /**
  * Generates SVG polygon points for an isometric diamond tile.
  * @internal
  */
 function getIsoDiamondPoints(cx: number, cy: number, tileW: number, tileH: number): string {
   const halfW = tileW / 2;
   const halfH = tileH / 2;
   return `${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH} ${cx - halfW},${cy}`;
 }
 
 /**
  * Generic map editor canvas with terrain painting and objective placement.
  * Supports both top-down and isometric view modes with pan/zoom.
  * 
  * @component
  * @template TTerrainId - String union of terrain type IDs
  */
 export function GenericEditorCanvas<TTerrainId extends string = string>({
   nodeData,
   activeTool,
   adapter,
   onNodeDataUpdate,
   cellSize = DEFAULT_CELL_SIZE,
   isoTileWidth = DEFAULT_ISO_TILE_WIDTH,
   isoTileHeight = DEFAULT_ISO_TILE_HEIGHT,
 }: GenericEditorCanvasProps<TTerrainId>) {
   const containerRef = useRef<HTMLDivElement>(null);
   const [isPainting, setIsPainting] = useState(false);
   const [paintedThisStroke, setPaintedThisStroke] = useState<Set<string>>(new Set());
   const [deploymentDrag, setDeploymentDrag] = useState<{ startX: number; startY: number } | null>(null);
   const [isIsometric, setIsIsometric] = useState(false);
   
   // Pan/zoom state
   const [scale, setScale] = useState(1);
   const [offset, setOffset] = useState({ x: 0, y: 0 });
   const [isDragging, setIsDragging] = useState(false);
   const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
   
   const gridWidth = nodeData.gridWidth || 40;
   const gridHeight = nodeData.gridHeight || 40;
   
   // Calculate content dimensions based on view mode
   const { contentWidth, contentHeight, isoOffset } = useMemo(() => {
     if (isIsometric) {
       const { width, height, offsetX, offsetY } = getIsoCanvasSize(gridWidth, gridHeight, isoTileWidth, isoTileHeight);
       return { contentWidth: width, contentHeight: height, isoOffset: { x: offsetX, y: offsetY } };
     }
     return { 
       contentWidth: gridWidth * cellSize, 
       contentHeight: gridHeight * cellSize,
       isoOffset: { x: 0, y: 0 }
     };
   }, [gridWidth, gridHeight, isIsometric, cellSize, isoTileWidth, isoTileHeight]);
 
   // Simple pan/zoom handlers
   const handleWheel = useCallback((e: React.WheelEvent) => {
     e.preventDefault();
     const delta = e.deltaY > 0 ? 0.9 : 1.1;
     setScale(s => Math.min(3, Math.max(0.3, s * delta)));
   }, []);
 
   const zoomIn = () => setScale(s => Math.min(3, s * 1.2));
   const zoomOut = () => setScale(s => Math.max(0.3, s / 1.2));
   const fitToView = useCallback(() => {
     if (!containerRef.current) return;
     const { width, height } = containerRef.current.getBoundingClientRect();
     const scaleX = (width - 40) / contentWidth;
     const scaleY = (height - 40) / contentHeight;
     const newScale = Math.min(scaleX, scaleY, 1);
     setScale(newScale);
     setOffset({
       x: (width - contentWidth * newScale) / 2,
       y: (height - contentHeight * newScale) / 2,
     });
   }, [contentWidth, contentHeight]);
 
   // Fit on mount
   useEffect(() => {
     fitToView();
   }, [fitToView]);
 
   const transform = `translate(${offset.x}px, ${offset.y}px) scale(${scale})`;
 
   // Convert screen position to grid position
   const screenToGrid = useCallback((clientX: number, clientY: number): GridPosition | null => {
     if (!containerRef.current) return null;
     
     const rect = containerRef.current.getBoundingClientRect();
     const canvasX = (clientX - rect.left - offset.x) / scale;
     const canvasY = (clientY - rect.top - offset.y) / scale;
     
     let x: number, y: number;
     
     if (isIsometric) {
       const gridPos = isoScreenToGrid(canvasX, canvasY, isoTileWidth, isoTileHeight, isoOffset.x, isoOffset.y);
       x = gridPos.x;
       y = gridPos.y;
     } else {
       x = Math.floor(canvasX / cellSize);
       y = Math.floor(canvasY / cellSize);
     }
     
     if (x < 0 || x >= gridWidth || y < 0 || y >= gridHeight) return null;
     return { x, y };
   }, [offset, scale, gridWidth, gridHeight, isIsometric, isoOffset, cellSize, isoTileWidth, isoTileHeight]);
 
   // Apply the current tool at a position
   const applyTool = useCallback((pos: GridPosition) => {
     const { terrain, objectives, deploymentZone } = nodeData;
     
     if (activeTool.mode === 'paint' && activeTool.terrainType) {
       const terrainType = adapter.getTerrainType(activeTool.terrainType as TTerrainId);
       const existingIndex = terrain.findIndex(t => t.position.x === pos.x && t.position.y === pos.y);
       let newTerrain: BaseTerrainTile<TTerrainId>[];
       
       if (existingIndex >= 0) {
         newTerrain = [...terrain];
         newTerrain[existingIndex] = {
           position: pos,
           type: activeTool.terrainType as TTerrainId,
           name: terrainType?.name || activeTool.terrainType,
         };
       } else {
         newTerrain = [...terrain, {
           position: pos,
           type: activeTool.terrainType as TTerrainId,
           name: terrainType?.name || activeTool.terrainType,
         }];
       }
       
       onNodeDataUpdate({ ...nodeData, terrain: newTerrain });
     } else if (activeTool.mode === 'erase') {
       const newTerrain = terrain.filter(t => t.position.x !== pos.x || t.position.y !== pos.y);
       const newObjectives = objectives.filter(o => {
         if (!o.targetPosition) return true;
         return o.targetPosition.x !== pos.x || o.targetPosition.y !== pos.y;
       });
       onNodeDataUpdate({ ...nodeData, terrain: newTerrain, objectives: newObjectives });
     } else if (activeTool.mode === 'objective' && activeTool.objectiveType) {
       const existingIndex = objectives.findIndex(o => 
         o.targetPosition?.x === pos.x && o.targetPosition?.y === pos.y
       );
       
       let newObjectives: BaseObjective[];
       if (existingIndex >= 0) {
         newObjectives = objectives.filter((_, i) => i !== existingIndex);
       } else {
         const newId = `obj-${Date.now()}`;
         newObjectives = [...objectives, {
           id: newId,
           type: activeTool.objectiveType as 'primary' | 'secondary' | 'bonus',
           description: `${activeTool.objectiveType.charAt(0).toUpperCase() + activeTool.objectiveType.slice(1)} objective`,
           completed: false,
           targetPosition: pos,
         }];
       }
       onNodeDataUpdate({ ...nodeData, objectives: newObjectives });
     }
   }, [activeTool, nodeData, onNodeDataUpdate, adapter]);
 
   // Handle pointer events
   const handlePointerDown = useCallback((e: React.PointerEvent) => {
     if (e.button === 1 || e.button === 2 || activeTool.mode === 'select') {
       setIsDragging(true);
       setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
       return;
     }
     
     if (e.button !== 0) return;
     
     const pos = screenToGrid(e.clientX, e.clientY);
     if (!pos) return;
     
     (e.target as HTMLElement).setPointerCapture(e.pointerId);
     e.preventDefault();
     e.stopPropagation();
     
     if (activeTool.mode === 'deployment') {
       setDeploymentDrag({ startX: pos.x, startY: pos.y });
       onNodeDataUpdate({
         ...nodeData,
         deploymentZone: { minX: pos.x, maxX: pos.x, minY: pos.y, maxY: pos.y },
       });
       return;
     }
     
     setIsPainting(true);
     setPaintedThisStroke(new Set([`${pos.x},${pos.y}`]));
     applyTool(pos);
   }, [activeTool, screenToGrid, applyTool, nodeData, onNodeDataUpdate, offset]);
 
   const handlePointerMove = useCallback((e: React.PointerEvent) => {
     if (isDragging) {
       setOffset({
         x: e.clientX - dragStart.x,
         y: e.clientY - dragStart.y,
       });
       return;
     }
     
     if (activeTool.mode === 'select') return;
     
     const pos = screenToGrid(e.clientX, e.clientY);
     if (!pos) return;
     
     if (deploymentDrag) {
       const minX = Math.min(deploymentDrag.startX, pos.x);
       const maxX = Math.max(deploymentDrag.startX, pos.x);
       const minY = Math.min(deploymentDrag.startY, pos.y);
       const maxY = Math.max(deploymentDrag.startY, pos.y);
       onNodeDataUpdate({
         ...nodeData,
         deploymentZone: { minX, maxX, minY, maxY },
       });
       return;
     }
     
     if (!isPainting) return;
     
     const key = `${pos.x},${pos.y}`;
     if (paintedThisStroke.has(key)) return;
     
     setPaintedThisStroke(prev => new Set([...prev, key]));
     applyTool(pos);
   }, [activeTool, screenToGrid, isPainting, paintedThisStroke, applyTool, deploymentDrag, nodeData, onNodeDataUpdate, isDragging, dragStart]);
 
   const handlePointerUp = useCallback((e: React.PointerEvent) => {
     if ((e.target as HTMLElement).hasPointerCapture?.(e.pointerId)) {
       (e.target as HTMLElement).releasePointerCapture(e.pointerId);
     }
     setIsPainting(false);
     setPaintedThisStroke(new Set());
     setDeploymentDrag(null);
     setIsDragging(false);
   }, []);
 
   // Get terrain color from adapter
   const getTerrainColors = (typeId: TTerrainId) => {
     const terrainType = adapter.getTerrainType(typeId);
     if (!terrainType) return { fill: 'rgba(128, 128, 128, 0.5)', stroke: 'rgb(64, 64, 64)' };
     return {
       fill: terrainType.color + '99', // Add alpha
       stroke: terrainType.color,
     };
   };
 
   return (
     <div className="relative w-full h-full bg-muted/20 overflow-hidden">
       {/* Zoom Controls */}
       <div className="absolute top-2 right-2 z-10 flex gap-1">
         <Tooltip>
           <TooltipTrigger asChild>
             <Button 
               variant={isIsometric ? "default" : "outline"} 
               size="sm" 
               className="h-7 w-7 p-0" 
               onClick={() => setIsIsometric(!isIsometric)}
             >
               {isIsometric ? <Diamond className="w-3 h-3" /> : <Grid3X3 className="w-3 h-3" />}
             </Button>
           </TooltipTrigger>
           <TooltipContent>
             <p>{isIsometric ? 'Switch to Top-Down View' : 'Switch to Isometric View'}</p>
           </TooltipContent>
         </Tooltip>
         <Button variant="secondary" size="sm" className="h-7 w-7 p-0" onClick={zoomOut}>
           <ZoomOut className="w-3 h-3" />
         </Button>
         <Button variant="secondary" size="sm" className="h-7 px-2 text-xs">
           {Math.round(scale * 100)}%
         </Button>
         <Button variant="secondary" size="sm" className="h-7 w-7 p-0" onClick={zoomIn}>
           <ZoomIn className="w-3 h-3" />
         </Button>
         <Button variant="secondary" size="sm" className="h-7 w-7 p-0" onClick={fitToView}>
           <Maximize className="w-3 h-3" />
         </Button>
       </div>
 
       {/* Canvas Container */}
       <div
         ref={containerRef}
         className={cn(
           "w-full h-full touch-none",
           activeTool.mode === 'select' && "cursor-grab active:cursor-grabbing",
           activeTool.mode !== 'select' && "cursor-crosshair"
         )}
         onPointerDown={handlePointerDown}
         onPointerMove={handlePointerMove}
         onPointerUp={handlePointerUp}
         onPointerLeave={handlePointerUp}
         onPointerCancel={handlePointerUp}
         onWheel={handleWheel}
         onContextMenu={(e) => e.preventDefault()}
       >
         {/* Grid */}
         <div
           className="absolute origin-top-left"
           style={{ transform }}
         >
           <div
             className="relative border border-border overflow-hidden"
             style={{
               width: contentWidth,
               height: contentHeight,
               backgroundColor: 'hsl(var(--background))',
             }}
           >
             {/* Grid rendering - different for isometric vs top-down */}
             {isIsometric ? (
               <svg
                 className="absolute inset-0 pointer-events-none"
                 width={contentWidth}
                 height={contentHeight}
               >
                 {/* Isometric grid lines */}
                 <g stroke="hsl(var(--border))" strokeWidth="0.5" opacity="0.4" fill="none">
                   {Array.from({ length: gridWidth + 1 }).map((_, i) => {
                     const start = isoGridToScreen(i, 0, isoTileWidth, isoTileHeight);
                     const end = isoGridToScreen(i, gridHeight, isoTileWidth, isoTileHeight);
                     return (
                       <line
                         key={`v-${i}`}
                         x1={start.x + isoOffset.x}
                         y1={start.y + isoOffset.y}
                         x2={end.x + isoOffset.x}
                         y2={end.y + isoOffset.y}
                       />
                     );
                   })}
                   {Array.from({ length: gridHeight + 1 }).map((_, i) => {
                     const start = isoGridToScreen(0, i, isoTileWidth, isoTileHeight);
                     const end = isoGridToScreen(gridWidth, i, isoTileWidth, isoTileHeight);
                     return (
                       <line
                         key={`h-${i}`}
                         x1={start.x + isoOffset.x}
                         y1={start.y + isoOffset.y}
                         x2={end.x + isoOffset.x}
                         y2={end.y + isoOffset.y}
                       />
                     );
                   })}
                 </g>
 
                 {/* Deployment zone */}
                 {nodeData.deploymentZone && (
                   <g>
                     {Array.from({ length: nodeData.deploymentZone.maxX - nodeData.deploymentZone.minX + 1 }).flatMap((_, dx) =>
                       Array.from({ length: nodeData.deploymentZone.maxY - nodeData.deploymentZone.minY + 1 }).map((_, dy) => {
                         const gx = nodeData.deploymentZone.minX + dx;
                         const gy = nodeData.deploymentZone.minY + dy;
                         const center = isoGridToScreen(gx + 0.5, gy + 0.5, isoTileWidth, isoTileHeight);
                         return (
                           <polygon
                             key={`deploy-${gx}-${gy}`}
                             points={getIsoDiamondPoints(center.x + isoOffset.x, center.y + isoOffset.y, isoTileWidth, isoTileHeight)}
                             fill="rgba(34, 197, 94, 0.3)"
                             stroke="rgb(22, 163, 74)"
                             strokeWidth="1"
                           />
                         );
                       })
                     )}
                   </g>
                 )}
 
                 {/* Terrain tiles */}
                 {nodeData.terrain.map((tile, idx) => {
                   const colors = getTerrainColors(tile.type);
                   const center = isoGridToScreen(tile.position.x + 0.5, tile.position.y + 0.5, isoTileWidth, isoTileHeight);
                   return (
                     <polygon
                       key={`terrain-${idx}`}
                       points={getIsoDiamondPoints(center.x + isoOffset.x, center.y + isoOffset.y, isoTileWidth, isoTileHeight)}
                       fill={colors.fill}
                       stroke={colors.stroke}
                       strokeWidth="1"
                     />
                   );
                 })}
 
                 {/* Objectives */}
                 {nodeData.objectives.filter(o => o.targetPosition).map((obj) => {
                   const center = isoGridToScreen(obj.targetPosition!.x + 0.5, obj.targetPosition!.y + 0.5, isoTileWidth, isoTileHeight);
                   const color = obj.type === 'primary' ? 'rgb(59, 130, 246)' : obj.type === 'secondary' ? 'rgb(168, 85, 247)' : 'rgb(245, 158, 11)';
                   return (
                     <g key={obj.id}>
                       <circle
                         cx={center.x + isoOffset.x}
                         cy={center.y + isoOffset.y}
                         r={6}
                         fill={color}
                         stroke="white"
                         strokeWidth="1.5"
                       />
                     </g>
                   );
                 })}
               </svg>
             ) : (
               <>
                 {/* Top-down grid */}
                 <div
                   className="absolute inset-0"
                   style={{
                     backgroundImage: `
                       linear-gradient(hsl(var(--border) / 0.5) 1px, transparent 1px),
                       linear-gradient(90deg, hsl(var(--border) / 0.5) 1px, transparent 1px)
                     `,
                     backgroundSize: `${cellSize}px ${cellSize}px`,
                   }}
                 />
 
                 {/* Deployment zone */}
                 {nodeData.deploymentZone && (
                   <div
                     className="absolute bg-success/30 border-2 border-success pointer-events-none"
                     style={{
                       left: nodeData.deploymentZone.minX * cellSize,
                       top: nodeData.deploymentZone.minY * cellSize,
                       width: (nodeData.deploymentZone.maxX - nodeData.deploymentZone.minX + 1) * cellSize,
                       height: (nodeData.deploymentZone.maxY - nodeData.deploymentZone.minY + 1) * cellSize,
                     }}
                   />
                 )}
 
                 {/* Terrain tiles */}
                 {nodeData.terrain.map((tile, idx) => {
                   const terrainType = adapter.getTerrainType(tile.type);
                   return (
                     <div
                       key={`terrain-${idx}`}
                       className="absolute border"
                       style={{
                         left: tile.position.x * cellSize,
                         top: tile.position.y * cellSize,
                         width: cellSize,
                         height: cellSize,
                         backgroundColor: terrainType?.color || 'gray',
                         borderColor: terrainType?.color || 'gray',
                         opacity: 0.7,
                       }}
                     />
                   );
                 })}
 
                 {/* Objectives */}
                 {nodeData.objectives.filter(o => o.targetPosition).map((obj) => {
                   const color = obj.type === 'primary' ? 'rgb(59, 130, 246)' : obj.type === 'secondary' ? 'rgb(168, 85, 247)' : 'rgb(245, 158, 11)';
                   return (
                     <div
                       key={obj.id}
                       className="absolute rounded-full border-2 border-white flex items-center justify-center"
                       style={{
                         left: obj.targetPosition!.x * cellSize + cellSize / 4,
                         top: obj.targetPosition!.y * cellSize + cellSize / 4,
                         width: cellSize / 2,
                         height: cellSize / 2,
                         backgroundColor: color,
                       }}
                     />
                   );
                 })}
               </>
             )}
           </div>
         </div>
       </div>
     </div>
   );
 }