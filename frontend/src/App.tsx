import { useState, useEffect } from 'react';
import { FileUploader } from './components/FileUploader';
import { MarkdownViewer } from './components/MarkdownViewer';
import { GraphVisualizer } from './components/GraphVisualizer';
import { Dashboard } from './components/Dashboard';
import { Progress } from './components/ui/progress';
import { Button } from './components/ui/button';
import { Alert, AlertDescription } from './components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { FileText, GitBranch, Network, Upload, AlertCircle, BarChart3 } from 'lucide-react';
import * as realApi from './services/realApi';
import type { Entity, Relationship, Document } from './services/api';

// Define workflow stages
type Stage = 'upload' | 'processing' | 'markdown' | 'extracting' | 'graph';
type View = 'workflow' | 'dashboard';

export default function App() {
  const [view, setView] = useState<View>('workflow');
  const [stage, setStage] = useState<Stage>('upload');
  const [markdown, setMarkdown] = useState('');
  const [entities, setEntities] = useState<Entity[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [currentDocumentId, setCurrentDocumentId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [currentFilename, setCurrentFilename] = useState('');
  const [documents, setDocuments] = useState<Document[]>([]);

  // Polling intervals
  const pollIntervalMs = 500;

  // Handle file upload
  const handleFileUpload = async (file: File) => {
    try {
      setError(null);
      setStage('processing');
      setProcessingProgress(0);
      setCurrentFilename(file.name);

      // Upload document
      const { documentId } = await realApi.uploadDocument(file);
      setCurrentDocumentId(documentId);

      // Poll for processing status
      const interval = setInterval(async () => {
        try {
          const status = await realApi.getProcessingStatus(documentId);
          setProcessingProgress(status.progress);

          if (status.stage === 'complete') {
            clearInterval(interval);
            const { markdown } = await realApi.getDocumentMarkdown(documentId);
            setMarkdown(markdown);
            setStage('markdown');
          }
        } catch (err) {
          clearInterval(interval);
          setError((err as Error).message || 'Processing failed');
          setStage('upload');
        }
      }, pollIntervalMs);
    } catch (err) {
      setError((err as Error).message || 'Upload failed');
      setStage('upload');
    }
  };

  // Handle entity extraction
  const handleExtractEntities = async () => {
    if (!currentDocumentId) return;
    try {
      setError(null);
      setStage('extracting');
      setProcessingProgress(0);

      await realApi.extractEntities(currentDocumentId);

      const interval = setInterval(async () => {
        try {
          const status = await realApi.getProcessingStatus(currentDocumentId);
          setProcessingProgress(status.progress);

          if (status.stage === 'complete') {
            clearInterval(interval);
            const [entitiesData, relationshipsData] = await Promise.all([
              realApi.getEntities(currentDocumentId),
              realApi.getRelationships(currentDocumentId),
            ]);
            setEntities(entitiesData);
            setRelationships(relationshipsData);
            setStage('graph');
          }
        } catch (err) {
          clearInterval(interval);
          setError((err as Error).message || 'Extraction failed');
          setStage('markdown');
        }
      }, pollIntervalMs);
    } catch (err) {
      setError((err as Error).message || 'Failed to start extraction');
      setStage('markdown');
    }
  };

  // Reset workflow
  const handleReset = () => {
    setStage('upload');
    setMarkdown('');
    setEntities([]);
    setRelationships([]);
    setProcessingProgress(0);
    setCurrentDocumentId('');
    setError(null);
    setCurrentFilename('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-2">PDF to Knowledge Graph</h1>
          <p className="text-muted-foreground">
            Extract entities and relationships from PDF documents using OCR and NLP
          </p>
        </div>

        {/* View Tabs */}
        <Tabs value={view} onValueChange={(v) => setView(v as View)} className="mb-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
            <TabsTrigger value="workflow" className="flex items-center gap-2">
              <Upload className="w-4 h-4" /> Workflow
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Error Alert */}
        {error && view === 'workflow' && (
          <Alert variant="destructive" className="mb-6 max-w-2xl mx-auto">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Dashboard View */}
        {view === 'dashboard' && <Dashboard documents={documents} onViewDocument={() => setView('workflow')} />}

        {/* Workflow View */}
        {view === 'workflow' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            {stage === 'upload' && <FileUploader onFileUpload={handleFileUpload} />}

            {stage === 'processing' && (
              <div className="py-12 text-center">
                <div className="mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
                    <FileText className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-pulse" />
                  </div>
                  <h3 className="mb-2">Processing PDF → Markdown</h3>
                  {currentFilename && <p className="text-sm text-muted-foreground mt-2">{currentFilename}</p>}
                </div>
                <div className="max-w-md mx-auto">
                  <Progress value={processingProgress} className="mb-2" />
                  <p className="text-sm text-muted-foreground">{processingProgress}%</p>
                </div>
              </div>
            )}

            {stage === 'markdown' && (
              <div>
                <MarkdownViewer markdown={markdown} />
                <div className="mt-6 flex justify-center gap-4">
                  <Button variant="outline" onClick={handleReset}>Start Over</Button>
                  <Button onClick={handleExtractEntities}>Extract Entities & Relationships</Button>
                </div>
              </div>
            )}

            {stage === 'extracting' && (
              <div className="py-12 text-center">
                <div className="mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-full mb-4">
                    <GitBranch className="w-8 h-8 text-purple-600 dark:text-purple-400 animate-pulse" />
                  </div>
                  <h3 className="mb-2">Extracting Entities & Relationships</h3>
                </div>
                <div className="max-w-md mx-auto">
                  <Progress value={processingProgress} className="mb-2" />
                  <p className="text-sm text-muted-foreground">{processingProgress}%</p>
                </div>
              </div>
            )}

            {stage === 'graph' && (
              <div>
                <GraphVisualizer entities={entities} relationships={relationships} markdown={markdown} />
                <div className="mt-6 flex justify-center">
                  <Button variant="outline" onClick={handleReset}>Process Another Document</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
