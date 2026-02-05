 /**
  * @module campaign-editor/lib/validation
  * @description Generic campaign validation utilities.
  * Validates campaign structure integrity including node connections,
  * prerequisites, reachability, and circular dependency detection.
  */
 
 import {
   BaseCampaign,
   BaseFlowNode,
   ValidationResult,
   ValidationError,
   ValidationWarning,
 } from '../types/base';
 
 /**
  * Validates a campaign's structural integrity.
  * This is the base validation that applies to all campaign types.
  * 
  * Checks performed:
  * 1. Start node exists and is valid
  * 2. All node references (success/failure paths) point to existing nodes
  * 3. All prerequisites reference existing nodes
  * 4. No circular prerequisite chains exist
  * 5. All nodes are reachable from the start
  * 6. No dead-end nodes (non-end nodes with no outgoing connections)
  * 7. At least one end node exists
  * 
  * @template N - Flow node type extending BaseFlowNode
  * @template C - Campaign type extending BaseCampaign
  * 
  * @param campaign - The campaign to validate
  * @returns ValidationResult with errors (blocking) and warnings (non-blocking)
  * 
  * @example
  * ```typescript
  * const result = validateCampaign(myCampaign);
  * 
  * if (!result.isValid) {
  *   console.error('Campaign has errors:');
  *   result.errors.forEach(e => console.error(`  - ${e.message}`));
  * }
  * 
  * if (result.warnings.length > 0) {
  *   console.warn('Campaign has warnings:');
  *   result.warnings.forEach(w => console.warn(`  - ${w.message}`));
  * }
  * ```
  */
 export function validateCampaign<N extends BaseFlowNode, C extends BaseCampaign<N>>(
   campaign: C
 ): ValidationResult {
   const errors: ValidationError[] = [];
   const warnings: ValidationWarning[] = [];
   
   const nodeMap = new Map(campaign.nodes.map(n => [n.id, n]));
   
   // 1. Check for start node
   if (!campaign.startNodeId) {
     errors.push({
       type: 'missing-start',
       message: 'Campaign has no start node defined',
     });
   } else if (!nodeMap.has(campaign.startNodeId)) {
     errors.push({
       type: 'missing-start',
       message: `Start node "${campaign.startNodeId}" does not exist`,
     });
   }
   
   // 2. Check each node for valid connections
   for (const node of campaign.nodes) {
     // Check nextOnSuccess references
     for (const successTarget of node.nextOnSuccess) {
       if (!nodeMap.has(successTarget)) {
         errors.push({
           type: 'invalid-branch',
           nodeId: node.id,
           message: `Node "${node.id}" references non-existent success target "${successTarget}"`,
         });
       }
     }
     
     // Check nextOnFailure reference
     if (
       typeof node.nextOnFailure === 'string' &&
       node.nextOnFailure !== 'retry' &&
       node.nextOnFailure !== 'end' &&
       !nodeMap.has(node.nextOnFailure)
     ) {
       errors.push({
         type: 'invalid-branch',
         nodeId: node.id,
         message: `Node "${node.id}" references non-existent failure target "${node.nextOnFailure}"`,
       });
     }
     
     // Check prerequisites
     for (const prereq of node.prerequisites) {
       if (!nodeMap.has(prereq)) {
         errors.push({
           type: 'missing-node',
           nodeId: node.id,
           message: `Node "${node.id}" has prerequisite "${prereq}" that doesn't exist`,
         });
       }
     }
   }
   
   // 3. Check for circular prerequisites (would cause deadlock)
   const circularNodes = findCircularPrerequisites(campaign.nodes);
   for (const nodeId of circularNodes) {
     errors.push({
       type: 'circular-required',
       nodeId,
       message: `Node "${nodeId}" is part of a circular prerequisite chain`,
     });
   }
   
   // 4. Find orphaned nodes (not reachable from start)
   const reachableNodes = findReachableNodes(campaign.nodes, campaign.startNodeId);
   for (const node of campaign.nodes) {
     if (!reachableNodes.has(node.id) && !node.isStartNode) {
       warnings.push({
         type: 'unreachable-node',
         nodeId: node.id,
         message: `Node "${node.id}" is not reachable from the start node`,
       });
     }
   }
   
   // 5. Check for dead-ends (non-end nodes with no connections)
   for (const node of campaign.nodes) {
     if (
       !node.isEndNode &&
       node.nextOnSuccess.length === 0 &&
       node.nextOnFailure !== 'retry'
     ) {
       warnings.push({
         type: 'dead-end',
         nodeId: node.id,
         message: `Node "${node.id}" has no outgoing connections and is not marked as an end node`,
       });
     }
   }
   
   // 6. Check that at least one end node exists
   const hasEndNode = campaign.nodes.some(n => n.isEndNode);
   if (!hasEndNode) {
     warnings.push({
       type: 'dead-end',
       message: 'Campaign has no end nodes - players cannot complete it',
     });
   }
   
   return {
     isValid: errors.length === 0,
     errors,
     warnings,
   };
 }
 
 /**
  * Finds nodes that are part of circular prerequisite chains.
  * Uses depth-first search with cycle detection.
  * 
  * @internal
  * @param nodes - Array of all campaign nodes
  * @returns Set of node IDs that are part of circular dependencies
  */
 function findCircularPrerequisites<N extends BaseFlowNode>(nodes: N[]): Set<string> {
   const circular = new Set<string>();
   const nodeMap = new Map(nodes.map(n => [n.id, n]));
   
   function hasCycle(nodeId: string, visited: Set<string>, path: Set<string>): boolean {
     if (path.has(nodeId)) {
       return true; // Found cycle
     }
     if (visited.has(nodeId)) {
       return false; // Already checked, no cycle from here
     }
     
     visited.add(nodeId);
     path.add(nodeId);
     
     const node = nodeMap.get(nodeId);
     if (node) {
       for (const prereq of node.prerequisites) {
         if (hasCycle(prereq, visited, path)) {
           circular.add(nodeId);
           return true;
         }
       }
     }
     
     path.delete(nodeId);
     return false;
   }
   
   for (const node of nodes) {
     hasCycle(node.id, new Set(), new Set());
   }
   
   return circular;
 }
 
 /**
  * Finds all nodes reachable from a starting node by following
  * success and failure paths.
  * 
  * @internal
  * @param nodes - Array of all campaign nodes
  * @param startId - ID of the starting node
  * @returns Set of reachable node IDs
  */
 function findReachableNodes<N extends BaseFlowNode>(nodes: N[], startId: string): Set<string> {
   const reachable = new Set<string>();
   const nodeMap = new Map(nodes.map(n => [n.id, n]));
   
   function visit(nodeId: string) {
     if (reachable.has(nodeId)) return;
     reachable.add(nodeId);
     
     const node = nodeMap.get(nodeId);
     if (!node) return;
     
     // Follow success paths
     for (const next of node.nextOnSuccess) {
       visit(next);
     }
     
     // Follow failure path
     if (
       typeof node.nextOnFailure === 'string' &&
       node.nextOnFailure !== 'retry' &&
       node.nextOnFailure !== 'end'
     ) {
       visit(node.nextOnFailure);
     }
   }
   
   visit(startId);
   return reachable;
 }