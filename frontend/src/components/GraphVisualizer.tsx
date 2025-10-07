import { useCallback, useState } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Connection,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Network, List, FileText } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

interface GraphVisualizerProps {
  entities: Array<{ id: string; label: string; type: string }>;
  relationships: Array<{ source: string; target: string; label: string }>;
  markdown: string;
}

const typeColors: Record<string, string> = {
  concept: '#3b82f6',
  technique: '#8b5cf6',
  technology: '#ec4899',
  architecture: '#f59e0b',
  method: '#10b981',
  framework: '#06b6d4',
  application: '#f97316',
};

export function GraphVisualizer({ entities, relationships, markdown }: GraphVisualizerProps) {
  const [selectedNode, setSelectedNode] = useState<any>(null);

  // Convert entities to nodes
  const initialNodes: Node[] = entities.map((entity, index) => {
    const angle = (index / entities.length) * 2 * Math.PI;
    const radius = 250;
    
    return {
      id: entity.id,
      type: 'default',
      data: { 
        label: entity.label,
        type: entity.type,
      },
      position: {
        x: 400 + radius * Math.cos(angle),
        y: 300 + radius * Math.sin(angle),
      },
      style: {
        background: typeColors[entity.type] || '#6b7280',
        color: 'white',
        border: 'none',
        borderRadius: '8px',
        padding: '10px 16px',
      },
    };
  });

  // Convert relationships to edges
  const initialEdges: Edge[] = relationships.map((rel, index) => ({
    id: `e${index}`,
    source: rel.source,
    target: rel.target,
    label: rel.label,
    type: 'smoothstep',
    animated: true,
    style: { stroke: '#94a3b8' },
    labelStyle: { fill: '#64748b', fontSize: 10 },
  }));

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_event: any, node: Node) => {
    const entity = entities.find(e => e.id === node.id);
    setSelectedNode(entity);
  }, [entities]);

  return (
    <div>
      <Tabs defaultValue="graph" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4">
          <TabsTrigger value="graph" className="flex items-center gap-2">
            <Network className="w-4 h-4" />
            Knowledge Graph
          </TabsTrigger>
          <TabsTrigger value="entities" className="flex items-center gap-2">
            <List className="w-4 h-4" />
            Entities
          </TabsTrigger>
          <TabsTrigger value="markdown" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Markdown
          </TabsTrigger>
        </TabsList>

        <TabsContent value="graph">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <Card>
                <CardContent className="p-0">
                  <div className="h-[600px] rounded-lg overflow-hidden">
                    <ReactFlow
                      nodes={nodes}
                      edges={edges}
                      onNodesChange={onNodesChange}
                      onEdgesChange={onEdgesChange}
                      onConnect={onConnect}
                      onNodeClick={onNodeClick}
                      fitView
                    >
                      <Background />
                      <Controls />
                      <MiniMap 
                        nodeColor={(node) => {
                          const entity = entities.find(e => e.id === node.id);
                          return entity ? typeColors[entity.type] || '#6b7280' : '#6b7280';
                        }}
                      />
                      <Panel position="top-left" className="bg-white dark:bg-gray-800 rounded-lg p-2 shadow-lg">
                        <div className="text-sm">
                          <span className="text-muted-foreground">Entities:</span> {entities.length} | 
                          <span className="text-muted-foreground"> Relationships:</span> {relationships.length}
                        </div>
                      </Panel>
                    </ReactFlow>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Legend</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(typeColors).map(([type, color]) => (
                      <div key={type} className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: color }}
                        />
                        <span className="capitalize text-sm">{type}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {selectedNode && (
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Selected Entity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm text-muted-foreground">Name</label>
                        <p>{selectedNode.label}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Type</label>
                        <div className="mt-1">
                          <Badge style={{ backgroundColor: typeColors[selectedNode.type] }}>
                            {selectedNode.type}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Connections</label>
                        <p>
                          {relationships.filter(
                            r => r.source === selectedNode.id || r.target === selectedNode.id
                          ).length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="entities">
          <Card>
            <CardHeader>
              <CardTitle>Extracted Entities ({entities.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <div className="space-y-4 pr-4">
                  {entities.map((entity) => {
                    const connections = relationships.filter(
                      r => r.source === entity.id || r.target === entity.id
                    );
                    
                    return (
                      <div 
                        key={entity.id}
                        className="border rounded-lg p-4 hover:bg-muted transition-colors cursor-pointer"
                        onClick={() => setSelectedNode(entity)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4>{entity.label}</h4>
                          <Badge style={{ backgroundColor: typeColors[entity.type] }}>
                            {entity.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {connections.length} {connections.length === 1 ? 'connection' : 'connections'}
                        </p>
                        {connections.length > 0 && (
                          <div className="mt-3 space-y-1">
                            {connections.slice(0, 3).map((conn, idx) => {
                              const targetEntity = entities.find(
                                e => e.id === (conn.source === entity.id ? conn.target : conn.source)
                              );
                              return (
                                <p key={idx} className="text-xs text-muted-foreground">
                                  {conn.label} {targetEntity?.label}
                                </p>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="markdown">
          <Card>
            <CardHeader>
              <CardTitle>Original Markdown</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <div className="pr-4">
                  <pre className="whitespace-pre-wrap break-words">
                    <code className="text-sm">{markdown}</code>
                  </pre>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
