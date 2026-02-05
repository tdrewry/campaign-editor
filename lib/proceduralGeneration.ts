 /**
  * @module campaign-editor/lib/proceduralGeneration
  * @description Generic procedural terrain generation utilities.
  * This module provides game-agnostic terrain generation that works with
  * any terrain types provided via the adapter pattern.
  * 
  * Features:
  * - Seeded random number generation for reproducible results
  * - Automatic terrain classification (blocking, cover, hazard, difficult)
  * - Multiple cluster shapes (rectangular, L-shape, cross, organic)
  * - Building/structure generation with optional entrances
  * - Reserved zone protection for deployment and objectives
  * 
  * @example
  * ```typescript
  * import { generateGenericTerrain, setSeed } from '@/lib/campaign-editor';
  * 
  * // Set seed for reproducible generation
  * setSeed(12345);
  * 
  * const result = generateGenericTerrain(myTerrainTypes, {
  *   gridWidth: 40,
  *   gridHeight: 40,
  *   density: 'moderate',
  *   style: 'urban',
  * });
  * 
  * console.log(`Generated ${result.terrain.length} terrain features`);
  * ```
  */
 
 import {
   BaseTerrainType,
   BaseTerrainTile,
   DeploymentZone,
   BaseObjective,
 } from '../types/base';
 
 // ============= CONFIGURATION =============
 
 /**
  * Density levels for procedural generation.
  * Controls how many terrain features are placed.
  * 
  * - `sparse`: Few features, open battlefield
  * - `moderate`: Balanced cover and open areas (default)
  * - `dense`: Heavy cover, complex terrain
  */
 export type GenerationDensity = 'sparse' | 'moderate' | 'dense';
 
 /**
  * Generation style identifier.
  * The base type is 'mixed' but adapters can extend this with
  * game-specific styles like 'urban', 'wilderness', etc.
  */
 export type GenerationStyle = 'mixed' | string;
 
 /**
  * Configuration options for procedural generation.
  * 
  * @property gridWidth - Width of the grid to generate
  * @property gridHeight - Height of the grid to generate
  * @property density - Feature density level
  * @property style - Generation style/template
  * @property seed - Optional random seed for reproducibility
  */
 export interface ProceduralConfig {
   gridWidth: number;
   gridHeight: number;
   density: GenerationDensity;
   style: GenerationStyle;
   seed?: number;
 }
 
 /**
  * Default procedural generation configuration.
  * Creates a 40x40 grid with moderate density.
  */
 export const DEFAULT_PROCEDURAL_CONFIG: ProceduralConfig = {
   gridWidth: 40,
   gridHeight: 40,
   density: 'moderate',
   style: 'mixed',
 };
 
 /**
  * Categories for automatic terrain classification.
  * Used to group terrain types for generation purposes.
  * 
  * - `blocking`: Impassable terrain (walls, water)
  * - `cover`: Provides protection (crates, barriers)
  * - `hazard`: Dangerous terrain (fire, acid)
  * - `difficult`: Slows movement (rubble, mud)
  * - `normal`: No special properties
  */
 export type TerrainCategory = 'blocking' | 'cover' | 'hazard' | 'difficult' | 'normal';
 
 /**
  * Extended terrain type that includes its classification category.
  * Created by the `classifyTerrainTypes` function.
  */
 export interface ClassifiedTerrain extends BaseTerrainType {
   category: TerrainCategory;
 }
 
 // ============= RANDOM UTILITIES =============
 
 let currentSeed = Date.now();
 
 /**
  * Internal seeded random number generator using LCG algorithm.
  * @internal
  */
 function seededRandom(): number {
   currentSeed = (currentSeed * 9301 + 49297) % 233280;
   return currentSeed / 233280;
 }
 
 /**
  * Sets the random seed for reproducible generation.
  * Call this before `generateGenericTerrain` for deterministic results.
  * 
  * @param seed - Numeric seed value
  * 
  * @example
  * ```typescript
  * setSeed(12345);
  * const result1 = generateGenericTerrain(terrainTypes, config);
  * 
  * setSeed(12345);
  * const result2 = generateGenericTerrain(terrainTypes, config);
  * // result1 and result2 are identical
  * ```
  */
 export function setSeed(seed: number): void {
   currentSeed = seed;
 }
 
 /**
  * Gets a random integer in the range [min, max] (inclusive).
  * Uses the seeded random generator.
  * 
  * @param min - Minimum value (inclusive)
  * @param max - Maximum value (inclusive)
  * @returns Random integer in range
  */
 export function rand(min: number, max: number): number {
   return Math.floor(seededRandom() * (max - min + 1)) + min;
 }
 
 /**
  * Gets a random float in the range [0, 1).
  * Uses the seeded random generator.
  * 
  * @returns Random float between 0 (inclusive) and 1 (exclusive)
  */
 export function randFloat(): number {
   return seededRandom();
 }
 
 /**
  * Picks a random element from an array.
  * Uses the seeded random generator.
  * 
  * @template T - Type of array elements
  * @param arr - Array to pick from
  * @returns Random element from the array
  */
 export function pickRandom<T>(arr: T[]): T {
   return arr[Math.floor(seededRandom() * arr.length)];
 }
 
 // ============= TERRAIN CLASSIFICATION =============
 
 /**
  * Classifies terrain types into categories based on their properties.
  * Used internally by the generator to determine placement rules.
  * 
  * Classification logic:
  * - `isImpassable` → blocking
  * - `isDangerous` → hazard
  * - `providesHardCover` or `providesSoftCover` → cover
  * - `movementCost > 1` → difficult
  * - otherwise → normal
  * 
  * @template T - Terrain type extending BaseTerrainType
  * @param terrainTypes - Array of terrain types to classify
  * @returns Map from category to array of terrain types
  */
 export function classifyTerrainTypes<T extends BaseTerrainType>(
   terrainTypes: T[]
 ): Map<TerrainCategory, T[]> {
   const categories = new Map<TerrainCategory, T[]>();
   
   categories.set('blocking', []);
   categories.set('cover', []);
   categories.set('hazard', []);
   categories.set('difficult', []);
   categories.set('normal', []);
   
   for (const terrain of terrainTypes) {
     if (terrain.isImpassable) {
       categories.get('blocking')!.push(terrain);
     } else if (terrain.isDangerous) {
       categories.get('hazard')!.push(terrain);
     } else if (terrain.providesHardCover || terrain.providesSoftCover) {
       categories.get('cover')!.push(terrain);
     } else if (terrain.movementCost && terrain.movementCost > 1) {
       categories.get('difficult')!.push(terrain);
     } else {
       categories.get('normal')!.push(terrain);
     }
   }
   
   return categories;
 }
 
 // ============= CLUSTER GENERATION =============
 
 /**
  * Checks if a grid position is already occupied by terrain.
  * @internal
  */
 function isOccupied<T extends string>(
   terrain: BaseTerrainTile<T>[],
   x: number,
   y: number
 ): boolean {
   return terrain.some(t => t.position.x === x && t.position.y === y);
 }
 
 /**
  * Adds a cluster of terrain tiles at a position.
  * Supports multiple cluster shapes for visual variety.
  * 
  * Shapes:
  * - Rectangular: Solid block of tiles
  * - L-shape: Two perpendicular lines
  * - Cross/plus: Four arms from center
  * - Organic: Scattered tiles around center
  * 
  * @template T - String union of terrain type IDs
  * 
  * @param terrain - Array to add tiles to (mutated)
  * @param centerX - Center X position
  * @param centerY - Center Y position
  * @param terrainType - Terrain type to place
  * @param size - Approximate cluster size
  * @param gridWidth - Grid width for bounds checking
  * @param gridHeight - Grid height for bounds checking
  * @param featureName - Optional custom name for tiles
  */
 export function addCluster<T extends string>(
   terrain: BaseTerrainTile<T>[],
   centerX: number,
   centerY: number,
   terrainType: BaseTerrainType,
   size: number,
   gridWidth: number,
   gridHeight: number,
   featureName?: string
 ): void {
   const name = featureName || terrainType.name;
   const type = terrainType.id as T;
   
   // Different cluster shapes
   const shape = rand(0, 3);
   
   if (shape === 0) {
     // Rectangular cluster
     const w = rand(1, Math.min(size, 4));
     const h = rand(1, Math.min(size, 4));
     for (let dx = 0; dx < w; dx++) {
       for (let dy = 0; dy < h; dy++) {
         const x = centerX + dx;
         const y = centerY + dy;
         if (x >= 0 && x < gridWidth && y >= 0 && y < gridHeight && !isOccupied(terrain, x, y)) {
           terrain.push({ position: { x, y }, type, name });
         }
       }
     }
   } else if (shape === 1) {
     // L-shape
     for (let i = 0; i < size; i++) {
       const x = centerX + i;
       if (x >= 0 && x < gridWidth && centerY >= 0 && centerY < gridHeight && !isOccupied(terrain, x, centerY)) {
         terrain.push({ position: { x, y: centerY }, type, name });
       }
     }
     for (let i = 1; i < size; i++) {
       const y = centerY + i;
       if (centerX >= 0 && centerX < gridWidth && y >= 0 && y < gridHeight && !isOccupied(terrain, centerX, y)) {
         terrain.push({ position: { x: centerX, y }, type, name });
       }
     }
   } else if (shape === 2) {
     // Cross/plus shape
     for (let i = -size + 1; i < size; i++) {
       const x = centerX + i;
       if (x >= 0 && x < gridWidth && centerY >= 0 && centerY < gridHeight && !isOccupied(terrain, x, centerY)) {
         terrain.push({ position: { x, y: centerY }, type, name });
       }
     }
     for (let i = -size + 1; i < size; i++) {
       const y = centerY + i;
       if (i !== 0 && centerX >= 0 && centerX < gridWidth && y >= 0 && y < gridHeight && !isOccupied(terrain, centerX, y)) {
         terrain.push({ position: { x: centerX, y }, type, name });
       }
     }
   } else {
     // Scattered/organic
     terrain.push({ position: { x: centerX, y: centerY }, type, name });
     for (let i = 0; i < size - 1; i++) {
       const dx = rand(-2, 2);
       const dy = rand(-2, 2);
       const x = centerX + dx;
       const y = centerY + dy;
       if (x >= 0 && x < gridWidth && y >= 0 && y < gridHeight && !isOccupied(terrain, x, y)) {
         terrain.push({ position: { x, y }, type, name });
       }
     }
   }
 }
 
 /**
  * Adds a building/structure with walls and optional entrances.
  * Creates a hollow rectangular structure with optional openings.
  * 
  * @template T - String union of terrain type IDs
  * 
  * @param terrain - Array to add tiles to (mutated)
  * @param x - Top-left X position
  * @param y - Top-left Y position
  * @param width - Building width
  * @param height - Building height
  * @param wallType - Terrain type for walls (typically blocking)
  * @param coverType - Terrain type for entrances (typically cover), null for no entrances
  * @param gridWidth - Grid width for bounds checking
  * @param gridHeight - Grid height for bounds checking
  * @param hasEntrance - Whether to create entrance openings (default: true)
  */
 export function addBuilding<T extends string>(
   terrain: BaseTerrainTile<T>[],
   x: number,
   y: number,
   width: number,
   height: number,
   wallType: BaseTerrainType,
   coverType: BaseTerrainType | null,
   gridWidth: number,
   gridHeight: number,
   hasEntrance: boolean = true
 ): void {
   const wallId = wallType.id as T;
   const coverId = coverType?.id as T | undefined;
   
   for (let dx = 0; dx < width; dx++) {
     for (let dy = 0; dy < height; dy++) {
       const px = x + dx;
       const py = y + dy;
       if (px < 0 || px >= gridWidth || py < 0 || py >= gridHeight) continue;
       if (isOccupied(terrain, px, py)) continue;
       
       const isEdge = dx === 0 || dx === width - 1 || dy === 0 || dy === height - 1;
       
       if (isEdge) {
         // Skip entrance positions
         if (hasEntrance && coverId) {
           const midX = Math.floor(width / 2);
           const midY = Math.floor(height / 2);
           if ((dx === midX && (dy === 0 || dy === height - 1)) ||
               (dy === midY && (dx === 0 || dx === width - 1))) {
             terrain.push({ position: { x: px, y: py }, type: coverId, name: 'Entrance' });
             continue;
           }
         }
         terrain.push({ position: { x: px, y: py }, type: wallId, name: wallType.name });
       }
     }
   }
 }
 
 // ============= MAIN GENERATION FUNCTION =============
 
 /**
  * Result returned by procedural terrain generation.
  * 
  * @template T - String union of terrain type IDs
  * 
  * @property terrain - Generated terrain tiles
  * @property deploymentZone - Generated player deployment area
  * @property objectives - Optionally generated mission objectives
  */
 export interface ProceduralResult<T extends string = string> {
   terrain: BaseTerrainTile<T>[];
   deploymentZone: DeploymentZone;
   objectives?: BaseObjective[];
 }
 
 /**
  * Generates procedural terrain using provided terrain types.
  * This is a generic implementation that works with any set of terrain types.
  * Adapters can provide their own `generateTerrain` function for more specific behavior.
  * 
  * The generator:
  * 1. Classifies terrain types by category
  * 2. Creates a deployment zone on the left side
  * 3. Reserves zones for deployment and objectives
  * 4. Places blocking structures (buildings)
  * 5. Scatters cover clusters
  * 6. Adds hazard zones
  * 7. Places difficult terrain patches
  * 
  * @template T - String union of terrain type IDs
  * 
  * @param terrainTypes - Available terrain types to use
  * @param config - Generation configuration (merged with defaults)
  * @returns Generated terrain, deployment zone, and optionally objectives
  * 
  * @example
  * ```typescript
  * const result = generateGenericTerrain(myTerrainTypes, {
  *   gridWidth: 40,
  *   gridHeight: 40,
  *   density: 'dense',
  *   seed: 42,
  * });
  * 
  * // Use the result
  * updateNodeData({
  *   terrain: result.terrain,
  *   deploymentZone: result.deploymentZone,
  * });
  * ```
  */
 export function generateGenericTerrain<T extends string>(
   terrainTypes: BaseTerrainType[],
   config: Partial<ProceduralConfig> = {}
 ): ProceduralResult<T> {
   const cfg = { ...DEFAULT_PROCEDURAL_CONFIG, ...config };
   
   // Set seed if provided
   if (cfg.seed !== undefined) {
     setSeed(cfg.seed);
   }
   
   const terrain: BaseTerrainTile<T>[] = [];
   const categories = classifyTerrainTypes(terrainTypes);
   
   // Get terrain by category (with fallbacks)
   const blocking = categories.get('blocking') || [];
   const cover = categories.get('cover') || [];
   const hazard = categories.get('hazard') || [];
   const difficult = categories.get('difficult') || [];
   
   // Density configuration
   const densityConfig = {
     sparse: { structures: rand(2, 4), cover: rand(6, 10), hazards: rand(2, 4), difficult: rand(2, 4) },
     moderate: { structures: rand(4, 7), cover: rand(10, 16), hazards: rand(4, 8), difficult: rand(4, 8) },
     dense: { structures: rand(7, 12), cover: rand(16, 24), hazards: rand(6, 12), difficult: rand(6, 12) },
   };
   
   const density = densityConfig[cfg.density];
   
   // Calculate deployment zone (left side)
   const deployWidth = rand(4, 6);
   const deployMarginY = rand(8, 14);
   const deploymentZone: DeploymentZone = {
     minX: 0,
     maxX: deployWidth - 1,
     minY: deployMarginY,
     maxY: cfg.gridHeight - deployMarginY - 1,
   };
   
   // Reserve zones for player deployment and objectives
   const reservedZones: Array<{ x: number; y: number; w: number; h: number }> = [
     { x: 0, y: deploymentZone.minY - 2, w: deployWidth + 2, h: deploymentZone.maxY - deploymentZone.minY + 5 },
     { x: cfg.gridWidth - 8, y: cfg.gridHeight / 2 - 6, w: 8, h: 12 },
   ];
   
   function isInReserved(x: number, y: number): boolean {
     return reservedZones.some(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
   }
   
   // Add blocking structures (buildings, walls)
   if (blocking.length > 0) {
     for (let i = 0; i < density.structures; i++) {
       const attempts = 20;
       for (let a = 0; a < attempts; a++) {
         const bw = rand(3, 6);
         const bh = rand(3, 6);
         const bx = rand(8, cfg.gridWidth - bw - 4);
         const by = rand(4, cfg.gridHeight - bh - 4);
         
         if (isInReserved(bx, by) || isInReserved(bx + bw, by + bh)) continue;
         
         const wallType = pickRandom(blocking);
         const coverType = cover.length > 0 ? pickRandom(cover) : null;
         addBuilding(terrain, bx, by, bw, bh, wallType, coverType, cfg.gridWidth, cfg.gridHeight, randFloat() < 0.7);
         break;
       }
     }
   }
   
   // Add cover clusters
   if (cover.length > 0) {
     for (let i = 0; i < density.cover; i++) {
       const attempts = 15;
       for (let a = 0; a < attempts; a++) {
         const cx = rand(6, cfg.gridWidth - 6);
         const cy = rand(4, cfg.gridHeight - 4);
         
         if (isInReserved(cx, cy)) continue;
         if (isOccupied(terrain, cx, cy)) continue;
         
         const coverType = pickRandom(cover);
         addCluster(terrain, cx, cy, coverType, rand(2, 5), cfg.gridWidth, cfg.gridHeight);
         break;
       }
     }
   }
   
   // Add hazard zones
   if (hazard.length > 0) {
     for (let i = 0; i < density.hazards; i++) {
       const cx = rand(10, cfg.gridWidth - 10);
       const cy = rand(6, cfg.gridHeight - 6);
       
       if (isInReserved(cx, cy)) continue;
       
       const hazardType = pickRandom(hazard);
       addCluster(terrain, cx, cy, hazardType, rand(2, 4), cfg.gridWidth, cfg.gridHeight);
     }
   }
   
   // Add difficult terrain patches
   if (difficult.length > 0) {
     for (let i = 0; i < density.difficult; i++) {
       const cx = rand(4, cfg.gridWidth - 4);
       const cy = rand(4, cfg.gridHeight - 4);
       
       if (isInReserved(cx, cy)) continue;
       
       const difficultType = pickRandom(difficult);
       addCluster(terrain, cx, cy, difficultType, rand(2, 6), cfg.gridWidth, cfg.gridHeight);
     }
   }
   
   return { terrain, deploymentZone };
 }