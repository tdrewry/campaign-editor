 /**
  * @module campaign-editor/hooks/useLancerAdapter
  * @description React hooks and contexts for using adapters in components.
  */
 
 import { createContext, useContext, useMemo } from 'react';
 import { createLancerAdapter, LANCER_TERRAIN_TYPES, LANCER_PROCEDURAL_TEMPLATES } from '../adapters/lancer';
 import type { CampaignEditorAdapter } from '../types/adapter';
 import type { BaseTerrainType, BaseNodeData, BaseFlowNode, BaseCampaign } from '../types/base';
 import type { TerrainType } from '@/types/game';
 
 /**
  * Type for the Lancer adapter
  */
 export type LancerAdapter = CampaignEditorAdapter<
   TerrainType,
   BaseTerrainType,
   BaseNodeData<TerrainType>,
   BaseFlowNode<BaseNodeData<TerrainType>>,
   BaseCampaign<BaseFlowNode<BaseNodeData<TerrainType>>>
 >;
 
 /**
  * Generic adapter type for any game adapter
  */
 export type GenericAdapter = CampaignEditorAdapter<
   string,
   BaseTerrainType,
   BaseNodeData<string>,
   BaseFlowNode<BaseNodeData<string>>,
   BaseCampaign<BaseFlowNode<BaseNodeData<string>>>
 >;
 
 /**
  * Context for providing any adapter to child components (generic)
  */
 export const LancerAdapterContext = createContext<GenericAdapter | null>(null);
 
 /**
  * Hook to get the adapter from context
  * 
  * @throws Error if used outside of LancerAdapterProvider
  * @returns The adapter instance
  */
 export function useLancerAdapter(): GenericAdapter {
   const adapter = useContext(LancerAdapterContext);
   if (!adapter) {
     throw new Error('useLancerAdapter must be used within a LancerAdapterProvider');
   }
   return adapter;
 }
 
 /**
  * Hook to get or create a Lancer adapter (for top-level components)
  * 
  * @returns A memoized Lancer adapter instance
  */
 export function useCreateLancerAdapter(): LancerAdapter {
   return useMemo(() => createLancerAdapter(), []);
 }
 
 /**
  * Re-export terrain types and templates for convenience
  */
 export { LANCER_TERRAIN_TYPES, LANCER_PROCEDURAL_TEMPLATES };