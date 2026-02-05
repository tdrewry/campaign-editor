 /**
  * @module campaign-editor/types/adapter
  * @description Adapter interfaces for customizing the Campaign Editor to different projects.
  * The adapter pattern allows the editor to work with any game's data structures
  * by providing conversion and factory functions.
  * 
  * @example
  * ```typescript
  * import { CampaignEditorAdapter, createAdapter } from '@/lib/campaign-editor';
  * 
  * const myAdapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   gridDefaults: { width: 30, height: 30 },
  * });
  * ```
  */
 
 import {
   BaseCampaign,
   BaseFlowNode,
   BaseNodeData,
   BaseTerrainType,
   BaseTerrainTile,
   BaseObjective,
   DeploymentZone,
   GridConfig,
   ValidationResult,
 } from './base';
 
 // ============= TERRAIN ADAPTER =============
 
 /**
  * Configuration for terrain types available in the editor.
  * Controls which terrain types appear in the palette and how they render.
  * 
  * @template T - Terrain type extending BaseTerrainType
  * 
  * @property types - Array of available terrain type definitions
  * @property getDefaultType - Optional function returning the ID of the default/empty terrain
  * @property renderTile - Optional custom renderer for terrain tiles
  */
 export interface TerrainConfig<T extends BaseTerrainType = BaseTerrainType> {
   /** Available terrain types for painting */
   types: T[];
   
   /** Get the ID of the "default" or "empty" terrain (if any) */
   getDefaultType?: () => string;
   
   /** Custom terrain tile renderer (optional, uses default if not provided) */
   renderTile?: (tile: BaseTerrainTile, terrainType: T) => React.ReactNode;
 }
 
 // ============= PROCEDURAL GENERATION =============
 
 /**
  * Options passed to the procedural terrain generator.
  * 
  * @property template - ID of the generation template to use
  * @property width - Grid width for generation
  * @property height - Grid height for generation
  * @property density - Feature density ('sparse', 'moderate', 'dense')
  * @property seed - Optional random seed for reproducible generation
  * 
  * @example
  * ```typescript
  * const options: GenerationOptions = {
  *   template: 'urban',
  *   width: 40,
  *   height: 40,
  *   density: 'moderate',
  *   seed: 12345,
  * };
  * ```
  */
 export interface GenerationOptions {
   template: string;
   width: number;
   height: number;
   density?: 'sparse' | 'moderate' | 'dense';
   seed?: number;
 }
 
 /**
  * Result returned by the procedural terrain generator.
  * 
  * @template T - String union of terrain type IDs
  * 
  * @property terrain - Generated terrain tiles
  * @property deploymentZone - Generated deployment area
  * @property objectives - Optionally generated objectives
  */
 export interface GenerationResult<T extends string = string> {
   terrain: BaseTerrainTile<T>[];
   deploymentZone: DeploymentZone;
   objectives?: BaseObjective[];
 }
 
 /**
  * Definition of a procedural generation template.
  * Templates define styles or themes for terrain generation.
  * 
  * @property id - Unique identifier for this template
  * @property name - Display name in the UI
  * @property description - Tooltip description
  * @property icon - Optional icon for the template selector
  * 
  * @example
  * ```typescript
  * const template: ProceduralTemplate = {
  *   id: 'urban-ruins',
  *   name: 'Urban Ruins',
  *   description: 'Destroyed city blocks with rubble and cover',
  * };
  * ```
  */
 export interface ProceduralTemplate {
   id: string;
   name: string;
   description: string;
   icon?: React.ReactNode;
 }
 
 // ============= STORAGE ADAPTER =============
 
 /**
  * Storage adapter interface for persisting campaigns.
  * Implement this interface to use localStorage, IndexedDB, remote API, etc.
  * 
  * @template C - Campaign type extending BaseCampaign
  * 
  * @example
  * ```typescript
  * const cloudStorage: StorageAdapter<MyCampaign> = {
  *   async save(campaign) {
  *     await fetch('/api/campaigns', {
  *       method: 'POST',
  *       body: JSON.stringify(campaign),
  *     });
  *   },
  *   async load(id) {
  *     const res = await fetch(`/api/campaigns/${id}`);
  *     return res.ok ? res.json() : null;
  *   },
  *   async loadAll() {
  *     const res = await fetch('/api/campaigns');
  *     return res.json();
  *   },
  *   async delete(id) {
  *     const res = await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
  *     return res.ok;
  *   },
  *   async export(campaign) {
  *     return JSON.stringify(campaign, null, 2);
  *   },
  *   async import(data) {
  *     return JSON.parse(data);
  *   },
  * };
  * ```
  */
 export interface StorageAdapter<C extends BaseCampaign = BaseCampaign> {
   /**
    * Save a campaign (create or update).
    * @param campaign - The campaign to save
    */
   save(campaign: C): Promise<void>;
   
   /**
    * Load a campaign by its unique ID.
    * @param campaignId - The ID of the campaign to load
    * @returns The campaign if found, null otherwise
    */
   load(campaignId: string): Promise<C | null>;
   
   /**
    * Load all available campaigns.
    * @returns Array of all campaigns
    */
   loadAll(): Promise<C[]>;
   
   /**
    * Delete a campaign by ID.
    * @param campaignId - The ID of the campaign to delete
    * @returns True if deleted, false if not found or protected
    */
   delete(campaignId: string): Promise<boolean>;
   
   /**
    * Export a campaign to a transferable string format (usually JSON).
    * @param campaign - The campaign to export
    * @returns Serialized campaign data
    */
   export(campaign: C): Promise<string>;
   
   /**
    * Import a campaign from a serialized string.
    * @param data - Serialized campaign data
    * @returns Parsed campaign object
    * @throws Error if data is invalid
    */
   import(data: string): Promise<C>;
 }
 
 // ============= EDITOR THEME =============
 
 /**
  * Theme configuration for customizing editor UI appearance.
  * All color values should be valid CSS color strings.
  * 
  * @property accentColor - Primary accent color for highlights
  * @property gridColor - Color for grid lines
  * @property deploymentZoneColor - Color for deployment zone overlay
  * @property objectiveColors - Colors for objective markers by type
  * @property flowCanvasColors - Colors for the flow graph editor
  * 
  * @example
  * ```typescript
  * const theme: EditorTheme = {
  *   accentColor: '#0EA5E9',
  *   gridColor: 'rgba(255, 255, 255, 0.1)',
  *   objectiveColors: {
  *     primary: '#3B82F6',
  *     secondary: '#A855F7',
  *     bonus: '#F59E0B',
  *   },
  * };
  * ```
  */
 export interface EditorTheme {
   /** Primary accent color (CSS color value) */
   accentColor?: string;
   
   /** Grid line color */
   gridColor?: string;
   
   /** Deployment zone color */
   deploymentZoneColor?: string;
   
   /** Objective marker colors by type */
   objectiveColors?: {
     primary?: string;
     secondary?: string;
     bonus?: string;
   };
   
   /** Flow canvas colors */
   flowCanvasColors?: {
     nodeBorder?: string;
     nodeBackground?: string;
     connectionLine?: string;
     startNode?: string;
     endNode?: string;
   };
 }
 
 // ============= MAIN ADAPTER =============
 
 /**
  * Main adapter interface for the Campaign Editor.
  * Projects implement this to customize the editor for their specific game.
  * Use the `createAdapter` factory function for easier implementation.
  * 
  * @template TTerrainId - String union of terrain type IDs (e.g., 'forest' | 'water')
  * @template TTerrain - Terrain type definition extending BaseTerrainType
  * @template TNode - Flow node type extending BaseFlowNode
  * @template TCampaign - Campaign type extending BaseCampaign
  * 
  * @example
  * ```typescript
  * // Using the createAdapter factory (recommended)
  * const adapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   gridDefaults: { width: 30, height: 30 },
  *   labels: { campaign: 'Adventure', node: 'Quest' },
  * });
  * 
  * // Or implement directly for full control
  * const customAdapter: CampaignEditorAdapter = {
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   getTerrainType: (id) => MY_TERRAIN_TYPES.find(t => t.id === id),
  *   createEmptyNode: (id) => ({ ... }),
  *   createEmptyNodeData: () => ({ ... }),
  *   createEmptyCampaign: () => ({ ... }),
  *   validateCampaign: (campaign) => ({ ... }),
  * };
  * ```
  */
 export interface CampaignEditorAdapter<
   TTerrainId extends string = string,
   TTerrain extends BaseTerrainType = BaseTerrainType,
   TNodeData extends BaseNodeData<TTerrainId> = BaseNodeData<TTerrainId>,
   TNode extends BaseFlowNode<TNodeData> = BaseFlowNode<TNodeData>,
   TCampaign extends BaseCampaign<TNode> = BaseCampaign<TNode>
 > {
   // ---- Terrain Configuration ----
   
    /**
     * Array of terrain types available in the map editor palette.
     */
   terrainTypes: TTerrain[];
   
    /**
     * Look up a terrain type definition by its ID.
     * @param id - Terrain type ID to look up
     * @returns The terrain definition or undefined if not found
     */
   getTerrainType(id: TTerrainId): TTerrain | undefined;
   
   // ---- Node Factory ----
   
    /**
     * Create a new empty flow node with default values.
     * @param id - Unique ID for the new node
     * @returns A new flow node ready for editing
     */
   createEmptyNode(id: string): TNode;
   
    /**
     * Create empty node data (map data) with default values.
     * @returns New node data with empty terrain and default deployment zone
     */
   createEmptyNodeData(): TNodeData;
   
   // ---- Campaign Factory ----
   
    /**
     * Create a new empty campaign with a single start node.
     * @returns A new campaign ready for editing
     */
   createEmptyCampaign(): TCampaign;
   
   // ---- Validation ----
   
    /**
     * Validate a campaign's structural integrity.
     * Checks for orphaned nodes, invalid connections, circular dependencies, etc.
     * @param campaign - The campaign to validate
     * @returns Validation result with errors and warnings
     */
   validateCampaign(campaign: TCampaign): ValidationResult;
   
   // ---- Procedural Generation (Optional) ----
   
    /**
     * Optional array of procedural generation templates.
     * If provided, the map editor will show generation controls.
     */
   proceduralTemplates?: ProceduralTemplate[];
   
    /**
     * Optional function to generate terrain procedurally.
     * @param options - Generation options (template, size, density)
     * @returns Generated terrain, deployment zone, and optionally objectives
     */
   generateTerrain?: (options: GenerationOptions) => GenerationResult<TTerrainId>;
   
   // ---- Storage (Optional) ----
   
    /**
     * Optional storage adapter for campaign persistence.
     * If not provided, campaigns are not automatically saved.
     */
   storage?: StorageAdapter<TCampaign>;
   
   // ---- Grid Configuration ----
   
    /**
     * Default grid configuration for new maps.
     */
   gridDefaults?: GridConfig;
   
   // ---- Theme (Optional) ----
   
    /**
     * Optional custom theme for editor UI styling.
     */
   theme?: EditorTheme;
   
   // ---- Labels (Optional) ----
   
    /**
     * Custom labels for game-specific terminology.
     * Allows adapting the UI language to match your game.
     * 
     * @example
     * ```typescript
     * labels: {
     *   campaign: 'Operation',  // "New Operation" instead of "New Campaign"
     *   node: 'Mission',        // "Add Mission" instead of "Add Node"
     *   terrain: 'Environment', // "Environment Palette"
     *   objective: 'Target',    // "Add Target"
     * }
     * ```
     */
   labels?: {
     campaign?: string;      // e.g., "Campaign", "Adventure", "Story"
     node?: string;          // e.g., "Mission", "Level", "Scene"
     terrain?: string;       // e.g., "Terrain", "Tile", "Environment"
     objective?: string;     // e.g., "Objective", "Goal", "Target"
   };
 }
 
 // ============= ADAPTER FACTORY =============
 
 /**
  * Options for creating an adapter using the `createAdapter` factory function.
  * Provides a simpler API than implementing CampaignEditorAdapter directly.
  * 
  * @template TTerrainId - String union of terrain type IDs
  * @template TTerrain - Terrain type extending BaseTerrainType
  * @template TNodeData - Node data type extending BaseNodeData
  * @template TNode - Flow node type extending BaseFlowNode
  * @template TCampaign - Campaign type extending BaseCampaign
  * 
  * @example
  * ```typescript
  * const options: CreateAdapterOptions = {
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   gridDefaults: { width: 30, height: 30 },
  *   proceduralTemplates: MY_TEMPLATES,
  *   generateTerrain: myGenerator,
  *   labels: { campaign: 'Adventure' },
  * };
  * ```
  */
 export interface CreateAdapterOptions<
   TTerrainId extends string = string,
   TTerrain extends BaseTerrainType = BaseTerrainType,
   TNodeData extends BaseNodeData<TTerrainId> = BaseNodeData<TTerrainId>,
   TNode extends BaseFlowNode<TNodeData> = BaseFlowNode<TNodeData>,
   TCampaign extends BaseCampaign<TNode> = BaseCampaign<TNode>
 > {
   terrainTypes: TTerrain[];
   gridDefaults?: GridConfig;
   nodeTemplate?: Partial<TNodeData>;
   campaignTemplate?: Partial<TCampaign>;
   proceduralTemplates?: ProceduralTemplate[];
   generateTerrain?: (options: GenerationOptions) => GenerationResult<TTerrainId>;
   storage?: StorageAdapter<TCampaign>;
   theme?: EditorTheme;
   labels?: CampaignEditorAdapter['labels'];
   customValidation?: (campaign: TCampaign) => ValidationResult;
 }