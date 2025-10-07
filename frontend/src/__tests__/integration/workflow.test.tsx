import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../../App';
import * as mockApi from '../../services/mockApi';

// Mock the API calls
vi.mock('../../services/mockApi');

describe('PDF Processing Workflow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('completes full workflow from upload to graph visualization', async () => {
    // Mock API responses
    vi.spyOn(mockApi, 'mockUploadDocument').mockResolvedValue({
      documentId: 'test-doc-123',
    });

    vi.spyOn(mockApi, 'mockGetProcessingStatus').mockResolvedValue({
      documentId: 'test-doc-123',
      status: 'completed',
      progress: 100,
      stage: 'complete',
    });

    vi.spyOn(mockApi, 'mockGetDocumentMarkdown').mockResolvedValue({
      markdown: '# Test Document\n\nTest content',
    });

    vi.spyOn(mockApi, 'mockExtractEntities').mockResolvedValue({
      jobId: 'job-456',
    });

    vi.spyOn(mockApi, 'mockGetExtractionStatus').mockResolvedValue({
      documentId: 'test-doc-123',
      status: 'completed',
      progress: 100,
      stage: 'complete',
    });

    vi.spyOn(mockApi, 'mockGetEntities').mockResolvedValue([
      { id: '1', label: 'Test Entity', type: 'concept', documentId: 'test-doc-123' },
    ]);

    vi.spyOn(mockApi, 'mockGetRelationships').mockResolvedValue([
      { id: 'r1', source: '1', target: '2', label: 'relates to', documentId: 'test-doc-123' },
    ]);

    render(<App />);

    // Step 1: Upload file
    expect(screen.getByText('Upload PDF Document')).toBeInTheDocument();

    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('test.pdf')).toBeInTheDocument();
    });

    const processButton = screen.getByText('Process with MinerU OCR');
    fireEvent.click(processButton);

    // Step 2: Wait for processing
    await waitFor(() => {
      expect(screen.getByText('Processing with MinerU OCR')).toBeInTheDocument();
    });

    // Step 3: View markdown
    await waitFor(
      () => {
        expect(screen.getByText('Markdown Output')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    const extractButton = screen.getByText('Extract Entities & Relationships');
    fireEvent.click(extractButton);

    // Step 4: Wait for extraction
    await waitFor(() => {
      expect(screen.getByText('Extracting Entities & Relationships')).toBeInTheDocument();
    });

    // Step 5: View graph
    await waitFor(
      () => {
        expect(screen.getByText('Knowledge Graph')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    expect(mockApi.mockUploadDocument).toHaveBeenCalled();
    expect(mockApi.mockGetEntities).toHaveBeenCalled();
    expect(mockApi.mockGetRelationships).toHaveBeenCalled();
  });

  it('handles processing errors gracefully', async () => {
    vi.spyOn(mockApi, 'mockUploadDocument').mockRejectedValue(
      new Error('Upload failed')
    );

    render(<App />);

    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    const processButton = await screen.findByText('Process with MinerU OCR');
    fireEvent.click(processButton);

    await waitFor(() => {
      expect(screen.getByText(/Upload failed/i)).toBeInTheDocument();
    });
  });

  it('allows user to start over after completion', async () => {
    // Setup successful workflow
    vi.spyOn(mockApi, 'mockUploadDocument').mockResolvedValue({
      documentId: 'test-doc-123',
    });

    vi.spyOn(mockApi, 'mockGetProcessingStatus').mockResolvedValue({
      documentId: 'test-doc-123',
      status: 'completed',
      progress: 100,
      stage: 'complete',
    });

    vi.spyOn(mockApi, 'mockGetDocumentMarkdown').mockResolvedValue({
      markdown: '# Test',
    });

    render(<App />);

    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    const processButton = await screen.findByText('Process with MinerU OCR');
    fireEvent.click(processButton);

    await waitFor(() => {
      expect(screen.getByText('Markdown Output')).toBeInTheDocument();
    });

    const startOverButton = screen.getByText('Start Over');
    fireEvent.click(startOverButton);

    expect(screen.getByText('Upload PDF Document')).toBeInTheDocument();
  });
});
