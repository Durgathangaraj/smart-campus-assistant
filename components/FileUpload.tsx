import { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { extractText, chunkText, generateId, type ExtractedDocument } from '@/lib/documentExtract';
import { vectorStore } from '@/lib/vectorStore';
import { useToast } from '@/hooks/use-toast';

interface FileUploadProps {
  onDocumentAdded: (doc: ExtractedDocument) => void;
  documents: ExtractedDocument[];
}

export function FileUpload({ onDocumentAdded, documents }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingFile, setProcessingFile] = useState<string | null>(null);
  const { toast } = useToast();

  const processFile = async (file: File) => {
    const supportedTypes = ['pdf', 'docx', 'pptx', 'txt', 'md'];
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    if (!extension || !supportedTypes.includes(extension)) {
      toast({
        title: "Unsupported file type",
        description: `Please upload PDF, DOCX, PPTX, TXT, or MD files.`,
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setProcessingFile(file.name);

    try {
      // Extract text
      const content = await extractText(file);
      
      if (!content.trim()) {
        throw new Error('No text could be extracted from this file');
      }

      // Create chunks
      const chunks = chunkText(content);
      
      // Create document
      const doc: ExtractedDocument = {
        id: generateId(),
        name: file.name,
        type: extension,
        content,
        chunks,
        uploadedAt: new Date(),
      };

      // Add to vector store
      await vectorStore.addDocument(doc.id, doc.name, chunks);
      
      onDocumentAdded(doc);
      
      toast({
        title: "Document uploaded",
        description: `${file.name} has been processed and indexed.`,
      });
    } catch (error) {
      console.error('Error processing file:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to process the file.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      setProcessingFile(null);
    }
  };

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      await processFile(file);
    }
  }, []);

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      for (const file of Array.from(files)) {
        await processFile(file);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300",
          isDragging 
            ? "border-primary bg-primary/5 scale-[1.02]" 
            : "border-border hover:border-primary/50 hover:bg-muted/30",
          isProcessing && "pointer-events-none opacity-60"
        )}
      >
        <input
          type="file"
          accept=".pdf,.docx,.pptx,.txt,.md"
          multiple
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isProcessing}
        />
        
        <div className="flex flex-col items-center gap-3">
          {isProcessing ? (
            <>
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="font-medium text-foreground">Processing {processingFile}...</p>
              <p className="text-sm text-muted-foreground">Extracting text and creating embeddings</p>
            </>
          ) : (
            <>
              <div className={cn(
                "p-4 rounded-full bg-primary/10 transition-transform duration-300",
                isDragging && "scale-110"
              )}>
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {isDragging ? "Drop files here" : "Drag & drop your study materials"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  or click to browse • PDF, DOCX, PPTX, TXT, MD
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Uploaded Files List */}
      {documents.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            {documents.length} document{documents.length !== 1 ? 's' : ''} loaded
          </p>
          <div className="grid gap-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border/50"
              >
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.chunks.length} chunks • {doc.type.toUpperCase()}
                  </p>
                </div>
                <CheckCircle className="w-4 h-4 text-secondary shrink-0" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
