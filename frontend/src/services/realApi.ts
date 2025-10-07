// services/realApi.ts
const BASE_URL = "http://localhost:8080";

export async function uploadDocument(file: File): Promise<{ documentId: string }> {
    const formData = new FormData();
    formData.append("file", file);
  
    const res = await fetch(`${BASE_URL}/documents`, {
      method: "POST",
      body: formData,
    });
  
    if (!res.ok) throw new Error(`Upload failed: ${res.status} ${res.statusText}`);
    return res.json();
  }

export async function getProcessingStatus(documentId: string): Promise<{ progress: number; stage: string }> {
  const res = await fetch(`${BASE_URL}/documents/${documentId}/status`);
  if (!res.ok) throw new Error("Failed to get processing status");
  return res.json();
}

export async function getDocumentMarkdown(documentId: string): Promise<{ markdown: string }> {
  const res = await fetch(`${BASE_URL}/documents/${documentId}/markdown`);
  if (!res.ok) throw new Error("Failed to get document markdown");
  return res.json();
}

export async function extractEntities(documentId: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/documents/${documentId}/extract`, { method: "POST" });
  if (!res.ok) throw new Error("Failed to start entity extraction");
}

export async function getEntities(documentId: string): Promise<any[]> {
  const res = await fetch(`${BASE_URL}/documents/${documentId}/entities`);
  if (!res.ok) throw new Error("Failed to fetch entities");
  return res.json();
}

export async function getRelationships(documentId: string): Promise<any[]> {
  const res = await fetch(`${BASE_URL}/documents/${documentId}/relationships`);
  if (!res.ok) throw new Error("Failed to fetch relationships");
  return res.json();
}
