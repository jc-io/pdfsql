import { useCallback, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { Button } from './ui/button';

interface FileUploaderProps {
  onFileUpload: (file: File) => void;
}

export function FileUploader({ onFileUpload }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        setSelectedFile(file);
      }
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleProcess = () => {
    //console.log("Hello, world!"); // Logs a string
    if (selectedFile) {
      onFileUpload(selectedFile);
      
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
  };

  return (
    <div className="max-w-2xl mx-auto">
      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`
            relative border-2 border-dashed rounded-lg p-12 text-center transition-colors
            ${dragActive 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' 
              : 'border-border hover:border-blue-400 dark:hover:border-blue-600'
            }
          `}
        >
          <input
            type="file"
            id="file-upload"
            accept=".pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
              <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            
            <div>
              <h3 className="mb-2">Upload PDF Document</h3>
              <p className="text-muted-foreground mb-4">
                Drag and drop your PDF file here, or click to browse
              </p>
            </div>

            <label htmlFor="file-upload">
              <Button asChild>
                <span>Choose File</span>
              </Button>
            </label>

            <p className="text-sm text-muted-foreground">
              Supports: PDF files only
            </p>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="mb-1 truncate">{selectedFile.name}</h4>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>

            <button
              onClick={handleRemove}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-6 flex justify-center">
            <Button onClick={handleProcess} className="w-full sm:w-auto">
              Process with MinerU OCR
            </Button>
          </div>
        </div>
      )}

      <div className="mt-8 bg-blue-50 dark:bg-blue-950 rounded-lg p-4">
        <h4 className="mb-2">How it works:</h4>
        <ol className="space-y-2 text-sm text-muted-foreground">
          <li>1. Upload your PDF document</li>
          <li>2. MinerU OCR extracts text and structure to Markdown</li>
          <li>3. NLP model identifies entities and relationships</li>
          <li>4. Interactive knowledge graph visualization</li>
        </ol>
      </div>
    </div>
  );
}
