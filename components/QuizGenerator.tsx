import { useState } from 'react';
import { Brain, Loader2, AlertCircle, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { vectorStore } from '@/lib/vectorStore';
import { callAI } from '@/lib/aiClient';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Question {
  question: string;
  options?: string[];
  correct?: string;
  answer?: string;
  explanation: string;
}

interface QuizGeneratorProps {
  hasDocuments: boolean;
}

export function QuizGenerator({ hasDocuments }: QuizGeneratorProps) {
  const [quizType, setQuizType] = useState<'mcq' | 'short'>('mcq');
  const [numQuestions, setNumQuestions] = useState(5);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Map<number, string>>(new Map());
  const [showResults, setShowResults] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    setIsLoading(true);
    setQuestions([]);
    setCurrentQuestion(0);
    setUserAnswers(new Map());
    setShowResults(false);

    try {
      const context = vectorStore.getAllText().slice(0, 15000);

      const { result } = await callAI({
        action: 'quiz',
        context,
        quizType,
        numQuestions,
      });

      // Parse the quiz questions from the response
      const parsed = parseQuizResponse(result, quizType);
      if (parsed.length === 0) {
        throw new Error('Failed to parse quiz questions');
      }

      setQuestions(parsed);
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Quiz generation failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const parseQuizResponse = (response: string, type: 'mcq' | 'short'): Question[] => {
    const questions: Question[] = [];
    const blocks = response.split(/Q\d+:/i).filter(b => b.trim());

    for (const block of blocks) {
      if (type === 'mcq') {
        const lines = block.trim().split('\n').filter(l => l.trim());
        const questionText = lines[0]?.trim();
        const options: string[] = [];
        let correct = '';
        let explanation = '';

        for (const line of lines.slice(1)) {
          if (/^[A-D]\)/i.test(line.trim())) {
            options.push(line.trim());
          } else if (line.toLowerCase().startsWith('correct:')) {
            correct = line.replace(/correct:\s*/i, '').trim().charAt(0).toUpperCase();
          } else if (line.toLowerCase().startsWith('explanation:')) {
            explanation = line.replace(/explanation:\s*/i, '').trim();
          }
        }

        if (questionText && options.length >= 2 && correct) {
          questions.push({ question: questionText, options, correct, explanation });
        }
      } else {
        const lines = block.trim().split('\n').filter(l => l.trim());
        const questionText = lines[0]?.trim();
        let answer = '';
        let explanation = '';

        for (const line of lines.slice(1)) {
          if (line.toLowerCase().startsWith('answer:')) {
            answer = line.replace(/answer:\s*/i, '').trim();
          } else if (line.toLowerCase().startsWith('explanation:')) {
            explanation = line.replace(/explanation:\s*/i, '').trim();
          }
        }

        if (questionText && answer) {
          questions.push({ question: questionText, answer, explanation });
        }
      }
    }

    return questions;
  };

  const handleAnswer = (answer: string) => {
    setUserAnswers(prev => new Map(prev).set(currentQuestion, answer));
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, i) => {
      const userAnswer = userAnswers.get(i);
      if (quizType === 'mcq' && userAnswer === q.correct) {
        correct++;
      }
    });
    return correct;
  };

  if (!hasDocuments) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="font-display text-lg font-semibold mb-2">No documents uploaded</h3>
        <p className="text-muted-foreground">
          Upload your study materials to generate quizzes.
        </p>
      </Card>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="space-y-6">
        {/* Quiz Settings */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quiz Type</label>
            <div className="flex gap-2">
              <Button
                variant={quizType === 'mcq' ? 'default' : 'outline'}
                onClick={() => setQuizType('mcq')}
                className="flex-1"
              >
                Multiple Choice
              </Button>
              <Button
                variant={quizType === 'short' ? 'default' : 'outline'}
                onClick={() => setQuizType('short')}
                className="flex-1"
              >
                Short Answer
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Number of Questions</label>
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full bg-muted rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {[3, 5, 8, 10].map(n => (
                <option key={n} value={n}>{n} questions</option>
              ))}
            </select>
          </div>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isLoading}
          variant="gradient"
          size="lg"
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating quiz...
            </>
          ) : (
            <>
              <Brain className="w-4 h-4" />
              Generate Practice Quiz
            </>
          )}
        </Button>
      </div>
    );
  }

  // Quiz in progress
  const q = questions[currentQuestion];
  const userAnswer = userAnswers.get(currentQuestion);

  if (showResults) {
    const score = calculateScore();
    return (
      <Card className="animate-slide-up">
        <CardHeader>
          <CardTitle className="text-center">Quiz Complete!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="text-5xl font-display font-bold gradient-text mb-2">
              {quizType === 'mcq' ? `${score}/${questions.length}` : 'Review'}
            </div>
            {quizType === 'mcq' && (
              <p className="text-muted-foreground">
                {score === questions.length ? 'Perfect score!' : 
                 score >= questions.length * 0.7 ? 'Great job!' : 'Keep practicing!'}
              </p>
            )}
          </div>

          {/* Review answers */}
          <div className="space-y-4 max-h-[400px] overflow-y-auto">
            {questions.map((question, i) => (
              <div key={i} className="p-4 rounded-lg bg-muted/50 space-y-2">
                <p className="font-medium text-sm">{i + 1}. {question.question}</p>
                {quizType === 'mcq' ? (
                  <>
                    <p className="text-sm">
                      Your answer: <span className={userAnswers.get(i) === question.correct ? 'text-secondary' : 'text-destructive'}>
                        {userAnswers.get(i) || 'Not answered'}
                      </span>
                    </p>
                    <p className="text-sm text-secondary">Correct: {question.correct}</p>
                  </>
                ) : (
                  <p className="text-sm text-secondary">Answer: {question.answer}</p>
                )}
                {question.explanation && (
                  <p className="text-xs text-muted-foreground">{question.explanation}</p>
                )}
              </div>
            ))}
          </div>

          <Button onClick={() => {
            setQuestions([]);
            setUserAnswers(new Map());
            setShowResults(false);
          }} className="w-full">
            <RotateCcw className="w-4 h-4" />
            New Quiz
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="animate-slide-up">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Question {currentQuestion + 1} of {questions.length}</CardTitle>
          <div className="flex gap-1">
            {questions.map((_, i) => (
              <div
                key={i}
                className={cn(
                  "w-2 h-2 rounded-full",
                  i === currentQuestion ? "bg-primary" :
                  userAnswers.has(i) ? "bg-secondary" : "bg-muted"
                )}
              />
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-medium">{q.question}</p>

        {quizType === 'mcq' && q.options && (
          <div className="space-y-2">
            {q.options.map((option, i) => {
              const letter = option.charAt(0);
              return (
                <button
                  key={i}
                  onClick={() => handleAnswer(letter)}
                  className={cn(
                    "w-full text-left p-3 rounded-lg border transition-all",
                    userAnswer === letter
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}

        {quizType === 'short' && (
          <textarea
            value={userAnswer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder="Type your answer..."
            className="w-full bg-muted rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[100px]"
          />
        )}

        <div className="flex gap-2 pt-4">
          <Button
            variant="outline"
            disabled={currentQuestion === 0}
            onClick={() => setCurrentQuestion(prev => prev - 1)}
          >
            Previous
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              if (currentQuestion < questions.length - 1) {
                setCurrentQuestion(prev => prev + 1);
              } else {
                setShowResults(true);
              }
            }}
          >
            {currentQuestion === questions.length - 1 ? 'Finish Quiz' : 'Next'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
