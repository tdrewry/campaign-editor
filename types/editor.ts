 /**
  * @module campaign-editor/types/editor
  * @description Editor-specific types for UI state, tools, and modes.
  * These types control the interactive editing experience.
  */
 
 /**
  * Top-level editing modes for the campaign editor.
  * 
  * - `campaign`: Editing campaign metadata (name, description, etc.)
  * - `node`: Editing the flow graph (adding/connecting nodes)
  * - `map`: Editing a specific map (terrain, objectives)
  */
 export type EditorMode = 'campaign' | 'node' | 'map';
 
 /**
  * Tool types available in the map painter.
  * 
  * - `select`: Pan/zoom the canvas, select elements
  * - `paint`: Place terrain tiles
  * - `erase`: Remove terrain tiles and objectives
  * - `objective`: Place objective markers
  * - `deployment`: Define the deployment zone
  */
 export type EditorToolMode = 'select' | 'paint' | 'erase' | 'objective' | 'deployment';
 
 /**
  * Complete state of the active editing tool.
  * Tracks which mode is active and any associated options.
  * 
  * @property mode - Current tool mode
  * @property terrainType - Selected terrain type ID (when mode is 'paint')
  * @property objectiveType - Selected objective type (when mode is 'objective')
  * @property brushSize - Size of the painting brush (1, 2, or 3 tiles)
  * 
  * @example
  * ```typescript
  * const paintTool: EditorTool = {
  *   mode: 'paint',
  *   terrainType: 'forest',
  *   brushSize: 2,
  * };
  * ```
  */
 export interface EditorTool {
   mode: EditorToolMode;
   terrainType?: string;
   objectiveType?: 'primary' | 'secondary' | 'bonus';
   brushSize: 1 | 2 | 3;
 }
 
 /**
  * Default tool state when the editor opens.
  * Starts in select mode with single-tile brush.
  */
 export const DEFAULT_EDITOR_TOOL: EditorTool = {
   mode: 'select',
   brushSize: 1,
 };
 
 /**
  * Identifiers for text fields that can be edited in the text entry modal.
  * Used to track which field is being edited when the modal opens.
  */
 export type TextFieldId =
   | 'campaign-description'
   | 'node-description'
   | 'node-prologue'
   | 'success-epilogue'
   | 'failure-epilogue'
   | 'objective-description';
 
 /**
  * State for the expandable text entry modal.
  * Used for editing long-form text like descriptions and story content.
  * 
  * @property isOpen - Whether the modal is currently displayed
  * @property fieldId - Which field is being edited
  * @property fieldLabel - Display label for the field
  * @property value - Current text value
  * @property onSave - Callback when user saves changes
  */
 export interface TextEntryState {
   isOpen: boolean;
   fieldId: TextFieldId | null;
   fieldLabel: string;
   value: string;
   onSave: (value: string) => void;
 }
 
 /**
  * Initial state for the text entry modal (closed, no field selected).
  */
 export const INITIAL_TEXT_ENTRY_STATE: TextEntryState = {
   isOpen: false,
   fieldId: null,
   fieldLabel: '',
   value: '',
   onSave: () => {},
 };
 
 /**
  * Visibility settings for map canvas layers.
  * Each layer can be independently shown or hidden.
  * 
  * @property terrain - Show terrain tiles
  * @property objectives - Show objective markers
  * @property deploymentZone - Show deployment zone overlay
  * @property grid - Show grid lines
  * @property coordinates - Show coordinate labels
  */
 export interface MapLayerVisibility {
   terrain: boolean;
   objectives: boolean;
   deploymentZone: boolean;
   grid: boolean;
   coordinates: boolean;
 }
 
 /**
  * Default layer visibility (all visible except coordinates).
  */
 export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
   terrain: true,
   objectives: true,
   deploymentZone: true,
   grid: true,
   coordinates: false,
 };
 
 /**
  * A snapshot of map state for undo/redo functionality.
  * Captures the full state of terrain, objectives, and deployment zone.
  * 
  * @template T - String union of terrain type IDs
  */
 export interface MapHistoryEntry<T extends string = string> {
   terrain: import('./base').BaseTerrainTile<T>[];
   objectives: import('./base').BaseObjective[];
   deploymentZone: import('./base').DeploymentZone;
 }