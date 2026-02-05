 /**
  * @module campaign-editor/types/base
  * @description Base types for the generic Campaign Editor module.
  * These types are game-agnostic and can be extended by consuming projects
  * to create custom campaign editors for any grid-based game.
  * 
  * @example
  * ```typescript
  * import { BaseTerrainType, BaseNodeData, BaseCampaign } from '@/lib/campaign-editor';
  * 
  * // Extend terrain types for your game
  * interface MyTerrainType extends BaseTerrainType {
  *   customProperty: string;
  * }
  * ```
  */
 
 import { ReactNode } from 'react';
 
 // ============= GRID & POSITION =============
 
 /**
  * Represents a position on the grid using x, y coordinates.
  * 
  * @property x - The horizontal position (0-indexed, left to right)
  * @property y - The vertical position (0-indexed, top to bottom)
  * 
  * @example
  * ```typescript
  * const position: GridPosition = { x: 5, y: 10 };
  * ```
  */
 export interface GridPosition {
   x: number;
   y: number;
 }
 
 /**
  * Configuration settings for the map editor grid.
  * Controls the dimensions and rendering mode of the grid.
  * 
  * @property width - Number of cells horizontally (default: 40)
  * @property height - Number of cells vertically (default: 40)
  * @property cellSize - Pixel size of each cell for rendering (default: 20)
  * @property isometric - Whether to render in isometric (diamond) view (default: false)
  * 
  * @example
  * ```typescript
  * const config: GridConfig = {
  *   width: 30,
  *   height: 30,
  *   cellSize: 24,
  *   isometric: true,
  * };
  * ```
  */
 export interface GridConfig {
   width: number;
   height: number;
   cellSize?: number;
   isometric?: boolean;
 }
 
 /**
  * Default grid configuration values used when no custom config is provided.
  * Creates a 40x40 grid with 20px cells in top-down view.
  */
 export const DEFAULT_GRID_CONFIG: GridConfig = {
   width: 40,
   height: 40,
   cellSize: 20,
   isometric: false,
 };
 
 // ============= TERRAIN TYPES =============
 
 /**
  * Base terrain type definition that consuming projects can extend.
  * This is the minimum interface any terrain type must implement to be
  * compatible with the campaign editor.
  * 
  * @property id - Unique identifier for this terrain type
  * @property name - Human-readable display name
  * @property color - CSS color value for rendering (e.g., '#228B22' or 'rgb(34, 139, 34)')
  * @property icon - Optional React node for terrain icon in palette
  * @property movementCost - Movement cost multiplier (1 = normal, 2 = difficult, Infinity = impassable)
  * @property providesHardCover - Whether this terrain blocks line of sight
  * @property providesSoftCover - Whether this terrain provides partial cover
  * @property isImpassable - Whether units cannot enter this terrain
  * @property isDangerous - Whether entering this terrain causes damage
  * @property description - Optional tooltip description
  * 
  * @example
  * ```typescript
  * const forestTerrain: BaseTerrainType = {
  *   id: 'forest',
  *   name: 'Dense Forest',
  *   color: '#228B22',
  *   movementCost: 2,
  *   providesSoftCover: true,
  *   description: 'Difficult terrain that provides cover',
  * };
  * ```
  */
 export interface BaseTerrainType {
   id: string;
   name: string;
   color: string;
   icon?: ReactNode;
   movementCost?: number;      // 1 = normal, 2 = difficult, Infinity = impassable
   providesHardCover?: boolean;
   providesSoftCover?: boolean;
   isImpassable?: boolean;
   isDangerous?: boolean;      // Causes damage when entered
   description?: string;
 }
 
 /**
  * Represents a terrain tile placed on the grid.
  * Generic over terrain type ID for type-safe terrain references.
  * 
  * @template T - String union of valid terrain type IDs
  * 
  * @property position - Grid coordinates where this tile is placed
  * @property type - ID of the terrain type
  * @property name - Display name (usually copied from terrain type)
  * @property size - Optional size for multi-cell terrain features
  * @property hp - Current hit points (for destructible terrain)
  * @property maxHp - Maximum hit points (for destructible terrain)
  * 
  * @example
  * ```typescript
  * const tile: BaseTerrainTile<'forest' | 'water'> = {
  *   position: { x: 5, y: 10 },
  *   type: 'forest',
  *   name: 'Dense Forest',
  * };
  * ```
  */
 export interface BaseTerrainTile<T extends string = string> {
   position: GridPosition;
   type: T;
   name: string;
   size?: number;
   // Destructible terrain (optional)
   hp?: number;
   maxHp?: number;
 }
 
 // ============= OBJECTIVES =============
 
 /**
  * Represents a mission objective (waypoints, extraction zones, kill targets, etc.).
  * Objectives can be location-based or count-based.
  * 
  * @property id - Unique identifier for this objective
  * @property type - Objective priority/category ('primary', 'secondary', or 'bonus')
  * @property description - Human-readable description shown to players
  * @property completed - Whether this objective has been achieved
  * @property targetPosition - Grid position for location-based objectives
  * @property targetCount - Required count for count-based objectives
  * @property currentCount - Current progress toward targetCount
  * 
  * @example
  * ```typescript
  * const objective: BaseObjective = {
  *   id: 'reach-extraction',
  *   type: 'primary',
  *   description: 'Reach the extraction point',
  *   completed: false,
  *   targetPosition: { x: 35, y: 20 },
  * };
  * ```
  */
 export interface BaseObjective {
   id: string;
   type: 'primary' | 'secondary' | 'bonus';
   description: string;
   completed: boolean;
   // Location-based objectives
   targetPosition?: GridPosition;
   // Count-based objectives
   targetCount?: number;
   currentCount?: number;
 }
 
 /**
  * Visual marker for an objective displayed on the map.
  * Links to an objective definition and provides rendering information.
  * 
  * @property id - Unique identifier for this marker
  * @property objectiveId - ID of the associated objective
  * @property position - Grid position where marker is displayed
  * @property markerType - Type of marker visual (game-specific)
  * @property name - Display name shown on hover
  * @property isCompleted - Whether to render as completed
  */
 export interface BaseObjectiveMarker {
   id: string;
   objectiveId: string;
   position: GridPosition;
   markerType: string;
   name: string;
   isCompleted: boolean;
 }
 
 // ============= DEPLOYMENT ZONE =============
 
 /**
  * Defines a rectangular deployment zone where units can be placed at mission start.
  * The zone is defined by min/max coordinates (inclusive).
  * 
  * @property minX - Left edge of the zone
  * @property maxX - Right edge of the zone
  * @property minY - Top edge of the zone
  * @property maxY - Bottom edge of the zone
  * 
  * @example
  * ```typescript
  * const zone: DeploymentZone = {
  *   minX: 0,
  *   maxX: 5,
  *   minY: 15,
  *   maxY: 25,
  * };
  * // This creates a 6x11 deployment area on the left side
  * ```
  */
 export interface DeploymentZone {
   minX: number;
   maxX: number;
   minY: number;
   maxY: number;
 }
 
 // ============= NODE / MISSION DATA =============
 
 /**
  * Node data structure representing a single "level" or "mission" map.
  * Contains all map data including terrain, objectives, and deployment zones.
  * Generic over terrain type ID for type-safe terrain references.
  * 
  * @template T - String union of valid terrain type IDs
  * 
  * @property name - Display name for this map/mission
  * @property description - Optional detailed description
  * @property environment - Optional environment theme identifier
  * @property difficulty - Optional difficulty rating
  * @property gridWidth - Width of the map grid
  * @property gridHeight - Height of the map grid
  * @property terrain - Array of placed terrain tiles
  * @property deploymentZone - Player deployment area
  * @property objectives - List of mission objectives
  * @property proceduralTemplate - Optional hint for procedural generation
  * 
  * @example
  * ```typescript
  * const nodeData: BaseNodeData<'forest' | 'water'> = {
  *   name: 'Forest Ambush',
  *   gridWidth: 40,
  *   gridHeight: 40,
  *   terrain: [],
  *   deploymentZone: { minX: 0, maxX: 4, minY: 10, maxY: 30 },
  *   objectives: [],
  * };
  * ```
  */
 export interface BaseNodeData<T extends string = string> {
   name: string;
   description?: string;
   environment?: string;
   difficulty?: string;
   
   // Grid configuration
   gridWidth: number;
   gridHeight: number;
   
   // Map data
   terrain: BaseTerrainTile<T>[];
   deploymentZone: DeploymentZone;
   objectives: BaseObjective[];
   
   // Procedural generation hint (optional)
   proceduralTemplate?: string;
 }
 
 // ============= FLOW NODE =============
 
 /**
  * Represents a node in the campaign flow graph.
  * Each node contains mission data and defines connections to other nodes
  * based on success or failure outcomes.
  * 
  * @template D - Node data type extending BaseNodeData
  * 
  * @property id - Unique identifier for this node
  * @property nodeData - The map/mission data for this node
  * @property nextOnSuccess - Array of node IDs reachable on success
  * @property nextOnFailure - Node ID on failure, 'retry' to repeat, or 'end' to terminate
  * @property isChoicePoint - Whether player chooses between success paths
  * @property prerequisites - Node IDs that must be completed first
  * @property title - Display title (e.g., "Chapter 1: The Beginning")
  * @property prologue - Story text shown before the mission
  * @property successEpilogue - Story text shown on success
  * @property failureEpilogue - Story text shown on failure
  * @property isStartNode - Whether this is the campaign entry point
  * @property isEndNode - Whether this is a campaign ending
  * @property chapter - Optional chapter number for grouping
  * 
  * @example
  * ```typescript
  * const node: BaseFlowNode = {
  *   id: 'mission-1',
  *   nodeData: { ... },
  *   nextOnSuccess: ['mission-2a', 'mission-2b'],
  *   nextOnFailure: 'retry',
  *   prerequisites: [],
  *   isStartNode: true,
  *   isChoicePoint: true,
  * };
  * ```
  */
 export interface BaseFlowNode<D extends BaseNodeData = BaseNodeData> {
   id: string;
   nodeData: D;
   
   // Flow connections
   nextOnSuccess: string[];
   nextOnFailure: string | 'retry' | 'end';
   isChoicePoint?: boolean;
   
   // Prerequisites
   prerequisites: string[];
   
   // Story content (optional)
   title?: string;
   prologue?: string;
   successEpilogue?: string;
   failureEpilogue?: string;
   
   // Metadata
   isStartNode?: boolean;
   isEndNode?: boolean;
   chapter?: number;
 }
 
 /**
  * Position for rendering nodes in the visual flow canvas.
  * Used by the flow editor to track node placement.
  * 
  * @property x - Horizontal pixel position
  * @property y - Vertical pixel position
  */
 export interface FlowNodePosition {
   x: number;
   y: number;
 }
 
 // ============= CAMPAIGN =============
 
 /**
  * Complete campaign structure containing all nodes and metadata.
  * This is the top-level data structure for a campaign.
  * 
  * @template N - Flow node type extending BaseFlowNode
  * 
  * @property id - Unique identifier for this campaign
  * @property name - Display name
  * @property description - Campaign description/synopsis
  * @property author - Creator attribution
  * @property version - Semantic version string
  * @property createdAt - ISO timestamp of creation
  * @property updatedAt - ISO timestamp of last modification
  * @property nodes - Array of all campaign nodes
  * @property startNodeId - ID of the entry point node
  * @property difficulty - Overall difficulty rating
  * @property estimatedNodes - Approximate number of missions
  * @property tags - Searchable/filterable tags
  * @property coverImage - Optional cover art URL
  * @property isBuiltIn - Whether this is a system campaign (read-only)
  * @property isPublished - Whether this campaign is publicly available
  * 
  * @example
  * ```typescript
  * const campaign: BaseCampaign = {
  *   id: 'my-campaign',
  *   name: 'The Great Adventure',
  *   description: 'An epic journey...',
  *   author: 'Game Master',
  *   version: '1.0.0',
  *   createdAt: '2024-01-01T00:00:00Z',
  *   updatedAt: '2024-01-15T12:00:00Z',
  *   nodes: [...],
  *   startNodeId: 'mission-1',
  * };
  * ```
  */
 export interface BaseCampaign<N extends BaseFlowNode = BaseFlowNode> {
   id: string;
   name: string;
   description: string;
   author: string;
   version: string;
   createdAt: string;
   updatedAt: string;
   
   // Nodes
   nodes: N[];
   startNodeId: string;
   
   // Display metadata
   difficulty?: string;
   estimatedNodes?: number;
   tags?: string[];
   coverImage?: string;
   
   // Flags
   isBuiltIn?: boolean;
   isPublished?: boolean;
 }
 
 // ============= VALIDATION =============
 
 /**
  * Types of validation errors that can occur during campaign validation.
  * 
  * - `missing-start`: Campaign has no start node defined
  * - `orphaned-node`: Node exists but is not connected to the graph
  * - `invalid-branch`: Node references a non-existent target
  * - `circular-required`: Prerequisites form a circular dependency
  * - `missing-node`: Referenced node does not exist
  * - `custom`: Adapter-specific validation error
  */
 export type ValidationErrorType =
   | 'missing-start'
   | 'orphaned-node'
   | 'invalid-branch'
   | 'circular-required'
   | 'missing-node'
   | 'custom';
 
 /**
  * Types of validation warnings that can occur during campaign validation.
  * Warnings indicate potential issues but don't prevent the campaign from running.
  * 
  * - `unreachable-node`: Node cannot be reached from start
  * - `dead-end`: Node has no outgoing connections and isn't an end node
  * - `no-failure-path`: Node doesn't define failure behavior
  * - `custom`: Adapter-specific validation warning
  */
 export type ValidationWarningType =
   | 'unreachable-node'
   | 'dead-end'
   | 'no-failure-path'
   | 'custom';
 
 /**
  * A single validation error with context.
  * 
  * @property type - Category of the error
  * @property nodeId - ID of the affected node (if applicable)
  * @property message - Human-readable error description
  */
 export interface ValidationError {
   type: ValidationErrorType;
   nodeId?: string;
   message: string;
 }
 
 /**
  * A single validation warning with context.
  * 
  * @property type - Category of the warning
  * @property nodeId - ID of the affected node (if applicable)
  * @property message - Human-readable warning description
  */
 export interface ValidationWarning {
   type: ValidationWarningType;
   nodeId?: string;
   message: string;
 }
 
 /**
  * Complete result of campaign validation.
  * Contains the overall validity status plus detailed errors and warnings.
  * 
  * @property isValid - True if no errors were found (warnings are allowed)
  * @property errors - Array of blocking errors
  * @property warnings - Array of non-blocking warnings
  * 
  * @example
  * ```typescript
  * const result = validateCampaign(myCampaign);
  * if (!result.isValid) {
  *   result.errors.forEach(e => console.error(e.message));
  * }
  * result.warnings.forEach(w => console.warn(w.message));
  * ```
  */
 export interface ValidationResult {
   isValid: boolean;
   errors: ValidationError[];
   warnings: ValidationWarning[];
 }