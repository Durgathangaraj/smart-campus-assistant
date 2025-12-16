import { useState } from 'react';
import { BookOpen, MessageSquare, FileText, Brain, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileUpload } from '@/components/FileUpload';
import { QAChat } from '@/components/QAChat';
import { Summarizer } from '@/components/Summarizer';
import { QuizGenerator } from '@/components/QuizGenerator';
import { type ExtractedDocument } from '@/lib/documentExtract';

const Index = () => {
  const [documents, setDocuments] = useState<ExtractedDocument[]>([]);

  const handleDocumentAdded = (doc: ExtractedDocument) => {
    setDocuments(prev => [...prev, doc]);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <header className="gradient-hero text-primary-foreground py-16 px-4">
        <div className="container max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl bg-primary/20 backdrop-blur-sm">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold">
              Smart Campus Assistant
            </h1>
          </div>
          <p className="text-lg md:text-xl text-primary-foreground/80 max-w-2xl">
            Your AI-powered study companion. Upload lecture notes, ask questions, generate summaries, and test your knowledge.
          </p>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-4 py-8 -mt-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Upload Section */}
          <Card className="lg:col-span-1" variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Study Materials
              </CardTitle>
              <CardDescription>
                Upload PDFs, DOCX, or PPTX files
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FileUpload documents={documents} onDocumentAdded={handleDocumentAdded} />
            </CardContent>
          </Card>

          {/* Main Content */}
          <Card className="lg:col-span-2">
            <Tabs defaultValue="qa" className="h-full">
              <CardHeader className="pb-0">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="qa" className="gap-2">
                    <MessageSquare className="w-4 h-4" />
                    <span className="hidden sm:inline">Q&A</span>
                  </TabsTrigger>
                  <TabsTrigger value="summarize" className="gap-2">
                    <FileText className="w-4 h-4" />
                    <span className="hidden sm:inline">Summarize</span>
                  </TabsTrigger>
                  <TabsTrigger value="quiz" className="gap-2">
                    <Brain className="w-4 h-4" />
                    <span className="hidden sm:inline">Quiz</span>
                  </TabsTrigger>
                </TabsList>
              </CardHeader>
              <CardContent className="pt-6">
                <TabsContent value="qa" className="mt-0">
                  <QAChat hasDocuments={documents.length > 0} />
                </TabsContent>
                <TabsContent value="summarize" className="mt-0">
                  <Summarizer documents={documents} />
                </TabsContent>
                <TabsContent value="quiz" className="mt-0">
                  <QuizGenerator hasDocuments={documents.length > 0} />
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>

        {/* Stats */}
        {documents.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mt-6">
            <Card className="p-4 text-center">
              <p className="text-3xl font-display font-bold gradient-text">{documents.length}</p>
              <p className="text-sm text-muted-foreground">Documents</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-3xl font-display font-bold gradient-text">
                {documents.reduce((acc, d) => acc + d.chunks.length, 0)}
              </p>
              <p className="text-sm text-muted-foreground">Chunks Indexed</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-3xl font-display font-bold gradient-text">
                {Math.round(documents.reduce((acc, d) => acc + d.content.length, 0) / 1000)}K
              </p>
              <p className="text-sm text-muted-foreground">Characters</p>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;