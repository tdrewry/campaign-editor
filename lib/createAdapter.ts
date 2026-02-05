 /**
  * @module campaign-editor/lib/createAdapter
  * @description Factory function for creating Campaign Editor adapters.
  * This provides a simplified API for creating adapters without implementing
  * the full CampaignEditorAdapter interface manually.
  */
 
 import {
   BaseCampaign,
   BaseFlowNode,
   BaseNodeData,
   BaseTerrainType,
   DEFAULT_GRID_CONFIG,
   GridConfig,
   ValidationResult,
 } from '../types/base';
 
 import {
   CampaignEditorAdapter,
   CreateAdapterOptions,
   GenerationOptions,
   GenerationResult,
   StorageAdapter,
 } from '../types/adapter';
 
 import { validateCampaign } from './validation';
 
 /**
  * Creates a Campaign Editor adapter with the given configuration.
  * This is the recommended way to create adapters for most use cases.
  * 
  * The factory handles:
  * - Building terrain type lookup maps
  * - Creating default node and campaign factories
  * - Wiring up validation with optional custom rules
  * - Applying grid defaults and theme settings
  * 
  * @template TTerrainId - String union of terrain type IDs
  * @template TTerrain - Terrain type extending BaseTerrainType
  * @template TNodeData - Node data type extending BaseNodeData
  * @template TNode - Flow node type extending BaseFlowNode
  * @template TCampaign - Campaign type extending BaseCampaign
  * 
  * @param options - Configuration options for the adapter
  * @returns A fully configured CampaignEditorAdapter
  * 
  * @example
  * ```ts
  * // Basic adapter with just terrain types
  * const adapter = createAdapter({
  *   terrainTypes: [
  *     { id: 'forest', name: 'Forest', color: '#228B22', movementCost: 2 },
  *     { id: 'water', name: 'Water', color: '#1E90FF', isImpassable: true },
  *   ],
  * });
  * 
  * // Full-featured adapter
  * const advancedAdapter = createAdapter({
  *   terrainTypes: MY_TERRAIN_TYPES,
  *   gridDefaults: { width: 30, height: 30 },
  *   proceduralTemplates: MY_TEMPLATES,
  *   generateTerrain: (options) => myGenerator(options),
  *   storage: myStorageAdapter,
  *   theme: { accentColor: '#0EA5E9' },
  *   labels: { campaign: 'Adventure', node: 'Quest' },
  *   customValidation: (campaign) => ({
  *     isValid: campaign.nodes.length >= 3,
  *     errors: [],
  *     warnings: campaign.nodes.length < 3 
  *       ? [{ type: 'custom', message: 'Need at least 3 quests' }]
  *       : [],
  *   }),
  * });
  * ```
  */
 export function createAdapter<
   TTerrainId extends string = string,
   TTerrain extends BaseTerrainType = BaseTerrainType,
   TNodeData extends BaseNodeData<TTerrainId> = BaseNodeData<TTerrainId>,
   TNode extends BaseFlowNode<TNodeData> = BaseFlowNode<TNodeData>,
   TCampaign extends BaseCampaign<TNode> = BaseCampaign<TNode>
 >(
   options: CreateAdapterOptions<TTerrainId, TTerrain, TNodeData, TNode, TCampaign>
 ): CampaignEditorAdapter<TTerrainId, TTerrain, TNodeData, TNode, TCampaign> {
   const {
     terrainTypes,
     gridDefaults = DEFAULT_GRID_CONFIG,
     nodeTemplate = {},
     campaignTemplate = {},
     proceduralTemplates,
     generateTerrain,
     storage,
     theme,
     labels,
     customValidation,
   } = options;
   
   // Build terrain lookup map
   const terrainMap = new Map<string, TTerrain>(
     terrainTypes.map(t => [t.id, t])
   );
   
   return {
     terrainTypes,
     
     getTerrainType(id: TTerrainId): TTerrain | undefined {
       return terrainMap.get(id);
     },
     
     createEmptyNode(id: string): TNode {
       const nodeData = this.createEmptyNodeData();
       
       return {
         id,
         nodeData,
         nextOnSuccess: [],
         nextOnFailure: 'retry',
         prerequisites: [],
         title: 'New Node',
         isStartNode: false,
         isEndNode: false,
       } as TNode;
     },
     
     createEmptyNodeData(): TNodeData {
       return {
         name: 'Untitled',
         gridWidth: gridDefaults.width ?? 40,
         gridHeight: gridDefaults.height ?? 40,
         terrain: [],
         deploymentZone: {
           minX: 0,
           maxX: 4,
           minY: Math.floor((gridDefaults.height ?? 40) / 2) - 8,
           maxY: Math.floor((gridDefaults.height ?? 40) / 2) + 8,
         },
         objectives: [],
         ...nodeTemplate,
       } as TNodeData;
     },
     
     createEmptyCampaign(): TCampaign {
       const now = new Date().toISOString();
       const startNodeId = 'start-node';
       const startNode = this.createEmptyNode(startNodeId);
       startNode.isStartNode = true;
       startNode.title = 'Chapter 1';
       
       return {
         id: `campaign-${Date.now()}`,
         name: 'Untitled Campaign',
         description: '',
         author: 'Unknown',
         version: '1.0.0',
         createdAt: now,
         updatedAt: now,
         nodes: [startNode],
         startNodeId,
         difficulty: 'medium',
         estimatedNodes: 1,
         tags: [],
         isBuiltIn: false,
         isPublished: false,
         ...campaignTemplate,
       } as TCampaign;
     },
     
     validateCampaign(campaign: TCampaign): ValidationResult {
       // Run base validation
       const baseResult = validateCampaign(campaign);
       
       // If custom validation provided, merge results
       if (customValidation) {
         const customResult = customValidation(campaign);
         return {
           isValid: baseResult.isValid && customResult.isValid,
           errors: [...baseResult.errors, ...customResult.errors],
           warnings: [...baseResult.warnings, ...customResult.warnings],
         };
       }
       
       return baseResult;
     },
     
     proceduralTemplates,
     generateTerrain,
     storage,
     gridDefaults,
     theme,
     labels,
   };
 }