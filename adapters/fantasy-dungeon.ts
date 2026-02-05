 // Fantasy Dungeon Crawler Adapter
 // 
 // Example adapter demonstrating the campaign editor's reusability
 // for a fantasy RPG dungeon crawler game.
 //
 // Usage:
 //   import { createFantasyDungeonAdapter } from '@/lib/campaign-editor/adapters/fantasy-dungeon';
 //   const adapter = createFantasyDungeonAdapter();
 //   <GenericEditorCanvas adapter={adapter} ... />
 
 import { createAdapter } from '../lib/createAdapter';
 import { createLocalStorageAdapter } from '../lib/storage';
 import {
   BaseTerrainType,
   BaseTerrainTile,
   BaseNodeData,
   BaseFlowNode,
   BaseCampaign,
   DeploymentZone,
   BaseObjective,
 } from '../types/base';
 import {
   CampaignEditorAdapter,
   ProceduralTemplate,
   GenerationOptions,
   GenerationResult,
 } from '../types/adapter';
 
 // ============= TERRAIN TYPES =============
 
 /**
  * Fantasy dungeon terrain type IDs
  */
 export type FantasyTerrainId =
   | 'stone_floor'
   | 'stone_wall'
   | 'wooden_floor'
   | 'water'
   | 'lava'
   | 'pit'
   | 'rubble'
   | 'vegetation'
   | 'ice'
   | 'magic_circle';
 
 /**
  * Fantasy terrain definitions with RPG-appropriate properties
  */
 export const FANTASY_TERRAIN_TYPES: BaseTerrainType[] = [
   {
     id: 'stone_floor',
     name: 'Stone Floor',
     color: '#6B7280',
     movementCost: 1,
     description: 'Standard dungeon flooring',
   },
   {
     id: 'stone_wall',
     name: 'Stone Wall',
     color: '#374151',
     isImpassable: true,
     providesHardCover: true,
     description: 'Solid stone wall blocking movement and line of sight',
   },
   {
     id: 'wooden_floor',
     name: 'Wooden Floor',
     color: '#92400E',
     movementCost: 1,
     description: 'Creaky wooden planks',
   },
   {
     id: 'water',
     name: 'Shallow Water',
     color: '#3B82F6',
     movementCost: 2,
     providesSoftCover: true,
     description: 'Knee-deep water slowing movement',
   },
   {
     id: 'lava',
     name: 'Lava',
     color: '#DC2626',
     isDangerous: true,
     movementCost: 1,
     description: 'Molten rock dealing fire damage',
   },
   {
     id: 'pit',
     name: 'Pit',
     color: '#1F2937',
     isImpassable: true,
     description: 'Deep pit requiring flight or jumping to cross',
   },
   {
     id: 'rubble',
     name: 'Rubble',
     color: '#9CA3AF',
     movementCost: 2,
     providesSoftCover: true,
     description: 'Collapsed stones providing partial cover',
   },
   {
     id: 'vegetation',
     name: 'Undergrowth',
     color: '#22C55E',
     movementCost: 2,
     providesSoftCover: true,
     description: 'Dense plants obscuring vision',
   },
   {
     id: 'ice',
     name: 'Ice',
     color: '#BAE6FD',
     movementCost: 1,
     isDangerous: true,
     description: 'Slippery surface - risk of falling prone',
   },
   {
     id: 'magic_circle',
     name: 'Magic Circle',
     color: '#A855F7',
     movementCost: 1,
     description: 'Arcane markings with magical effects',
   },
 ];
 
 // ============= PROCEDURAL TEMPLATES =============
 
 /**
  * Dungeon generation templates
  */
 export const FANTASY_PROCEDURAL_TEMPLATES: ProceduralTemplate[] = [
   {
     id: 'dungeon-rooms',
     name: 'Classic Dungeon',
     description: 'Interconnected stone rooms with corridors',
   },
   {
     id: 'cave-system',
     name: 'Natural Cavern',
     description: 'Organic cave layout with water features',
   },
   {
     id: 'ruined-temple',
     name: 'Ruined Temple',
     description: 'Ancient temple with magic circles and rubble',
   },
   {
     id: 'volcanic-lair',
     name: 'Volcanic Lair',
     description: 'Dangerous terrain with lava flows',
   },
   {
     id: 'frozen-tomb',
     name: 'Frozen Tomb',
     description: 'Icy dungeon with slippery surfaces',
   },
 ];
 
 // ============= PROCEDURAL GENERATION =============
 
 /**
  * Simple procedural dungeon generator
  */
 function generateFantasyTerrain(options: GenerationOptions): GenerationResult<FantasyTerrainId> {
   const { template, width, height, density = 'moderate' } = options;
   const terrain: BaseTerrainTile<FantasyTerrainId>[] = [];
   
   // Density multipliers
   const densityMultiplier = density === 'sparse' ? 0.15 : density === 'dense' ? 0.35 : 0.25;
   
   // Template-specific terrain weights
   const templateConfig: Record<string, { primary: FantasyTerrainId; secondary: FantasyTerrainId; accent: FantasyTerrainId }> = {
     'dungeon-rooms': { primary: 'stone_wall', secondary: 'rubble', accent: 'stone_floor' },
     'cave-system': { primary: 'stone_wall', secondary: 'water', accent: 'vegetation' },
     'ruined-temple': { primary: 'stone_wall', secondary: 'rubble', accent: 'magic_circle' },
     'volcanic-lair': { primary: 'stone_wall', secondary: 'lava', accent: 'rubble' },
     'frozen-tomb': { primary: 'stone_wall', secondary: 'ice', accent: 'pit' },
   };
   
   const config = templateConfig[template] || templateConfig['dungeon-rooms'];
   
   // Feature names by terrain type
   const featureNames: Record<FantasyTerrainId, string[]> = {
     stone_floor: ['Stone Floor'],
     stone_wall: ['Stone Wall', 'Pillar', 'Column', 'Statue Base'],
     wooden_floor: ['Wooden Platform', 'Bridge Plank'],
     water: ['Pool', 'Stream', 'Flooded Area'],
     lava: ['Lava Flow', 'Magma Pool', 'Fire Pit'],
     pit: ['Chasm', 'Pit Trap', 'Sinkhole'],
     rubble: ['Collapsed Wall', 'Debris', 'Broken Statue'],
     vegetation: ['Mushroom Cluster', 'Moss Patch', 'Cave Ferns'],
     ice: ['Frozen Pool', 'Ice Sheet', 'Frost Patch'],
     magic_circle: ['Summoning Circle', 'Ward Runes', 'Ritual Site'],
   };
   
   // Generate room/corridor structure with walls
   const roomCount = Math.floor(3 + Math.random() * 4);
   const rooms: { x: number; y: number; w: number; h: number }[] = [];
   
   for (let i = 0; i < roomCount; i++) {
     const roomW = Math.floor(6 + Math.random() * 8);
     const roomH = Math.floor(6 + Math.random() * 8);
     const roomX = Math.floor(2 + Math.random() * (width - roomW - 4));
     const roomY = Math.floor(2 + Math.random() * (height - roomH - 4));
     rooms.push({ x: roomX, y: roomY, w: roomW, h: roomH });
   }
   
   // Create walls around rooms
   rooms.forEach((room) => {
     // Top and bottom walls
     for (let x = room.x - 1; x <= room.x + room.w; x++) {
       if (x >= 0 && x < width) {
         if (room.y - 1 >= 0) {
           terrain.push({
             position: { x, y: room.y - 1 },
             type: config.primary,
             name: featureNames[config.primary][Math.floor(Math.random() * featureNames[config.primary].length)],
           });
         }
         if (room.y + room.h < height) {
           terrain.push({
             position: { x, y: room.y + room.h },
             type: config.primary,
             name: featureNames[config.primary][Math.floor(Math.random() * featureNames[config.primary].length)],
           });
         }
       }
     }
     // Left and right walls
     for (let y = room.y; y < room.y + room.h; y++) {
       if (y >= 0 && y < height) {
         if (room.x - 1 >= 0) {
           terrain.push({
             position: { x: room.x - 1, y },
             type: config.primary,
             name: featureNames[config.primary][Math.floor(Math.random() * featureNames[config.primary].length)],
           });
         }
         if (room.x + room.w < width) {
           terrain.push({
             position: { x: room.x + room.w, y },
             type: config.primary,
             name: featureNames[config.primary][Math.floor(Math.random() * featureNames[config.primary].length)],
           });
         }
       }
     }
   });
   
   // Scatter secondary terrain features
   const featureCount = Math.floor(width * height * densityMultiplier * 0.3);
   for (let i = 0; i < featureCount; i++) {
     const x = Math.floor(Math.random() * width);
     const y = Math.floor(Math.random() * height);
     
     // Check if inside a room
     const inRoom = rooms.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
     if (inRoom) {
       const terrainType = Math.random() > 0.7 ? config.accent : config.secondary;
       terrain.push({
         position: { x, y },
         type: terrainType,
         name: featureNames[terrainType][Math.floor(Math.random() * featureNames[terrainType].length)],
       });
     }
   }
   
   // Deployment zone on left side
   const deploymentZone: DeploymentZone = {
     minX: 1,
     maxX: 5,
     minY: Math.floor(height / 2) - 4,
     maxY: Math.floor(height / 2) + 4,
   };
   
   // Create objectives
   const objectives: BaseObjective[] = [
     {
       id: 'obj-boss',
       type: 'primary',
       description: 'Defeat the dungeon boss',
       completed: false,
       targetPosition: { x: width - 5, y: Math.floor(height / 2) },
     },
     {
       id: 'obj-treasure',
       type: 'secondary',
       description: 'Find the hidden treasure',
       completed: false,
       targetPosition: rooms.length > 0 
         ? { x: rooms[0].x + Math.floor(rooms[0].w / 2), y: rooms[0].y + Math.floor(rooms[0].h / 2) }
         : { x: Math.floor(width / 2), y: Math.floor(height / 2) },
     },
   ];
   
   return { terrain, deploymentZone, objectives };
 }
 
 // ============= ADAPTER FACTORY =============
 
 /**
  * Create a fantasy dungeon crawler adapter for the campaign editor
  * 
  * @example
  * ```typescript
  * import { createFantasyDungeonAdapter } from '@/lib/campaign-editor/adapters/fantasy-dungeon';
  * 
  * const adapter = createFantasyDungeonAdapter();
  * 
  * // Use with generic components
  * <GenericFlowCanvas adapter={adapter} nodes={campaign.nodes} ... />
  * <GenericEditorCanvas adapter={adapter} nodeData={node.nodeData} ... />
  * ```
  */
 export function createFantasyDungeonAdapter(): CampaignEditorAdapter<
   FantasyTerrainId,
   BaseTerrainType,
   BaseNodeData<FantasyTerrainId>,
   BaseFlowNode<BaseNodeData<FantasyTerrainId>>,
   BaseCampaign<BaseFlowNode<BaseNodeData<FantasyTerrainId>>>
 > {
   return createAdapter({
     terrainTypes: FANTASY_TERRAIN_TYPES,
     
     gridDefaults: {
       width: 30,
       height: 30,
       cellSize: 24,
       isometric: false,
     },
     
     nodeTemplate: {
       environment: 'dungeon',
       difficulty: 'normal',
     },
     
     campaignTemplate: {
       difficulty: 'normal',
       tags: ['fantasy', 'dungeon'],
     },
     
     proceduralTemplates: FANTASY_PROCEDURAL_TEMPLATES,
     
     generateTerrain: generateFantasyTerrain,
     
     storage: createLocalStorageAdapter('fantasy-dungeon-campaigns'),
     
     theme: {
       accentColor: '#A855F7', // Purple for fantasy
       gridColor: '#4B5563',
       deploymentZoneColor: '#22C55E',
       objectiveColors: {
         primary: '#EF4444',
         secondary: '#F59E0B',
         bonus: '#8B5CF6',
       },
       flowCanvasColors: {
         nodeBorder: '#6B7280',
         nodeBackground: '#1F2937',
         connectionLine: '#9CA3AF',
         startNode: '#22C55E',
         endNode: '#EF4444',
       },
     },
     
     labels: {
       campaign: 'Adventure',
       node: 'Dungeon Level',
       terrain: 'Tile',
       objective: 'Quest Goal',
     },
   });
 }