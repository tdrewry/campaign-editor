 // Sci-Fi Space Station Adapter
 // 
 // Example adapter demonstrating the campaign editor's reusability
 // for a sci-fi tactical game set on space stations and starships.
 //
 // Usage:
 //   import { createSciFiStationAdapter } from '@/lib/campaign-editor/adapters/scifi-station';
 //   const adapter = createSciFiStationAdapter();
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
  * Sci-fi space station terrain type IDs
  */
 export type SciFiTerrainId =
   | 'deck_plating'
   | 'bulkhead'
   | 'viewport'
   | 'conduit'
   | 'cargo_crate'
   | 'console'
   | 'airlock'
   | 'plasma_vent'
   | 'zero_g'
   | 'force_field'
   | 'radiation'
   | 'elevator';
 
 /**
  * Sci-fi terrain definitions with appropriate properties
  */
 export const SCIFI_TERRAIN_TYPES: BaseTerrainType[] = [
   {
     id: 'deck_plating',
     name: 'Deck Plating',
     color: '#4B5563',
     movementCost: 1,
     description: 'Standard station flooring with magnetic grip',
   },
   {
     id: 'bulkhead',
     name: 'Bulkhead',
     color: '#1F2937',
     isImpassable: true,
     providesHardCover: true,
     description: 'Reinforced wall section blocking movement and fire',
   },
   {
     id: 'viewport',
     name: 'Viewport',
     color: '#0EA5E9',
     isImpassable: true,
     description: 'Reinforced window looking into space - can be breached',
   },
   {
     id: 'conduit',
     name: 'Power Conduit',
     color: '#FBBF24',
     movementCost: 1,
     isDangerous: true,
     description: 'Exposed power lines - risk of electrical damage',
   },
   {
     id: 'cargo_crate',
     name: 'Cargo Crate',
     color: '#78716C',
     movementCost: 2,
     providesHardCover: true,
     description: 'Stacked cargo containers providing solid cover',
   },
   {
     id: 'console',
     name: 'Control Console',
     color: '#6366F1',
     movementCost: 1,
     providesSoftCover: true,
     description: 'Computer terminal that can be hacked or destroyed',
   },
   {
     id: 'airlock',
     name: 'Airlock',
     color: '#DC2626',
     movementCost: 1,
     isDangerous: true,
     description: 'Pressurized door - can be vented to space',
   },
   {
     id: 'plasma_vent',
     name: 'Plasma Vent',
     color: '#F97316',
     isDangerous: true,
     movementCost: 1,
     description: 'Superheated exhaust dealing severe burn damage',
   },
   {
     id: 'zero_g',
     name: 'Zero-G Zone',
     color: '#A78BFA',
     movementCost: 2,
     description: 'Gravity disabled - floating movement required',
   },
   {
     id: 'force_field',
     name: 'Force Field',
     color: '#22D3EE',
     isImpassable: true,
     description: 'Energy barrier - can be disabled via console',
   },
   {
     id: 'radiation',
     name: 'Radiation Zone',
     color: '#84CC16',
     isDangerous: true,
     movementCost: 1,
     description: 'Hazardous radiation causing ongoing damage',
   },
   {
     id: 'elevator',
     name: 'Elevator Shaft',
     color: '#737373',
     movementCost: 1,
     description: 'Vertical transport between decks',
   },
 ];
 
 // ============= PROCEDURAL TEMPLATES =============
 
 /**
  * Space station generation templates
  */
 export const SCIFI_PROCEDURAL_TEMPLATES: ProceduralTemplate[] = [
   {
     id: 'cargo-bay',
     name: 'Cargo Bay',
     description: 'Large storage area with crates and loading equipment',
   },
   {
     id: 'command-deck',
     name: 'Command Deck',
     description: 'Bridge area with consoles and viewports',
   },
   {
     id: 'engineering',
     name: 'Engineering Section',
     description: 'Reactor room with conduits and vents',
   },
   {
     id: 'habitat-ring',
     name: 'Habitat Ring',
     description: 'Crew quarters with modular rooms',
   },
   {
     id: 'damaged-hull',
     name: 'Damaged Hull',
     description: 'Breached section with radiation and zero-g zones',
   },
   {
     id: 'docking-bay',
     name: 'Docking Bay',
     description: 'Hangar with airlocks and cargo loading areas',
   },
 ];
 
 // ============= PROCEDURAL GENERATION =============
 
 /**
  * Procedural space station generator
  */
 function generateSciFiTerrain(options: GenerationOptions): GenerationResult<SciFiTerrainId> {
   const { template, width, height, density = 'moderate' } = options;
   const terrain: BaseTerrainTile<SciFiTerrainId>[] = [];
   
   // Density multipliers
   const densityMultiplier = density === 'sparse' ? 0.12 : density === 'dense' ? 0.30 : 0.20;
   
   // Template-specific terrain weights
   const templateConfig: Record<string, { 
     primary: SciFiTerrainId; 
     secondary: SciFiTerrainId; 
     accent: SciFiTerrainId;
     hazard?: SciFiTerrainId;
   }> = {
     'cargo-bay': { primary: 'bulkhead', secondary: 'cargo_crate', accent: 'console' },
     'command-deck': { primary: 'bulkhead', secondary: 'console', accent: 'viewport' },
     'engineering': { primary: 'bulkhead', secondary: 'conduit', accent: 'plasma_vent', hazard: 'plasma_vent' },
     'habitat-ring': { primary: 'bulkhead', secondary: 'console', accent: 'elevator' },
     'damaged-hull': { primary: 'bulkhead', secondary: 'radiation', accent: 'zero_g', hazard: 'radiation' },
     'docking-bay': { primary: 'bulkhead', secondary: 'cargo_crate', accent: 'airlock', hazard: 'airlock' },
   };
   
   const config = templateConfig[template] || templateConfig['cargo-bay'];
   
   // Feature names by terrain type
   const featureNames: Record<SciFiTerrainId, string[]> = {
     deck_plating: ['Deck Plate'],
     bulkhead: ['Bulkhead Wall', 'Support Strut', 'Blast Door Frame', 'Partition Wall'],
     viewport: ['Observation Window', 'Viewport', 'External View Port'],
     conduit: ['Power Conduit', 'Energy Line', 'Plasma Cable'],
     cargo_crate: ['Cargo Container', 'Supply Crate', 'Equipment Case', 'Weapon Locker'],
     console: ['Navigation Console', 'Sensor Station', 'Comm Terminal', 'Data Terminal'],
     airlock: ['Airlock Door', 'Emergency Hatch', 'Docking Port'],
     plasma_vent: ['Exhaust Vent', 'Reactor Exhaust', 'Thermal Vent'],
     zero_g: ['Gravity Null Zone', 'AG Field Gap', 'Floating Debris'],
     force_field: ['Security Barrier', 'Containment Field', 'Energy Wall'],
     radiation: ['Reactor Leak', 'Contaminated Zone', 'Hot Zone'],
     elevator: ['Lift Shaft', 'Cargo Elevator', 'Personnel Lift'],
   };
   
   // Generate corridor/room structure
   const corridorWidth = 3;
   
   // Main horizontal corridor
   const mainY = Math.floor(height / 2);
   for (let x = 2; x < width - 2; x++) {
     // Corridor walls
     terrain.push({
       position: { x, y: mainY - Math.floor(corridorWidth / 2) - 1 },
       type: 'bulkhead',
       name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
     });
     terrain.push({
       position: { x, y: mainY + Math.floor(corridorWidth / 2) + 1 },
       type: 'bulkhead',
       name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
     });
   }
   
   // Side rooms
   const roomCount = Math.floor(2 + Math.random() * 3);
   const roomSpacing = Math.floor((width - 8) / roomCount);
   
   for (let i = 0; i < roomCount; i++) {
     const roomX = 4 + i * roomSpacing;
     const roomW = Math.floor(4 + Math.random() * 4);
     const roomH = Math.floor(4 + Math.random() * 4);
     const roomSide = i % 2 === 0 ? -1 : 1; // Alternate sides
     const roomY = roomSide > 0 
       ? mainY + Math.floor(corridorWidth / 2) + 3
       : mainY - Math.floor(corridorWidth / 2) - roomH - 2;
     
     // Room walls
     for (let rx = roomX - 1; rx <= roomX + roomW; rx++) {
       if (rx >= 0 && rx < width) {
         if (roomY - 1 >= 0) {
           terrain.push({
             position: { x: rx, y: roomY - 1 },
             type: 'bulkhead',
             name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
           });
         }
         if (roomY + roomH < height) {
           terrain.push({
             position: { x: rx, y: roomY + roomH },
             type: 'bulkhead',
             name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
           });
         }
       }
     }
     for (let ry = roomY; ry < roomY + roomH; ry++) {
       if (ry >= 0 && ry < height) {
         if (roomX - 1 >= 0) {
           terrain.push({
             position: { x: roomX - 1, y: ry },
             type: 'bulkhead',
             name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
           });
         }
         if (roomX + roomW < width) {
           terrain.push({
             position: { x: roomX + roomW, y: ry },
             type: 'bulkhead',
             name: featureNames.bulkhead[Math.floor(Math.random() * featureNames.bulkhead.length)],
           });
         }
       }
     }
     
     // Room contents
     const featureCount = Math.floor(roomW * roomH * densityMultiplier);
     for (let f = 0; f < featureCount; f++) {
       const fx = roomX + Math.floor(Math.random() * roomW);
       const fy = roomY + Math.floor(Math.random() * roomH);
       const terrainType = Math.random() > 0.7 
         ? config.accent 
         : Math.random() > 0.85 && config.hazard 
           ? config.hazard 
           : config.secondary;
       
       terrain.push({
         position: { x: fx, y: fy },
         type: terrainType,
         name: featureNames[terrainType][Math.floor(Math.random() * featureNames[terrainType].length)],
       });
     }
     
     // Add viewports on outer walls for command deck
     if (template === 'command-deck' && i === 0) {
       for (let vx = roomX; vx < roomX + roomW; vx += 2) {
         const vy = roomSide > 0 ? roomY + roomH : roomY - 1;
         terrain.push({
           position: { x: vx, y: vy },
           type: 'viewport',
           name: featureNames.viewport[Math.floor(Math.random() * featureNames.viewport.length)],
         });
       }
     }
   }
   
   // Corridor features
   const corridorFeatures = Math.floor(width * densityMultiplier * 0.5);
   for (let i = 0; i < corridorFeatures; i++) {
     const fx = 3 + Math.floor(Math.random() * (width - 6));
     const fy = mainY + (Math.random() > 0.5 ? -1 : 1);
     
     if (Math.abs(fy - mainY) <= Math.floor(corridorWidth / 2)) {
       terrain.push({
         position: { x: fx, y: fy },
         type: config.secondary,
         name: featureNames[config.secondary][Math.floor(Math.random() * featureNames[config.secondary].length)],
       });
     }
   }
   
   // Deployment zone at airlock/entrance
   const deploymentZone: DeploymentZone = {
     minX: 0,
     maxX: 3,
     minY: mainY - 3,
     maxY: mainY + 3,
   };
   
   // Create objectives
   const objectives: BaseObjective[] = [
     {
       id: 'obj-primary',
       type: 'primary',
       description: template === 'command-deck' 
         ? 'Secure the bridge' 
         : template === 'engineering'
           ? 'Stabilize the reactor'
           : 'Neutralize hostile forces',
       completed: false,
       targetPosition: { x: width - 4, y: mainY },
     },
     {
       id: 'obj-secondary',
       type: 'secondary',
       description: 'Download data from terminals',
       completed: false,
       targetCount: 3,
       currentCount: 0,
     },
     {
       id: 'obj-bonus',
       type: 'bonus',
       description: 'Rescue trapped crew members',
       completed: false,
       targetPosition: { x: Math.floor(width / 2), y: height - 5 },
     },
   ];
   
   return { terrain, deploymentZone, objectives };
 }
 
 // ============= ADAPTER FACTORY =============
 
 /**
  * Create a sci-fi space station adapter for the campaign editor
  * 
  * @example
  * ```typescript
  * import { createSciFiStationAdapter } from '@/lib/campaign-editor/adapters/scifi-station';
  * 
  * const adapter = createSciFiStationAdapter();
  * 
  * // Use with generic components
  * <GenericFlowCanvas adapter={adapter} nodes={campaign.nodes} ... />
  * <GenericEditorCanvas adapter={adapter} nodeData={node.nodeData} ... />
  * ```
  */
 export function createSciFiStationAdapter(): CampaignEditorAdapter<
   SciFiTerrainId,
   BaseTerrainType,
   BaseNodeData<SciFiTerrainId>,
   BaseFlowNode<BaseNodeData<SciFiTerrainId>>,
   BaseCampaign<BaseFlowNode<BaseNodeData<SciFiTerrainId>>>
 > {
   return createAdapter({
     terrainTypes: SCIFI_TERRAIN_TYPES,
     
     gridDefaults: {
       width: 40,
       height: 30,
       cellSize: 20,
       isometric: false,
     },
     
     nodeTemplate: {
       environment: 'space-station',
       difficulty: 'normal',
     },
     
     campaignTemplate: {
       difficulty: 'normal',
       tags: ['sci-fi', 'tactical', 'space'],
     },
     
     proceduralTemplates: SCIFI_PROCEDURAL_TEMPLATES,
     
     generateTerrain: generateSciFiTerrain,
     
     storage: createLocalStorageAdapter('scifi-station-campaigns'),
     
     theme: {
       accentColor: '#0EA5E9', // Cyan for sci-fi
       gridColor: '#374151',
       deploymentZoneColor: '#22D3EE',
       objectiveColors: {
         primary: '#EF4444',
         secondary: '#FBBF24',
         bonus: '#A78BFA',
       },
       flowCanvasColors: {
         nodeBorder: '#4B5563',
         nodeBackground: '#111827',
         connectionLine: '#6B7280',
         startNode: '#22D3EE',
         endNode: '#EF4444',
       },
     },
     
     labels: {
       campaign: 'Operation',
       node: 'Mission',
       terrain: 'Sector',
       objective: 'Objective',
     },
   });
 }