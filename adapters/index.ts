 // Adapter exports
 
 // Lancer RPG adapter (mech combat)
 export {
   createLancerAdapter,
   LANCER_TERRAIN_TYPES,
   LANCER_PROCEDURAL_TEMPLATES,
   storyCampaignToGeneric,
   storyNodeToGeneric,
   genericToStoryCampaign,
   genericToStoryNode,
 } from './lancer';
 
 // Fantasy Dungeon Crawler adapter (example)
 export {
   createFantasyDungeonAdapter,
   FANTASY_TERRAIN_TYPES,
   FANTASY_PROCEDURAL_TEMPLATES,
   type FantasyTerrainId,
 } from './fantasy-dungeon';
 
 // Sci-Fi Space Station adapter (example)
 export {
   createSciFiStationAdapter,
   SCIFI_TERRAIN_TYPES,
   SCIFI_PROCEDURAL_TEMPLATES,
   type SciFiTerrainId,
 } from './scifi-station';