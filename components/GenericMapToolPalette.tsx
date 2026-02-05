 /**
  * @module campaign-editor/components/GenericMapToolPalette
  * @description Generic map tool palette for terrain painting.
  * A game-agnostic tool palette component that uses the adapter pattern.
  * 
  * Features:
  * - Tool mode selection (select, paint, erase)
  * - Terrain type selection from adapter
  * - Objective placement modes
  * - Deployment zone tool
  * - Procedural generation controls (if adapter supports it)
  * - Grid size configuration
  * - Map statistics display
  * 
  * @example
  * ```tsx
  * <GenericMapToolPalette
  *   nodeData={currentNode.nodeData}
  *   activeTool={tool}
  *   adapter={myAdapter}
  *   onToolChange={(newTool) => setTool(newTool)}
  *   onNodeDataUpdate={(data) => updateNodeData(data)}
  * />
  * ```
  */
 
 import { useState } from 'react';
 import { BaseNodeData, BaseTerrainType, BaseTerrainTile, DeploymentZone } from '../types/base';
 import { EditorTool, EditorToolMode } from '../types/editor';
 import { CampaignEditorAdapter, GenerationResult } from '../types/adapter';
 import { Button } from '@/components/ui/button';
 import { Label } from '@/components/ui/label';
 import { Input } from '@/components/ui/input';
 import { Separator } from '@/components/ui/separator';
 import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
 import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
   AlertDialogTrigger,
 } from '@/components/ui/alert-dialog';
 import { 
   MousePointer2,
   Paintbrush,
   Eraser,
   Target,
   Flag,
   Star,
   Grid3X3,
   Wand2,
   Shuffle,
   Layers,
   Palette,
   Trash2,
 } from 'lucide-react';
 import { cn } from '@/lib/utils';
 import { toast } from '@/hooks/use-toast';
 
 type TerrainDensity = 'sparse' | 'moderate' | 'dense';
 
 /**
  * Props for the GenericMapToolPalette component.
  * 
  * @template TTerrainId - String union of terrain type IDs
  * @template TNodeData - Node data type extending BaseNodeData
  * 
  * @property nodeData - Current map data for display and updates
  * @property activeTool - Current tool state
  * @property adapter - Campaign editor adapter providing terrain types and generation
  * @property onToolChange - Callback when tool selection changes
  * @property onNodeDataUpdate - Callback when map data changes (from generation)
  */
 interface GenericMapToolPaletteProps<TTerrainId extends string = string, TNodeData extends BaseNodeData<TTerrainId> = BaseNodeData<TTerrainId>> {
   nodeData: TNodeData;
   activeTool: EditorTool;
   adapter: CampaignEditorAdapter<TTerrainId, any, TNodeData, any, any>;
   onToolChange: (tool: EditorTool) => void;
   onNodeDataUpdate: (nodeData: TNodeData) => void;
 }
 
 /** Tool mode definitions with icons and labels. @internal */
 const TOOL_MODES: { mode: EditorToolMode; icon: React.ReactNode; label: string }[] = [
   { mode: 'select', icon: <MousePointer2 className="w-4 h-4" />, label: 'Select' },
   { mode: 'paint', icon: <Paintbrush className="w-4 h-4" />, label: 'Paint' },
   { mode: 'erase', icon: <Eraser className="w-4 h-4" />, label: 'Erase' },
 ];
 
 /** Objective type definitions with icons and colors. @internal */
 const OBJECTIVE_TYPES: { type: 'primary' | 'secondary' | 'bonus'; icon: React.ReactNode; label: string; color: string }[] = [
   { type: 'primary', icon: <Target className="w-4 h-4" />, label: 'Primary', color: 'text-primary' },
   { type: 'secondary', icon: <Flag className="w-4 h-4" />, label: 'Secondary', color: 'text-accent' },
   { type: 'bonus', icon: <Star className="w-4 h-4" />, label: 'Bonus', color: 'text-yellow-500' },
 ];
 
 /**
  * Tool palette panel for the map editor.
  * Provides controls for terrain painting, objective placement, and procedural generation.
  * 
  * @component
  * @template TTerrainId - String union of terrain type IDs
  * @template TNodeData - Node data type extending BaseNodeData
  */
 export function GenericMapToolPalette<TTerrainId extends string = string, TNodeData extends BaseNodeData<TTerrainId> = BaseNodeData<TTerrainId>>({
   nodeData,
   activeTool,
   adapter,
   onToolChange,
   onNodeDataUpdate,
 }: GenericMapToolPaletteProps<TTerrainId, TNodeData>) {
   const [density, setDensity] = useState<TerrainDensity>('moderate');
   const [selectedTemplate, setSelectedTemplate] = useState<string>(adapter.proceduralTemplates?.[0]?.id || '');
 
   const terrainLabel = adapter.labels?.terrain || 'Terrain';
 
   const updateNodeData = (updates: Partial<TNodeData>) => {
     onNodeDataUpdate({ ...nodeData, ...updates } as TNodeData);
   };
 
   const setToolMode = (mode: EditorToolMode) => {
     onToolChange({ ...activeTool, mode });
   };
 
   const setTerrainType = (terrainType: string) => {
     onToolChange({ ...activeTool, mode: 'paint', terrainType, objectiveType: undefined });
   };
 
   const setObjectiveType = (objectiveType: 'primary' | 'secondary' | 'bonus') => {
     onToolChange({ ...activeTool, mode: 'objective', objectiveType, terrainType: undefined });
   };
 
   const setDeploymentMode = () => {
     onToolChange({ ...activeTool, mode: 'deployment', terrainType: undefined, objectiveType: undefined });
   };
 
   const generateProcedural = () => {
     if (!adapter.generateTerrain) {
       toast({ title: "Not Available", description: "Procedural generation not configured.", variant: "destructive" });
       return;
     }
     
     const result = adapter.generateTerrain({
       template: selectedTemplate || 'default',
       width: nodeData.gridWidth,
       height: nodeData.gridHeight,
       density,
     });
     
     updateNodeData({
       terrain: result.terrain as TNodeData['terrain'],
       deploymentZone: result.deploymentZone,
       objectives: result.objectives || nodeData.objectives,
     } as Partial<TNodeData>);
     
     toast({ 
       title: `${terrainLabel} Generated`, 
       description: `Generated ${result.terrain.length} features.` 
     });
   };
 
   const clearTerrain = () => {
     updateNodeData({ terrain: [] as unknown as TNodeData['terrain'] } as Partial<TNodeData>);
     toast({ title: `${terrainLabel} Cleared` });
   };
 
   return (
     <div className="p-2 space-y-3">
       {/* Generation Settings */}
       {adapter.generateTerrain && (
         <>
           <div className="space-y-2">
             <Label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
               <Wand2 className="w-3 h-3" />
               Generate {terrainLabel}
             </Label>
             
             <div className="grid grid-cols-2 gap-1">
               <div className="space-y-0.5">
                 <span className="text-[9px] text-muted-foreground flex items-center gap-1">
                   <Layers className="w-2.5 h-2.5" /> Density
                 </span>
                 <Select value={density} onValueChange={(v) => setDensity(v as TerrainDensity)}>
                   <SelectTrigger className="h-6 text-xs">
                     <SelectValue />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="sparse" className="text-xs">Sparse</SelectItem>
                     <SelectItem value="moderate" className="text-xs">Moderate</SelectItem>
                     <SelectItem value="dense" className="text-xs">Dense</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
               {adapter.proceduralTemplates && adapter.proceduralTemplates.length > 0 && (
                 <div className="space-y-0.5">
                   <span className="text-[9px] text-muted-foreground flex items-center gap-1">
                     <Palette className="w-2.5 h-2.5" /> Style
                   </span>
                   <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                     <SelectTrigger className="h-6 text-xs">
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       {adapter.proceduralTemplates.map(t => (
                         <SelectItem key={t.id} value={t.id} className="text-xs">{t.name}</SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>
               )}
             </div>
 
             <Button
               variant="default"
               size="sm"
               className="w-full h-8 text-xs justify-center gap-1.5"
               onClick={generateProcedural}
             >
               <Wand2 className="w-3 h-3" />
               Generate
             </Button>
             
             <AlertDialog>
               <AlertDialogTrigger asChild>
                 <Button
                   variant="outline"
                   size="sm"
                   className="w-full h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5"
                   disabled={!nodeData.terrain?.length}
                 >
                   <Trash2 className="w-3 h-3" />
                   Clear All {terrainLabel}
                 </Button>
               </AlertDialogTrigger>
               <AlertDialogContent>
                 <AlertDialogHeader>
                   <AlertDialogTitle>Clear All {terrainLabel}?</AlertDialogTitle>
                   <AlertDialogDescription>
                     This will remove all {nodeData.terrain?.length || 0} features from the map. This action cannot be undone.
                   </AlertDialogDescription>
                 </AlertDialogHeader>
                 <AlertDialogFooter>
                   <AlertDialogCancel>Cancel</AlertDialogCancel>
                   <AlertDialogAction
                     onClick={clearTerrain}
                     className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                   >
                     Clear All
                   </AlertDialogAction>
                 </AlertDialogFooter>
               </AlertDialogContent>
             </AlertDialog>
           </div>
 
           <Separator />
         </>
       )}
 
       {/* Grid Settings */}
       <div className="space-y-2">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
           <Grid3X3 className="w-3 h-3" />
           Grid Size
         </Label>
         <div className="grid grid-cols-2 gap-2">
           <div className="space-y-0.5">
             <span className="text-[9px] text-muted-foreground">Width</span>
             <Input
               type="number"
               min={10}
               max={100}
               value={nodeData.gridWidth || 40}
               onChange={(e) => updateNodeData({ gridWidth: parseInt(e.target.value) || 40 } as Partial<TNodeData>)}
               className="h-6 text-xs"
             />
           </div>
           <div className="space-y-0.5">
             <span className="text-[9px] text-muted-foreground">Height</span>
             <Input
               type="number"
               min={10}
               max={100}
               value={nodeData.gridHeight || 40}
               onChange={(e) => updateNodeData({ gridHeight: parseInt(e.target.value) || 40 } as Partial<TNodeData>)}
               className="h-6 text-xs"
             />
           </div>
         </div>
       </div>
 
       <Separator />
 
       {/* Tool Mode */}
       <div className="space-y-2">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Mode</Label>
         <div className="flex gap-1">
           {TOOL_MODES.map(({ mode, icon, label }) => (
             <Button
               key={mode}
               variant={activeTool.mode === mode ? 'default' : 'outline'}
               size="sm"
               className="flex-1 h-8 p-0"
               onClick={() => setToolMode(mode)}
               title={label}
             >
               {icon}
             </Button>
           ))}
         </div>
       </div>
 
       <Separator />
 
       {/* Terrain Types from Adapter */}
       <div className="space-y-2">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{terrainLabel}</Label>
         <div className="grid grid-cols-2 gap-1">
           {adapter.terrainTypes.map((terrain) => (
             <Button
               key={terrain.id}
               variant={activeTool.mode === 'paint' && activeTool.terrainType === terrain.id ? 'default' : 'outline'}
               size="sm"
               className="h-8 justify-start gap-1.5 text-xs"
               onClick={() => setTerrainType(terrain.id)}
             >
               {terrain.icon}
               <span className="truncate">{terrain.name}</span>
             </Button>
           ))}
         </div>
       </div>
 
       <Separator />
 
       {/* Objective Types */}
       <div className="space-y-2">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Objectives</Label>
         <div className="grid grid-cols-1 gap-1">
           {OBJECTIVE_TYPES.map(({ type, icon, label, color }) => (
             <Button
               key={type}
               variant={activeTool.mode === 'objective' && activeTool.objectiveType === type ? 'default' : 'outline'}
               size="sm"
               className={cn(
                 "h-7 justify-start gap-1.5 text-xs",
                 activeTool.mode !== 'objective' || activeTool.objectiveType !== type ? color : ''
               )}
               onClick={() => setObjectiveType(type)}
             >
               {icon}
               <span>{label}</span>
             </Button>
           ))}
         </div>
       </div>
 
       <Separator />
 
       {/* Deployment Zone */}
       <div className="space-y-2">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Zones</Label>
         <Button
           variant={activeTool.mode === 'deployment' ? 'default' : 'outline'}
           size="sm"
           className="w-full h-8 justify-start gap-1.5 text-xs"
           onClick={setDeploymentMode}
         >
           <Flag className="w-4 h-4 text-primary" />
           <span>Deployment Zone</span>
         </Button>
         
         {nodeData.deploymentZone && (
           <div className="text-[10px] text-muted-foreground p-2 bg-muted/30 rounded-sm">
             <div>X: {nodeData.deploymentZone.minX} - {nodeData.deploymentZone.maxX}</div>
             <div>Y: {nodeData.deploymentZone.minY} - {nodeData.deploymentZone.maxY}</div>
           </div>
         )}
       </div>
 
       <Separator />
 
       {/* Stats */}
       <div className="space-y-1">
         <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Map Stats</Label>
         <div className="grid grid-cols-2 gap-1 text-[10px]">
           <div className="p-1.5 bg-muted/30 rounded-sm">
             <div className="text-muted-foreground">{terrainLabel}</div>
             <div className="font-bold">{nodeData.terrain?.length || 0}</div>
           </div>
           <div className="p-1.5 bg-muted/30 rounded-sm">
             <div className="text-muted-foreground">Objectives</div>
             <div className="font-bold">{nodeData.objectives?.length || 0}</div>
           </div>
         </div>
       </div>
     </div>
   );
 }