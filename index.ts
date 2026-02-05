 /**
  * @module campaign-editor
  * @description Campaign Editor Module - Public API
  * 
  * A reusable, game-agnostic campaign/level editor for grid-based games.
  * This module provides visual tools for creating interconnected missions,
  * painting terrain, placing objectives, and managing campaign flow.
  * 
  * ## Features
  * 
  * - **Visual Node Graph**: Create branching campaign structures with success/failure paths
  * - **Terrain Painter**: Click-and-drag terrain placement with configurable brush sizes
  * - **Isometric & Top-Down Views**: Toggle between projection modes
  * - **Objective Placement**: Mark primary, secondary, and bonus objectives on maps
  * - **Procedural Generation**: Optional terrain generation via adapter
  * - **Import/Export**: JSON-based campaign serialization
  * - **Pluggable Storage**: localStorage, IndexedDB, or custom backends
  * 
  * ## Architecture
  * 
  * The module uses an **Adapter Pattern** to decouple UI components from game-specific
  * data structures. You provide terrain types, node templates, and validation logic;
  * the editor handles the UI.
  * 
  * ## Quick Start
  * 
  * ### 1. Define Your Terrain Types
  * 
  * ```typescript
  * const MY_TERRAIN_TYPES: BaseTerrainType[] = [
  *   { id: 'grass', name: 'Grass', color: '#90EE90' },
  *   { id: 'forest', name: 'Forest', color: '#228B22', movementCost: 2 },
  *   { id: 'water', name: 'Water', color: '#1E90FF', isImpassable: true },
  * ];
  * ```
  * 
  * ### 2. Create an Adapter
  * 
  * ```typescript
  * import { createAdapter } from '@/lib/campaign-editor';
  * 
  * const myAdapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   gridDefaults: { width: 30, height: 30, cellSize: 20 },
  *   labels: { campaign: 'Adventure', node: 'Level' },
  * });
  * ```
  * 
  * ### 3. Use the Generic Components
  * 
  * ```tsx
  * <GenericFlowCanvas nodes={campaign.nodes} adapter={myAdapter} ... />
  * <GenericEditorCanvas nodeData={node.nodeData} adapter={myAdapter} ... />
  * <GenericMapToolPalette adapter={myAdapter} activeTool={tool} ... />
  * ```
  * 
  * ## Advanced Usage
  * 
  * ### Custom Storage Backend
  * 
  * ```typescript
  * const cloudStorage: StorageAdapter = {
  *   async save(campaign) { 
  *     await fetch('/api/campaigns', { method: 'POST', body: JSON.stringify(campaign) }); 
  *   },
  *   async load(id) { 
  *     return (await fetch(`/api/campaigns/${id}`)).json(); 
  *   },
  *   async loadAll() { 
  *     return (await fetch('/api/campaigns')).json(); 
  *   },
  *   async delete(id) { 
  *     await fetch(`/api/campaigns/${id}`, { method: 'DELETE' }); 
  *     return true; 
  *   },
  *   async export(campaign) { 
  *     return JSON.stringify(campaign, null, 2); 
  *   },
  *   async import(data) { 
  *     return JSON.parse(data); 
  *   },
  * };
  * ```
  * 
  * ### Procedural Terrain Generation
  * 
  * ```typescript
  * const adapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   proceduralTemplates: [
  *     { id: 'forest-clearing', name: 'Forest Clearing', description: 'Open area surrounded by trees' },
  *   ],
  *   generateTerrain: (options) => ({
  *     terrain: [...],
  *     deploymentZone: { minX: 0, maxX: 4, minY: 10, maxY: 20 },
  *   }),
  * });
  * ```
  * 
  * ### Custom Validation
  * 
  * ```typescript
  * const adapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   customValidation: (campaign) => ({
  *     isValid: campaign.nodes.length >= 3,
  *     errors: [],
  *     warnings: campaign.nodes.length < 3 
  *       ? [{ type: 'custom', message: 'Too few levels' }] 
  *       : [],
  *   }),
  * });
  * ```
  * 
  * ## Lancer RPG Integration Example
  * 
  * ```typescript
  * import { 
  *   createLancerAdapter, 
  *   storyCampaignToGeneric, 
  *   genericToStoryCampaign 
  * } from '@/lib/campaign-editor/adapters/lancer';
  * 
  * const lancerAdapter = createLancerAdapter();
  * const genericCampaign = storyCampaignToGeneric(myStoryCampaign);
  * // ... edit with generic components ...
  * const updatedStoryCampaign = genericToStoryCampaign(genericCampaign);
  * ```
  * 
  * ## Type Reference
  * 
  * | Type | Description |
  * |------|-------------|
  * | `BaseTerrainType` | Terrain definition (id, name, color, movement cost, cover) |
  * | `BaseTerrainTile` | Placed terrain instance on the grid |
  * | `BaseNodeData` | Map data for a single node (terrain, objectives, deployment) |
  * | `BaseFlowNode` | Node in the campaign graph with connections |
  * | `BaseCampaign` | Complete campaign with nodes and metadata |
  * | `CampaignEditorAdapter` | Main adapter interface for customization |
  * | `StorageAdapter` | Interface for campaign persistence |
  * | `EditorTool` | Current tool state (paint, erase, select, etc.) |
  * | `ValidationResult` | Campaign validation errors and warnings |
  * 
  * @packageDocumentation
  */
 
 /**
  * @category Types
  * Core type definitions for campaigns, nodes, terrain, and validation.
  */
 export * from './types';
 
 /**
  * @category Utilities
  * Utility functions for creating adapters, storage, and validation.
  */
 export * from './lib';
 
 /**
  * @category Components
  * React components for building campaign editors.
  */
 export * from './components';
 
 /**
  * @category Hooks
  * React hooks for adapter context and creation.
  */
 export * from './hooks';
 
 /**
  * @category Adapters
  * Pre-built adapters for different game types (Lancer, Fantasy, Sci-Fi).
  */
 export * from './adapters';