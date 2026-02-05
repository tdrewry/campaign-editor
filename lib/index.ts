 // Public library exports for the Campaign Editor module
 
 export { createAdapter } from './createAdapter';
 export { createLocalStorageAdapter } from './storage';
 export { validateCampaign } from './validation';
 
 // Campaign management
 export {
   createCampaignManager,
   createLocalProgressStorage,
   createEmptyProgress,
   type CampaignManager,
   type CampaignManagerOptions,
   type CampaignProgress,
   type ProgressStorageAdapter,
 } from './campaignManager';
 
 // Procedural generation utilities
 export {
   generateGenericTerrain,
   addCluster,
   addBuilding,
   classifyTerrainTypes,
   rand,
   randFloat,
   pickRandom,
   setSeed,
   type ProceduralConfig,
   type ProceduralResult,
   type GenerationDensity,
   type GenerationStyle,
   type TerrainCategory,
   type ClassifiedTerrain,
   DEFAULT_PROCEDURAL_CONFIG,
 } from './proceduralGeneration';