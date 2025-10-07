// API Service for connecting to Kotlin/Ktor backend
// Update the BASE_URL to point to your deployed Kotlin/Ktor service

const getBaseUrl = () => {
  try {
    return import.meta.env?.VITE_API_URL || 'http://localhost:8080/api';
  } catch {
    return 'http://localhost:8080/api';
  }
};

const BASE_URL = getBaseUrl();

export interface Document {
  id: string;
  filename: string;
  status: 'uploaded' | 'processing' | 'completed' | 'failed';
  markdown?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Entity {
  id: string;
  label: string;
  type: string;
  documentId: string;
}

export interface Relationship {
  id: string;
  source: string;
  target: string;
  label: string;
  documentId: string;
}

export interface ProcessingStatus {
  documentId: string;
  status: string;
  progress: number;
  stage: 'ocr' | 'extraction' | 'complete' | 'error';
  message?: string;
}

/**
 * Upload a PDF file to the backend for processing
 */
export async function uploadDocument(file: File): Promise<{ documentId: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${BASE_URL}/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get the processing status of a document
 */
export async function getProcessingStatus(documentId: string): Promise<ProcessingStatus> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}/status`);

  if (!response.ok) {
    throw new Error(`Failed to get status: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get the markdown output for a processed document
 */
export async function getDocumentMarkdown(documentId: string): Promise<{ markdown: string }> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}/markdown`);

  if (!response.ok) {
    throw new Error(`Failed to get markdown: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Trigger entity extraction for a document
 */
export async function extractEntities(documentId: string): Promise<{ jobId: string }> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}/extract`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`Extraction failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get extracted entities for a document
 */
export async function getEntities(documentId: string): Promise<Entity[]> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}/entities`);

  if (!response.ok) {
    throw new Error(`Failed to get entities: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get extracted relationships for a document
 */
export async function getRelationships(documentId: string): Promise<Relationship[]> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}/relationships`);

  if (!response.ok) {
    throw new Error(`Failed to get relationships: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get all documents
 */
export async function getDocuments(): Promise<Document[]> {
  const response = await fetch(`${BASE_URL}/documents`);

  if (!response.ok) {
    throw new Error(`Failed to get documents: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Delete a document
 */
export async function deleteDocument(documentId: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/documents/${documentId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`Failed to delete document: ${response.statusText}`);
  }
}

/**
 * Poll for processing status until complete
 */
export async function pollProcessingStatus(
  documentId: string,
  onProgress: (status: ProcessingStatus) => void,
  intervalMs: number = 2000
): Promise<ProcessingStatus> {
  return new Promise((resolve, reject) => {
    const poll = async () => {
      try {
        const status = await getProcessingStatus(documentId);
        onProgress(status);

        if (status.stage === 'complete') {
          resolve(status);
        } else if (status.stage === 'error') {
          reject(new Error(status.message || 'Processing failed'));
        } else {
          setTimeout(poll, intervalMs);
        }
      } catch (error) {
        reject(error);
      }
    };

    poll();
  });
}
