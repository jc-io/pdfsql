import { ScrollArea } from './ui/scroll-area';
import { FileText } from 'lucide-react';

interface MarkdownViewerProps {
  markdown: string;
}

export function MarkdownViewer({ markdown }: MarkdownViewerProps) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-5 h-5 text-green-600 dark:text-green-400" />
        <h3>Markdown Output</h3>
      </div>

      <div className="bg-muted rounded-lg p-6 border border-border">
        <ScrollArea className="h-[500px]">
          <div className="pr-4">
            <pre className="whitespace-pre-wrap break-words">
              <code className="text-sm">{markdown}</code>
            </pre>
          </div>
        </ScrollArea>
      </div>

      <div className="mt-4 flex items-start gap-3 bg-green-50 dark:bg-green-950 rounded-lg p-4">
        <div className="w-1 h-full bg-green-500 rounded-full" />
        <div>
          <h4 className="text-green-900 dark:text-green-100 mb-1">
            OCR Complete
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            Successfully converted PDF to Markdown. Ready for entity extraction.
          </p>
        </div>
      </div>
    </div>
  );
}
