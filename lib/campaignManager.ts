 /**
  * @module campaign-editor/lib/campaignManager
  * @description Campaign Manager providing CRUD operations with pluggable storage backends.
  * This is a generic implementation that works with any campaign type.
  * 
  * Features:
  * - Built-in campaign support (read-only system campaigns)
  * - User campaign storage with create/update/delete
  * - Import/export for sharing campaigns
  * - Progress tracking for campaign playthrough
  * 
  * @example
  * ```typescript
  * import { createCampaignManager, createLocalProgressStorage } from '@/lib/campaign-editor';
  * 
  * const manager = createCampaignManager({
  *   storageKey: 'my-game-campaigns',
  *   builtInCampaigns: [tutorialCampaign, demoCampaign],
  * });
  * 
  * // List all campaigns
  * const campaigns = await manager.getAll();
  * 
  * // Save a new campaign
  * await manager.save(newCampaign);
  * 
  * // Track progress
  * const progress = createLocalProgressStorage('my-game-progress');
  * await progress.save({ campaignId: 'tutorial', currentNodeId: 'mission-2', ... });
  * ```
  */
 
 import {
   BaseCampaign,
   BaseFlowNode,
   BaseNodeData,
 } from '../types/base';
 import { StorageAdapter } from '../types/adapter';
 import { createLocalStorageAdapter } from './storage';
 
 // ============= CAMPAIGN MANAGER =============
 
 /**
  * Options for creating a campaign manager instance.
  * 
  * @template C - Campaign type extending BaseCampaign
  * 
  * @property storage - Custom storage adapter (defaults to localStorage)
  * @property storageKey - localStorage key if using default adapter
  * @property builtInCampaigns - Read-only system campaigns that cannot be deleted
  */
 export interface CampaignManagerOptions<
   C extends BaseCampaign = BaseCampaign
 > {
   /** Storage adapter for persistence */
   storage?: StorageAdapter<C>;
   
   /** Local storage key (if using default localStorage adapter) */
   storageKey?: string;
   
   /** Built-in campaigns that cannot be deleted */
   builtInCampaigns?: C[];
 }
 
 /**
  * Campaign manager interface providing CRUD operations.
  * 
  * @template C - Campaign type extending BaseCampaign
  */
 export interface CampaignManager<C extends BaseCampaign = BaseCampaign> {
   /**
    * Gets all available campaigns (both built-in and user-created).
    * Built-in campaigns appear first in the list.
    * @returns Promise resolving to array of all campaigns
    */
   getAll(): Promise<C[]>;
   
   /**
    * Gets a single campaign by its unique ID.
    * Checks built-in campaigns first, then storage.
    * @param campaignId - The ID of the campaign to retrieve
    * @returns Promise resolving to the campaign or null if not found
    */
   get(campaignId: string): Promise<C | null>;
   
   /**
    * Saves a campaign (create or update).
    * If attempting to save a built-in campaign, creates a copy instead.
    * @param campaign - The campaign to save
    */
   save(campaign: C): Promise<void>;
   
   /**
    * Deletes a user-created campaign.
    * Built-in campaigns cannot be deleted.
    * @param campaignId - The ID of the campaign to delete
    * @returns Promise resolving to true if deleted, false if not found or protected
    */
   delete(campaignId: string): Promise<boolean>;
   
   /**
    * Exports a campaign to a shareable JSON string.
    * @param campaign - The campaign to export
    * @returns Promise resolving to JSON string
    */
   export(campaign: C): Promise<string>;
   
   /**
    * Imports a campaign from a JSON string.
    * The imported campaign is marked as user-created.
    * @param data - JSON string containing campaign data
    * @returns Promise resolving to the imported campaign
    */
   import(data: string): Promise<C>;
   
   /**
    * Checks if a campaign is a built-in (read-only) campaign.
    * @param campaignId - The ID to check
    * @returns True if the campaign is built-in
    */
   isBuiltIn(campaignId: string): boolean;
 }
 
 /**
  * Creates a campaign manager with pluggable storage.
  * 
  * The manager handles:
  * - Merging built-in and user campaigns
  * - Protecting built-in campaigns from modification
  * - Automatic copy-on-write for built-in edits
  * - Import/export with proper flags
  * 
  * @example
  * ```typescript
  * // Using default localStorage
  * const manager = createCampaignManager({
  *   storageKey: 'my-campaigns',
  *   builtInCampaigns: [tutorialCampaign],
  * });
  * 
  * // Using custom storage
  * const cloudManager = createCampaignManager({
  *   storage: myCloudStorageAdapter,
  *   builtInCampaigns: [tutorialCampaign],
  * });
  * 
  * // Usage
  * const all = await manager.getAll();
  * await manager.save(newCampaign);
  * await manager.delete(campaignId);
  * ```
  */
 export function createCampaignManager<
   C extends BaseCampaign = BaseCampaign
 >(options: CampaignManagerOptions<C> = {}): CampaignManager<C> {
   const {
     storageKey = 'campaign-editor-campaigns',
     builtInCampaigns = [],
   } = options;
   
   // Use provided storage or create localStorage adapter
   const storage: StorageAdapter<C> = options.storage || 
     createLocalStorageAdapter<C>(storageKey);
   
   // Build set of built-in IDs for quick lookup
   const builtInIds = new Set(builtInCampaigns.map(c => c.id));
   
   return {
     async getAll(): Promise<C[]> {
       const userCampaigns = await storage.loadAll();
       return [...builtInCampaigns, ...userCampaigns];
     },
     
     async get(campaignId: string): Promise<C | null> {
       // Check built-in first
       const builtIn = builtInCampaigns.find(c => c.id === campaignId);
       if (builtIn) return builtIn;
       
       // Then check storage
       return storage.load(campaignId);
     },
     
     async save(campaign: C): Promise<void> {
       if (builtInIds.has(campaign.id)) {
         // Can't overwrite built-in, create as new
         const newCampaign = {
           ...campaign,
           id: `${campaign.id}-copy-${Date.now()}`,
           isBuiltIn: false,
         };
         await storage.save(newCampaign as C);
       } else {
         await storage.save(campaign);
       }
     },
     
     async delete(campaignId: string): Promise<boolean> {
       if (builtInIds.has(campaignId)) {
         return false; // Can't delete built-in
       }
       return storage.delete(campaignId);
     },
     
     async export(campaign: C): Promise<string> {
       return storage.export(campaign);
     },
     
     async import(data: string): Promise<C> {
       const campaign = await storage.import(data);
       // Ensure imported campaigns are not marked as built-in
       return {
         ...campaign,
         isBuiltIn: false,
         id: campaign.id || `imported-${Date.now()}`,
       };
     },
     
     isBuiltIn(campaignId: string): boolean {
       return builtInIds.has(campaignId);
     },
   };
 }
 
 // ============= PROGRESS MANAGER =============
 
 /**
  * Player progress through a campaign.
  * Tracks which nodes have been completed, failed, and current position.
  * 
  * @property campaignId - ID of the campaign being played
  * @property currentNodeId - ID of the current mission node
  * @property completedNodeIds - Array of successfully completed node IDs
  * @property failedNodeIds - Array of failed node IDs
  * @property flags - Custom flags for branching logic
  * @property startedAt - ISO timestamp when playthrough started
  * @property lastPlayedAt - ISO timestamp of most recent save
  */
 export interface CampaignProgress {
   campaignId: string;
   currentNodeId: string;
   completedNodeIds: string[];
   failedNodeIds: string[];
   flags: Record<string, boolean>;
   startedAt: string;
   lastPlayedAt: string;
 }
 
 /**
  * Storage adapter interface for campaign progress.
  * Simpler than campaign storage since progress is per-user.
  */
 export interface ProgressStorageAdapter {
   /**
    * Saves progress for a campaign.
    * Updates lastPlayedAt automatically.
    * @param progress - Progress data to save
    */
   save(progress: CampaignProgress): Promise<void>;
   
   /**
    * Loads progress for a specific campaign.
    * @param campaignId - The campaign to load progress for
    * @returns Progress data or null if not found
    */
   load(campaignId: string): Promise<CampaignProgress | null>;
   
   /**
    * Loads all saved progress across all campaigns.
    * @returns Array of all progress records
    */
   loadAll(): Promise<CampaignProgress[]>;
   
   /**
    * Deletes progress for a campaign.
    * @param campaignId - The campaign to clear progress for
    */
   delete(campaignId: string): Promise<void>;
 }
 
 /**
  * Creates a localStorage-based progress storage adapter.
  * 
  * @param storageKey - localStorage key for storing progress data
  * @returns ProgressStorageAdapter implementation
  * 
  * @example
  * ```typescript
  * const progressStorage = createLocalProgressStorage('my-game-progress');
  * 
  * // Save progress
  * await progressStorage.save({
  *   campaignId: 'tutorial',
  *   currentNodeId: 'mission-3',
  *   completedNodeIds: ['mission-1', 'mission-2'],
  *   failedNodeIds: [],
  *   flags: { foundSecretPath: true },
  *   startedAt: '2024-01-01T00:00:00Z',
  *   lastPlayedAt: '2024-01-15T12:00:00Z',
  * });
  * 
  * // Load progress
  * const progress = await progressStorage.load('tutorial');
  * ```
  */
 export function createLocalProgressStorage(storageKey: string): ProgressStorageAdapter {
   return {
     async save(progress: CampaignProgress): Promise<void> {
       try {
         const stored = localStorage.getItem(storageKey);
         const allProgress = stored ? JSON.parse(stored) as Record<string, CampaignProgress> : {};
         allProgress[progress.campaignId] = {
           ...progress,
           lastPlayedAt: new Date().toISOString(),
         };
         localStorage.setItem(storageKey, JSON.stringify(allProgress));
       } catch (e) {
         console.error('Failed to save campaign progress:', e);
       }
     },
     
     async load(campaignId: string): Promise<CampaignProgress | null> {
       try {
         const stored = localStorage.getItem(storageKey);
         if (!stored) return null;
         const allProgress = JSON.parse(stored) as Record<string, CampaignProgress>;
         return allProgress[campaignId] ?? null;
       } catch (e) {
         console.error('Failed to load campaign progress:', e);
         return null;
       }
     },
     
     async loadAll(): Promise<CampaignProgress[]> {
       try {
         const stored = localStorage.getItem(storageKey);
         if (!stored) return [];
         const allProgress = JSON.parse(stored) as Record<string, CampaignProgress>;
         return Object.values(allProgress);
       } catch (e) {
         console.error('Failed to load all campaign progress:', e);
         return [];
       }
     },
     
     async delete(campaignId: string): Promise<void> {
       try {
         const stored = localStorage.getItem(storageKey);
         if (!stored) return;
         const allProgress = JSON.parse(stored) as Record<string, CampaignProgress>;
         delete allProgress[campaignId];
         localStorage.setItem(storageKey, JSON.stringify(allProgress));
       } catch (e) {
         console.error('Failed to delete campaign progress:', e);
       }
     },
   };
 }
 
 /**
  * Creates initial progress for starting a new campaign playthrough.
  * 
  * @param campaignId - ID of the campaign being started
  * @param startNodeId - ID of the campaign's start node
  * @returns Fresh CampaignProgress with empty completion arrays
  * 
  * @example
  * ```typescript
  * const progress = createEmptyProgress('tutorial', 'mission-1');
  * await progressStorage.save(progress);
  * ```
  */
 export function createEmptyProgress(campaignId: string, startNodeId: string): CampaignProgress {
   const now = new Date().toISOString();
   return {
     campaignId,
     currentNodeId: startNodeId,
     completedNodeIds: [],
     failedNodeIds: [],
     flags: {},
     startedAt: now,
     lastPlayedAt: now,
   };
 }