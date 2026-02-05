 /**
  * @module campaign-editor/lib/storage
  * @description Default localStorage-based storage adapter implementation.
  * Provides a ready-to-use StorageAdapter for persisting campaigns in browser localStorage.
  */
 
 import { BaseCampaign, BaseFlowNode } from '../types/base';
 import { StorageAdapter } from '../types/adapter';
 
 /**
  * Creates a localStorage-based storage adapter for persisting campaigns.
  * 
  * Features:
  * - Automatic timestamp management (createdAt, updatedAt)
  * - Built-in campaign protection (cannot delete built-in campaigns)
  * - Wrapped export format with metadata
  * - Flexible import supporting wrapped and unwrapped formats
  * 
  * @template C - Campaign type extending BaseCampaign
  * 
  * @param storageKey - The localStorage key to use for storing campaigns.
  *                     All campaigns are stored as a JSON array under this key.
  * @returns A StorageAdapter implementation using localStorage
  * 
  * @example
  * ```typescript
  * const storage = createLocalStorageAdapter<MyCampaign>('my-game-campaigns');
  * 
  * // Save a campaign
  * await storage.save(myCampaign);
  * 
  * // Load all campaigns
  * const campaigns = await storage.loadAll();
  * 
  * // Load one campaign
  * const campaign = await storage.load('campaign-123');
  * 
  * // Export for sharing
  * const json = await storage.export(myCampaign);
  * 
  * // Import from JSON
  * const imported = await storage.import(jsonString);
  * await storage.save(imported);
  * ```
  */
 export function createLocalStorageAdapter<
   C extends BaseCampaign = BaseCampaign
 >(storageKey: string): StorageAdapter<C> {
   return {
     async save(campaign: C): Promise<void> {
       const existing = await this.loadAll();
       const index = existing.findIndex(c => c.id === campaign.id);
       
       const updated = {
         ...campaign,
         updatedAt: new Date().toISOString(),
       };
       
       if (index >= 0) {
         existing[index] = updated;
       } else {
         existing.push({
           ...updated,
           createdAt: new Date().toISOString(),
         } as C);
       }
       
       localStorage.setItem(storageKey, JSON.stringify(existing));
     },
     
     async load(campaignId: string): Promise<C | null> {
       const all = await this.loadAll();
       return all.find(c => c.id === campaignId) ?? null;
     },
     
     async loadAll(): Promise<C[]> {
       try {
         const stored = localStorage.getItem(storageKey);
         if (!stored) return [];
         return JSON.parse(stored) as C[];
       } catch (e) {
         console.error('Failed to load campaigns from localStorage:', e);
         return [];
       }
     },
     
     async delete(campaignId: string): Promise<boolean> {
       const existing = await this.loadAll();
       const campaign = existing.find(c => c.id === campaignId);
       
       if (!campaign || campaign.isBuiltIn) {
         return false; // Can't delete built-in campaigns
       }
       
       const filtered = existing.filter(c => c.id !== campaignId);
       localStorage.setItem(storageKey, JSON.stringify(filtered));
       return true;
     },
     
     async export(campaign: C): Promise<string> {
       const exportData = {
         campaign,
         exportedAt: new Date().toISOString(),
         exportVersion: '1.0.0',
       };
       return JSON.stringify(exportData, null, 2);
     },
     
     async import(data: string): Promise<C> {
       try {
         const parsed = JSON.parse(data);
         
         // Handle both wrapped and unwrapped formats
         const campaign = parsed.campaign ?? parsed;
         
         // Validate it has required fields
         if (!campaign.id || !campaign.name || !campaign.nodes) {
           throw new Error('Invalid campaign format');
         }
         
         return campaign as C;
       } catch (e) {
         throw new Error(`Failed to parse campaign data: ${e instanceof Error ? e.message : 'Unknown error'}`);
       }
     },
   };
 }