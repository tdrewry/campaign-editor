 # @tdrewry/campaign-editor
 
 A reusable, game-agnostic campaign/level editor for grid-based games built with React and TypeScript.
 
 ## Features
 
 - **Visual Node Graph** — Create branching campaign structures with success/failure paths
 - **Terrain Painter** — Click-and-drag terrain placement with configurable brush sizes
 - **Isometric & Top-Down Views** — Toggle between projection modes
 - **Objective Placement** — Mark primary, secondary, and bonus objectives on maps
 - **Procedural Generation** — Optional terrain generation via adapter
 - **Import/Export** — JSON-based campaign serialization
 - **Pluggable Storage** — localStorage, IndexedDB, or custom backends
 - **Adapter Pattern** — Easily customize for any game genre
 
 ## Installation
 
 ```bash
 npm install @tdrewry/campaign-editor
 # or
 pnpm add @tdrewry/campaign-editor
 # or
 yarn add @tdrewry/campaign-editor
 ```
 
 ### Peer Dependencies
 
 Make sure you have these installed in your project:
 
 ```bash
 npm install react react-dom tailwindcss class-variance-authority clsx tailwind-merge lucide-react
 ```
 
 ## Quick Start
 
 ### 1. Define Your Terrain Types
 
 ```typescript
 import type { BaseTerrainType } from '@tdrewry/campaign-editor';
 
 const MY_TERRAIN_TYPES: BaseTerrainType[] = [
   { id: 'grass', name: 'Grass', color: '#90EE90' },
   { id: 'forest', name: 'Forest', color: '#228B22', movementCost: 2 },
   { id: 'water', name: 'Water', color: '#1E90FF', isImpassable: true },
   { id: 'mountain', name: 'Mountain', color: '#808080', provideCover: 'hard' },
 ];
 ```
 
 ### 2. Create an Adapter
 
 ```typescript
 import { createAdapter } from '@tdrewry/campaign-editor';
 
 const myAdapter = createAdapter({
   terrainTypes: MY_TERRAIN_TYPES,
   gridDefaults: { width: 30, height: 30, cellSize: 20 },
   labels: { 
     campaign: 'Adventure', 
     node: 'Level',
     terrain: 'Tile Type',
   },
 });
 ```
 
 ### 3. Use the Generic Components
 
 ```tsx
 import { 
   GenericFlowCanvas, 
   GenericEditorCanvas, 
   GenericMapToolPalette 
 } from '@tdrewry/campaign-editor/components';
 
 function MyCampaignEditor({ campaign, adapter }) {
   return (
     <div>
       <GenericFlowCanvas 
         nodes={campaign.nodes} 
         adapter={adapter}
         onNodeSelect={handleNodeSelect}
       />
       <GenericEditorCanvas 
         nodeData={selectedNode.nodeData} 
         adapter={adapter}
         onTerrainChange={handleTerrainChange}
       />
       <GenericMapToolPalette 
         adapter={adapter} 
         activeTool={currentTool}
         onToolChange={setCurrentTool}
       />
     </div>
   );
 }
 ```
 
 ## Pre-built Adapters
 
 The package includes example adapters for different game genres:
 
 ```typescript
 import { 
   createLancerAdapter,      // Mech combat (Lancer RPG)
   createFantasyDungeonAdapter,  // Fantasy dungeon crawler
   createSciFiStationAdapter,    // Sci-fi space station
 } from '@tdrewry/campaign-editor/adapters';
 
 // Use a pre-built adapter
 const lancerAdapter = createLancerAdapter();
 const fantasyAdapter = createFantasyDungeonAdapter();
 const scifiAdapter = createSciFiStationAdapter();
 ```
 
 ## Custom Storage Backend
 
 ```typescript
 import type { StorageAdapter } from '@tdrewry/campaign-editor';
 
 const cloudStorage: StorageAdapter = {
   async save(campaign) { 
     await fetch('/api/campaigns', { 
       method: 'POST', 
       body: JSON.stringify(campaign) 
     }); 
   },
   async load(id) { 
     return (await fetch(`/api/campaigns/${id}`)).json(); 
   },
   async loadAll() { 
     return (await fetch('/api/campaigns')).json(); 
   },
   async delete(id) { 
     await fetch(`/api/campaigns/${id}`, { method: 'DELETE' }); 
     return true; 
   },
   async export(campaign) { 
     return JSON.stringify(campaign, null, 2); 
   },
   async import(data) { 
     return JSON.parse(data); 
   },
 };
 ```
 
 ## Procedural Terrain Generation
 
 ```typescript
 import { createAdapter, generateGenericTerrain } from '@tdrewry/campaign-editor';
 
 const adapter = createAdapter({
   terrainTypes: MY_TERRAIN_TYPES,
   proceduralTemplates: [
     { id: 'forest-clearing', name: 'Forest Clearing', description: 'Open area surrounded by trees' },
     { id: 'river-crossing', name: 'River Crossing', description: 'Bridge over flowing water' },
   ],
   generateTerrain: (options) => generateGenericTerrain({
     width: options.width,
     height: options.height,
     terrainTypes: MY_TERRAIN_TYPES,
     density: 'medium',
     style: 'organic',
   }),
 });
 ```
 
 ## Type Reference
 
 | Type | Description |
 |------|-------------|
 | `BaseTerrainType` | Terrain definition (id, name, color, movement cost, cover) |
 | `BaseTerrainTile` | Placed terrain instance on the grid |
 | `BaseNodeData` | Map data for a single node (terrain, objectives, deployment) |
 | `BaseFlowNode` | Node in the campaign graph with connections |
 | `BaseCampaign` | Complete campaign with nodes and metadata |
 | `CampaignEditorAdapter` | Main adapter interface for customization |
 | `StorageAdapter` | Interface for campaign persistence |
 | `EditorTool` | Current tool state (paint, erase, select, etc.) |
 | `ValidationResult` | Campaign validation errors and warnings |
 
 ## API Reference
 
 ### `createAdapter(options)`
 
 Creates a campaign editor adapter with your game-specific configuration.
 
 ```typescript
 interface AdapterOptions<TTerrainId extends string> {
   terrainTypes: BaseTerrainType<TTerrainId>[];
   gridDefaults?: { width: number; height: number; cellSize: number };
   labels?: { campaign?: string; node?: string; terrain?: string };
   proceduralTemplates?: ProceduralTemplate[];
   generateTerrain?: (options: GenerationOptions) => ProceduralResult;
   customValidation?: (campaign: BaseCampaign) => ValidationResult;
 }
 ```
 
 ### `createCampaignManager(storage)`
 
 Creates a campaign CRUD manager with pluggable storage.
 
 ```typescript
 const manager = createCampaignManager(createLocalStorageAdapter('my-app'));
 await manager.save(campaign);
 const campaigns = await manager.loadAll();
 ```
 
 ### `validateCampaign(campaign)`
 
 Validates campaign graph connectivity and structure.
 
 ```typescript
 const result = validateCampaign(campaign);
 if (!result.isValid) {
   console.error(result.errors);
 }
 ```
 
 ## License
 
 MIT © tdrewry