import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FileUploader } from '../../components/FileUploader';
import { describe, it, expect, vi } from 'vitest';

describe('FileUploader', () => {
  const mockOnFileUpload = vi.fn();

  beforeEach(() => {
    mockOnFileUpload.mockClear();
  });

  it('renders upload area correctly', () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    expect(screen.getByText('Upload PDF Document')).toBeInTheDocument();
    expect(screen.getByText('Choose File')).toBeInTheDocument();
  });

  it('shows file info when file is selected', async () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = screen.getByRole('input', { hidden: true });
    
    fireEvent.change(input, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.getByText('test.pdf')).toBeInTheDocument();
    });
  });

  it('calls onFileUpload when process button is clicked', async () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    
    fireEvent.change(input, { target: { files: [file] } });
    
    await waitFor(() => {
      const processButton = screen.getByText('Process with MinerU OCR');
      fireEvent.click(processButton);
      
      expect(mockOnFileUpload).toHaveBeenCalledWith(file);
    });
  });

  it('removes file when remove button is clicked', async () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    
    fireEvent.change(input, { target: { files: [file] } });
    
    await waitFor(() => {
      const removeButton = screen.getByRole('button', { name: /remove/i });
      fireEvent.click(removeButton);
      
      expect(screen.queryByText('test.pdf')).not.toBeInTheDocument();
      expect(screen.getByText('Upload PDF Document')).toBeInTheDocument();
    });
  });

  it('handles drag and drop', () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    const dropZone = screen.getByText('Upload PDF Document').closest('div');
    const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });
    
    fireEvent.dragEnter(dropZone!, {
      dataTransfer: { files: [file] },
    });
    
    expect(dropZone).toHaveClass('border-blue-500');
    
    fireEvent.drop(dropZone!, {
      dataTransfer: { files: [file] },
    });
    
    expect(screen.getByText('test.pdf')).toBeInTheDocument();
  });

  it('only accepts PDF files', () => {
    render(<FileUploader onFileUpload={mockOnFileUpload} />);
    
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.accept).toBe('.pdf');
  });
});
