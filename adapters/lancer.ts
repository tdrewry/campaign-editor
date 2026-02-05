 // Lancer-specific adapter for the Campaign Editor
 // This maps Lancer's terrain types, mission types, and validation rules
 // to the generic Campaign Editor interfaces
 
 import { TerrainType, TerrainTile } from '@/types/game';
 import { MissionObjective, MissionType } from '@/lib/missionData';
 import { StoryCampaign, StoryMissionNode } from '@/types/storyCampaign';
 import { generateProceduralTerrain } from '@/lib/terrainTemplates';
 
 import {
   BaseTerrainType,
   BaseNodeData,
   BaseFlowNode,
   BaseCampaign,
   GridPosition,
   DeploymentZone,
   BaseObjective,
   ValidationResult,
 } from '../types/base';
 
 import {
   CampaignEditorAdapter,
   ProceduralTemplate,
   GenerationOptions,
   GenerationResult,
 } from '../types/adapter';
 
 import { createLocalStorageAdapter } from '../lib/storage';
 import { validateCampaign as baseValidateCampaign } from '../lib/validation';
 
 // Style type for procedural generation (matches terrainTemplates GenerationConfig)
 type TerrainStyle = 'urban' | 'industrial' | 'wilderness' | 'ruins' | 'mixed';
 type TerrainDensity = 'sparse' | 'moderate' | 'dense';
 
 // ============= LANCER TERRAIN TYPES =============
 
 /**
  * Lancer terrain type definitions
  */
 export const LANCER_TERRAIN_TYPES: BaseTerrainType[] = [
   {
     id: 'hard_cover',
     name: 'Hard Cover',
     color: '#4a5568',
     description: '+2 difficulty to attacks through this terrain',
     providesHardCover: true,
     movementCost: 1,
   },
   {
     id: 'soft_cover',
     name: 'Soft Cover',
     color: '#68d391',
     description: '+1 difficulty to attacks through this terrain',
     providesSoftCover: true,
     movementCost: 1,
   },
   {
     id: 'difficult',
     name: 'Difficult Terrain',
     color: '#d69e2e',
     description: 'Costs 2 movement to traverse',
     movementCost: 2,
   },
   {
     id: 'dangerous',
     name: 'Dangerous Terrain',
     color: '#e53e3e',
     description: 'Causes damage when entered',
     isDangerous: true,
     movementCost: 1,
   },
   {
     id: 'impassable',
     name: 'Impassable',
     color: '#1a202c',
     description: 'Cannot be traversed',
     isImpassable: true,
     movementCost: Infinity,
   },
 ];
 
 // ============= PROCEDURAL TEMPLATES =============
 
 /**
  * Lancer procedural terrain templates
  */
 export const LANCER_PROCEDURAL_TEMPLATES: ProceduralTemplate[] = [
   { id: 'urban', name: 'Urban', description: 'City streets and buildings' },
   { id: 'industrial', name: 'Industrial', description: 'Factories and warehouses' },
   { id: 'wilderness', name: 'Wilderness', description: 'Natural terrain with forests and rivers' },
   { id: 'ruins', name: 'Ruins', description: 'Destroyed structures and debris' },
   { id: 'mixed', name: 'Mixed', description: 'Random combination of terrain types' },
 ];
 
 // ============= TYPE MAPPING =============
 
 /**
  * Convert Lancer TerrainTile to generic format
  */
 function lancerTileToGeneric(tile: TerrainTile): import('../types/base').BaseTerrainTile<TerrainType> {
   return {
     position: tile.position,
     type: tile.type,
     name: tile.name,
     size: tile.size,
     hp: tile.hp,
     maxHp: tile.maxHp,
   };
 }
 
 /**
  * Convert generic terrain tile to Lancer format
  */
 function genericTileToLancer(tile: import('../types/base').BaseTerrainTile<TerrainType>): TerrainTile {
   return {
     position: tile.position,
     type: tile.type,
     name: tile.name,
     size: tile.size,
     hp: tile.hp,
     maxHp: tile.maxHp,
   };
 }
 
 /**
  * Convert MissionObjective to BaseObjective
  */
 function missionObjectiveToBase(obj: MissionObjective): BaseObjective {
   return {
     id: obj.id,
     type: obj.type,
     description: obj.description,
     completed: obj.completed,
     targetPosition: obj.targetPosition,
     targetCount: obj.targetCount,
     currentCount: obj.currentCount,
   };
 }
 
 // ============= LANCER ADAPTER =============
 
 /**
  * Create a Lancer-specific Campaign Editor adapter
  */
 export function createLancerAdapter(): CampaignEditorAdapter<
   TerrainType,
   BaseTerrainType,
   BaseNodeData<TerrainType>,
   BaseFlowNode<BaseNodeData<TerrainType>>,
   BaseCampaign<BaseFlowNode<BaseNodeData<TerrainType>>>
 > {
   const terrainMap = new Map(LANCER_TERRAIN_TYPES.map(t => [t.id, t]));
   
   return {
     terrainTypes: LANCER_TERRAIN_TYPES,
     
     getTerrainType(id: TerrainType) {
       return terrainMap.get(id);
     },
     
     createEmptyNode(id: string) {
       return {
         id,
         nodeData: this.createEmptyNodeData(),
         nextOnSuccess: [],
         nextOnFailure: 'retry' as const,
         prerequisites: [],
         title: 'New Mission',
         isStartNode: false,
         isEndNode: false,
       };
     },
     
     createEmptyNodeData() {
       return {
         name: 'Untitled Mission',
         description: '',
         environment: 'Unknown',
         difficulty: 'standard',
         gridWidth: 40,
         gridHeight: 40,
         terrain: [],
         deploymentZone: {
           minX: 0,
           maxX: 4,
           minY: 12,
           maxY: 28,
         },
         objectives: [],
       };
     },
     
     createEmptyCampaign() {
       const now = new Date().toISOString();
       const startNodeId = 'chapter-1';
       const startNode = this.createEmptyNode(startNodeId);
       startNode.isStartNode = true;
       startNode.title = 'Chapter 1';
       startNode.nodeData.name = 'First Mission';
       
       return {
         id: `campaign-${Date.now()}`,
         name: 'New Campaign',
         description: 'A custom campaign for Lancer',
         author: 'Unknown',
         version: '1.0.0',
         createdAt: now,
         updatedAt: now,
         nodes: [startNode],
         startNodeId,
         difficulty: 'beginner',
         estimatedNodes: 1,
         tags: [],
         isBuiltIn: false,
         isPublished: false,
       };
     },
     
     validateCampaign(campaign) {
       return baseValidateCampaign(campaign);
     },
     
     proceduralTemplates: LANCER_PROCEDURAL_TEMPLATES,
     
     generateTerrain(options: GenerationOptions): GenerationResult<TerrainType> {
       const styleMap: Record<string, TerrainStyle | undefined> = {
         urban: 'urban',
         industrial: 'industrial',
         wilderness: 'wilderness',
         ruins: 'ruins',
         mixed: 'mixed',
       };
       
       const style: TerrainStyle = styleMap[options.template] ?? 'mixed';
       const densityMap: Record<string, TerrainDensity | undefined> = {
         sparse: 'sparse',
         moderate: 'moderate',
         dense: 'dense',
       };
       const density: TerrainDensity = densityMap[options.density ?? 'moderate'] ?? 'moderate';
       
       // Use elimination as a default mission type for procedural generation
       const result = generateProceduralTerrain('elimination', {
         gridWidth: options.width,
         gridHeight: options.height,
         style,
         density,
       });
       
       return {
         terrain: result.terrain.map(lancerTileToGeneric),
         deploymentZone: result.deploymentZone,
       };
     },
     
     storage: createLocalStorageAdapter('lancer-campaigns'),
     
     gridDefaults: {
       width: 40,
       height: 40,
       cellSize: 20,
       isometric: false,
     },
     
     labels: {
       campaign: 'Campaign',
       node: 'Mission',
       terrain: 'Terrain',
       objective: 'Objective',
     },
   };
 }
 
 // ============= CONVERSION UTILITIES =============
 
 /**
  * Convert a StoryCampaign to the generic BaseCampaign format
  */
 export function storyCampaignToGeneric(
   campaign: StoryCampaign
 ): BaseCampaign<BaseFlowNode<BaseNodeData<TerrainType>>> {
   return {
     id: campaign.id,
     name: campaign.name,
     description: campaign.description,
     author: campaign.author,
     version: campaign.version,
     createdAt: campaign.createdAt,
     updatedAt: campaign.updatedAt,
     nodes: campaign.nodes.map(storyNodeToGeneric),
     startNodeId: campaign.startNodeId,
     difficulty: campaign.difficulty,
     estimatedNodes: campaign.estimatedMissions,
     tags: campaign.tags,
     coverImage: campaign.coverImage,
     isBuiltIn: campaign.isBuiltIn,
     isPublished: campaign.isPublished,
   };
 }
 
 /**
  * Convert a StoryMissionNode to the generic BaseFlowNode format
  */
 export function storyNodeToGeneric(
   node: StoryMissionNode
 ): BaseFlowNode<BaseNodeData<TerrainType>> {
   const mission = node.missionData;
   
   return {
     id: node.id,
     nodeData: {
       name: mission.name,
       description: mission.briefing,
       environment: mission.environment,
       difficulty: mission.difficulty,
       gridWidth: mission.gridWidth,
       gridHeight: mission.gridHeight,
       terrain: mission.terrain.map(lancerTileToGeneric),
       deploymentZone: mission.deploymentZone,
       objectives: mission.objectives.map(missionObjectiveToBase),
       proceduralTemplate: undefined,
     },
     nextOnSuccess: node.nextOnVictory.map(b => b.targetNodeId),
     nextOnFailure: node.nextOnDefeat === 'retry' 
       ? 'retry' 
       : node.nextOnDefeat === 'game-over' 
         ? 'end' 
         : node.nextOnDefeat.targetNodeId,
     isChoicePoint: node.isChoicePoint,
     prerequisites: node.prerequisites,
     title: node.storyTitle,
     prologue: node.storyPrologue,
     successEpilogue: node.victoryEpilogue,
     failureEpilogue: node.defeatEpilogue,
     isStartNode: node.isStartNode,
     isEndNode: node.isEndNode,
     chapter: node.chapter,
   };
 }
 
 /**
  * Convert generic BaseCampaign back to StoryCampaign
  */
 export function genericToStoryCampaign(
   campaign: BaseCampaign<BaseFlowNode<BaseNodeData<TerrainType>>>
 ): StoryCampaign {
   return {
     id: campaign.id,
     name: campaign.name,
     description: campaign.description,
     author: campaign.author,
     version: campaign.version,
     createdAt: campaign.createdAt,
     updatedAt: campaign.updatedAt,
     nodes: campaign.nodes.map(genericToStoryNode),
     startNodeId: campaign.startNodeId,
     rosterConfig: {
       minPilots: 1,
       maxPilots: 4,
       startingLicenseLevel: 0,
       startingCredits: 2000,
       startingSalvage: 100,
       startingMorale: 0,
       startingRepairCharges: 4,
     },
     difficulty: (campaign.difficulty as 'beginner' | 'intermediate' | 'advanced' | 'expert') ?? 'beginner',
     estimatedMissions: campaign.estimatedNodes ?? campaign.nodes.length,
     tags: campaign.tags ?? [],
     coverImage: campaign.coverImage,
     isBuiltIn: campaign.isBuiltIn,
     isPublished: campaign.isPublished,
   };
 }
 
 /**
  * Convert generic BaseFlowNode back to StoryMissionNode
  */
 export function genericToStoryNode(
   node: BaseFlowNode<BaseNodeData<TerrainType>>
 ): StoryMissionNode {
   const data = node.nodeData;
   
   return {
     id: node.id,
     missionData: {
       name: data.name,
       type: 'elimination' as MissionType,
       briefing: data.description ?? '',
       environment: data.environment ?? 'Unknown',
       difficulty: (data.difficulty as 'easy' | 'standard' | 'hard' | 'extreme') ?? 'standard',
       objectives: data.objectives.map(obj => ({
         id: obj.id,
         type: obj.type,
         description: obj.description,
         completed: obj.completed,
         targetPosition: obj.targetPosition,
         targetCount: obj.targetCount,
         currentCount: obj.currentCount,
       })),
       terrain: data.terrain.map(genericTileToLancer),
       gridWidth: data.gridWidth,
       gridHeight: data.gridHeight,
       deploymentZone: data.deploymentZone,
       enemyCount: { grunts: 2, elites: 0, ultras: 0 },
       rewards: { reserves: 1, repairs: 1, morale: 1 },
       isStoryMission: true,
     },
     nextOnVictory: node.nextOnSuccess.map(id => ({ targetNodeId: id })),
     nextOnDefeat: node.nextOnFailure === 'retry' 
       ? 'retry' 
       : node.nextOnFailure === 'end' 
         ? 'game-over' 
         : { targetNodeId: node.nextOnFailure },
     isChoicePoint: node.isChoicePoint,
     prerequisites: node.prerequisites,
     storyTitle: node.title ?? data.name,
     storyPrologue: node.prologue,
     victoryEpilogue: node.successEpilogue,
     defeatEpilogue: node.failureEpilogue,
     isStartNode: node.isStartNode,
     isEndNode: node.isEndNode,
     chapter: node.chapter,
   };
 }