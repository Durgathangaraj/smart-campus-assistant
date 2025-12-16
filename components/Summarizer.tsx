import { useState } from 'react';
import { FileText, Loader2, Sparkles, AlertCircle, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { callAI } from '@/lib/aiClient';
import { type ExtractedDocument } from '@/lib/documentExtract';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface SummarizerProps {
  documents: ExtractedDocument[];
}

export function Summarizer({ documents }: SummarizerProps) {
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleSummarize = async () => {
    if (!selectedDoc) return;
    
    const doc = documents.find(d => d.id === selectedDoc);
    if (!doc) return;

    setIsLoading(true);
    setSummary(null);

    try {
      // Use first ~10000 chars for summarization
      const content = doc.content.slice(0, 10000);

      const { result } = await callAI({
        action: 'summarize',
        context: content,
      });

      setSummary(result);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Summarization failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard" });
  };

  if (documents.length === 0) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="font-display text-lg font-semibold mb-2">No documents uploaded</h3>
        <p className="text-muted-foreground">
          Upload your study materials to generate summaries.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Document Selection */}
      <div className="space-y-3">
        <label className="text-sm font-medium">Select a document to summarize</label>
        <div className="grid gap-2">
          {documents.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setSelectedDoc(doc.id)}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg border text-left transition-all",
                selectedDoc === doc.id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-muted/30"
              )}
            >
              <FileText className={cn(
                "w-5 h-5 shrink-0",
                selectedDoc === doc.id ? "text-primary" : "text-muted-foreground"
              )} />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{doc.name}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.content.length.toLocaleString()} characters
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      <Button
        onClick={handleSummarize}
        disabled={!selectedDoc || isLoading}
        className="w-full"
        variant="gradient"
        size="lg"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating summary...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Generate Summary
          </>
        )}
      </Button>

      {/* Summary Result */}
      {summary && (
        <Card variant="glass" className="animate-slide-up">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Summary</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none text-foreground">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                {summary}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
