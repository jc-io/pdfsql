import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  uploadDocument,
  getProcessingStatus,
  getDocumentMarkdown,
  extractEntities,
  getEntities,
  getRelationships,
  pollProcessingStatus,
} from '../../services/api';

// Mock fetch
global.fetch = vi.fn();

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('uploadDocument', () => {
    it('uploads a file successfully', async () => {
      const mockDocumentId = 'test-doc-123';
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ documentId: mockDocumentId }),
      });

      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
      const result = await uploadDocument(file);

      expect(result.documentId).toBe(mockDocumentId);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/documents/upload'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('throws error on upload failure', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Bad Request',
      });

      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });

      await expect(uploadDocument(file)).rejects.toThrow('Upload failed');
    });
  });

  describe('getProcessingStatus', () => {
    it('retrieves processing status', async () => {
      const mockStatus = {
        documentId: 'test-doc-123',
        status: 'processing',
        progress: 50,
        stage: 'ocr',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockStatus,
      });

      const result = await getProcessingStatus('test-doc-123');

      expect(result).toEqual(mockStatus);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/documents/test-doc-123/status')
      );
    });
  });

  describe('getDocumentMarkdown', () => {
    it('retrieves markdown content', async () => {
      const mockMarkdown = { markdown: '# Test Document' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockMarkdown,
      });

      const result = await getDocumentMarkdown('test-doc-123');

      expect(result.markdown).toBe('# Test Document');
    });
  });

  describe('extractEntities', () => {
    it('triggers entity extraction', async () => {
      const mockJobId = { jobId: 'job-456' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockJobId,
      });

      const result = await extractEntities('test-doc-123');

      expect(result.jobId).toBe('job-456');
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/documents/test-doc-123/extract'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
  });

  describe('getEntities', () => {
    it('retrieves extracted entities', async () => {
      const mockEntities = [
        { id: '1', label: 'Machine Learning', type: 'concept', documentId: 'test-doc-123' },
        { id: '2', label: 'AI', type: 'concept', documentId: 'test-doc-123' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEntities,
      });

      const result = await getEntities('test-doc-123');

      expect(result).toHaveLength(2);
      expect(result[0].label).toBe('Machine Learning');
    });
  });

  describe('getRelationships', () => {
    it('retrieves extracted relationships', async () => {
      const mockRelationships = [
        { id: 'r1', source: '1', target: '2', label: 'subset of', documentId: 'test-doc-123' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockRelationships,
      });

      const result = await getRelationships('test-doc-123');

      expect(result).toHaveLength(1);
      expect(result[0].label).toBe('subset of');
    });
  });

  describe('pollProcessingStatus', () => {
    it('polls until completion', async () => {
      const mockStatuses = [
        { documentId: 'test-doc-123', status: 'processing', progress: 30, stage: 'ocr' },
        { documentId: 'test-doc-123', status: 'processing', progress: 60, stage: 'ocr' },
        { documentId: 'test-doc-123', status: 'completed', progress: 100, stage: 'complete' },
      ];

      let callCount = 0;
      (global.fetch as any).mockImplementation(() => {
        const status = mockStatuses[callCount++];
        return Promise.resolve({
          ok: true,
          json: async () => status,
        });
      });

      const onProgress = vi.fn();
      const result = await pollProcessingStatus('test-doc-123', onProgress, 10);

      expect(result.stage).toBe('complete');
      expect(onProgress).toHaveBeenCalledTimes(3);
    });

    it('rejects on error stage', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          documentId: 'test-doc-123',
          status: 'failed',
          progress: 0,
          stage: 'error',
          message: 'Processing failed',
        }),
      });

      const onProgress = vi.fn();

      await expect(
        pollProcessingStatus('test-doc-123', onProgress, 10)
      ).rejects.toThrow('Processing failed');
    });
  });
});
