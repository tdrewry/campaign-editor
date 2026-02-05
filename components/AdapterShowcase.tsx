 // AdapterShowcase - Visual comparison of different adapters
 // 
 // This component renders terrain palettes from multiple adapters
 // side-by-side to demonstrate the campaign editor's flexibility.
 
 import React, { useState } from 'react';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 import { Badge } from '@/components/ui/badge';
 import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
 import { ScrollArea } from '@/components/ui/scroll-area';
 import { CampaignEditorAdapter } from '../types/adapter';
 import { BaseTerrainType, BaseFlowNode, BaseNodeData, BaseCampaign } from '../types/base';
 
 interface AdapterInfo {
   name: string;
   adapter: CampaignEditorAdapter<string, BaseTerrainType, BaseNodeData, BaseFlowNode, BaseCampaign>;
 }
 
 interface AdapterShowcaseProps {
   adapters: AdapterInfo[];
 }
 
 export function AdapterShowcase({ adapters }: AdapterShowcaseProps) {
   const [selectedAdapter, setSelectedAdapter] = useState(adapters[0]?.name || '');
   
   return (
     <div className="w-full p-4 space-y-4">
       <h2 className="text-2xl font-bold text-foreground">Campaign Editor Adapters</h2>
       <p className="text-muted-foreground">
         Demonstrating the module's flexibility with {adapters.length} different game adapters.
       </p>
       
       <Tabs value={selectedAdapter} onValueChange={setSelectedAdapter} className="w-full">
         <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${adapters.length}, 1fr)` }}>
           {adapters.map((info) => (
             <TabsTrigger key={info.name} value={info.name}>
               {info.adapter.labels?.campaign || info.name}
             </TabsTrigger>
           ))}
         </TabsList>
         
         {adapters.map((info) => (
           <TabsContent key={info.name} value={info.name} className="space-y-4">
             <AdapterDetails info={info} />
           </TabsContent>
         ))}
       </Tabs>
     </div>
   );
 }
 
 function AdapterDetails({ info }: { info: AdapterInfo }) {
   const { adapter, name } = info;
   
   return (
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
       {/* Terrain Types */}
       <Card>
         <CardHeader className="pb-2">
           <CardTitle className="text-lg flex items-center gap-2">
             {adapter.labels?.terrain || 'Terrain'} Types
             <Badge variant="secondary">{adapter.terrainTypes.length}</Badge>
           </CardTitle>
         </CardHeader>
         <CardContent>
           <ScrollArea className="h-[300px]">
             <div className="grid grid-cols-2 gap-2">
               {adapter.terrainTypes.map((terrain) => (
                 <div
                   key={terrain.id}
                   className="flex items-center gap-2 p-2 rounded-md border border-border bg-card"
                 >
                   <div
                     className="w-8 h-8 rounded border border-border flex-shrink-0"
                     style={{ backgroundColor: terrain.color }}
                   />
                   <div className="min-w-0 flex-1">
                     <div className="font-medium text-sm truncate">{terrain.name}</div>
                     <div className="flex flex-wrap gap-1 mt-1">
                       {terrain.isImpassable && (
                         <Badge variant="destructive" className="text-[10px] px-1 py-0">Block</Badge>
                       )}
                       {terrain.isDangerous && (
                         <Badge variant="destructive" className="text-[10px] px-1 py-0">Danger</Badge>
                       )}
                       {terrain.providesHardCover && (
                         <Badge variant="secondary" className="text-[10px] px-1 py-0">Hard</Badge>
                       )}
                       {terrain.providesSoftCover && (
                         <Badge variant="secondary" className="text-[10px] px-1 py-0">Soft</Badge>
                       )}
                       {terrain.movementCost && terrain.movementCost > 1 && (
                         <Badge variant="outline" className="text-[10px] px-1 py-0">
                           ×{terrain.movementCost}
                         </Badge>
                       )}
                     </div>
                   </div>
                 </div>
               ))}
             </div>
           </ScrollArea>
         </CardContent>
       </Card>
       
       {/* Procedural Templates */}
       <Card>
         <CardHeader className="pb-2">
           <CardTitle className="text-lg flex items-center gap-2">
             Procedural Templates
             <Badge variant="secondary">{adapter.proceduralTemplates?.length || 0}</Badge>
           </CardTitle>
         </CardHeader>
         <CardContent>
           <ScrollArea className="h-[300px]">
             <div className="space-y-2">
               {adapter.proceduralTemplates?.map((template) => (
                 <div
                   key={template.id}
                   className="p-3 rounded-md border border-border bg-card"
                 >
                   <div className="font-medium">{template.name}</div>
                   <div className="text-sm text-muted-foreground mt-1">
                     {template.description}
                   </div>
                 </div>
               )) || (
                 <div className="text-muted-foreground text-sm">
                   No procedural templates configured
                 </div>
               )}
             </div>
           </ScrollArea>
         </CardContent>
       </Card>
       
       {/* Grid Configuration */}
       <Card>
         <CardHeader className="pb-2">
           <CardTitle className="text-lg">Grid Defaults</CardTitle>
         </CardHeader>
         <CardContent>
           <div className="grid grid-cols-2 gap-3 text-sm">
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Width:</span>{' '}
               <span className="font-medium">{adapter.gridDefaults?.width || 40}</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Height:</span>{' '}
               <span className="font-medium">{adapter.gridDefaults?.height || 40}</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Cell Size:</span>{' '}
               <span className="font-medium">{adapter.gridDefaults?.cellSize || 20}px</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Isometric:</span>{' '}
               <span className="font-medium">{adapter.gridDefaults?.isometric ? 'Yes' : 'No'}</span>
             </div>
           </div>
         </CardContent>
       </Card>
       
       {/* Labels & Theme */}
       <Card>
         <CardHeader className="pb-2">
           <CardTitle className="text-lg">Terminology & Theme</CardTitle>
         </CardHeader>
         <CardContent className="space-y-3">
           <div className="grid grid-cols-2 gap-2 text-sm">
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Campaign:</span>{' '}
               <span className="font-medium">{adapter.labels?.campaign || 'Campaign'}</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Node:</span>{' '}
               <span className="font-medium">{adapter.labels?.node || 'Node'}</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Terrain:</span>{' '}
               <span className="font-medium">{adapter.labels?.terrain || 'Terrain'}</span>
             </div>
             <div className="p-2 rounded bg-muted">
               <span className="text-muted-foreground">Objective:</span>{' '}
               <span className="font-medium">{adapter.labels?.objective || 'Objective'}</span>
             </div>
           </div>
           
           {adapter.theme && (
             <div className="flex items-center gap-2 pt-2">
               <span className="text-sm text-muted-foreground">Accent:</span>
               <div
                 className="w-6 h-6 rounded border border-border"
                 style={{ backgroundColor: adapter.theme.accentColor }}
               />
               <span className="text-xs font-mono">{adapter.theme.accentColor}</span>
             </div>
           )}
         </CardContent>
       </Card>
     </div>
   );
 }