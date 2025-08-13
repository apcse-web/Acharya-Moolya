'use client';

import { useState } from 'react';
import { Sparkles, Loader2, CheckCircle, Mic, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createSubmissionAction } from '@/app/actions';

export default function Recorder() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorState, setErrorState] = useState<string | null>(null);
  const { toast } = useToast();

  const handleStartSession = async () => {
    setIsProcessing(true);
    setIsSuccess(false);
    setErrorState(null);

    try {
        // Using a hardcoded teacherId as auth is not needed for this flow.
        const result = await createSubmissionAction('teacher-01');
        
        if (result.success) {
          setIsSuccess(true);
          toast({ title: 'Session Submitted', description: 'Your session has been successfully evaluated.' });
        } else {
          setErrorState(result.error || 'An unknown server error occurred.');
          toast({
            variant: 'destructive',
            title: 'Submission Error',
            description: result.error || 'An unknown server error occurred.'
          });
        }
    } catch (error) {
        // Catching errors from the action call itself (e.g., network error)
        const errorMessage = error instanceof Error ? error.message : 'A client-side error occurred.';
        setErrorState(errorMessage);
        toast({
            variant: 'destructive',
            title: 'Client Error',
            description: errorMessage
        });
    } finally {
        setIsProcessing(false);
    }
  };

  const handleButtonClick = () => {
    // Reset state before starting a new session
    if (isSuccess || errorState) {
        setIsSuccess(false);
        setErrorState(null);
    }
    handleStartSession();
  }

  const getButtonState = () => {
    if (isProcessing) {
      return (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
        </>
      );
    }
    if (isSuccess) {
      return (
        <>
          <Sparkles className="mr-2 h-4 w-4" /> Start Another Session
        </>
      );
    }
    if (errorState) {
        return (
            <>
                <Sparkles className="mr-2 h-4 w-4" /> Try Again
            </>
        )
    }
    return (
      <>
        <Sparkles className="mr-2 h-4 w-4" /> Start Evaluation Session
      </>
    );
  };
  
  const getIcon = () => {
    if (isProcessing) {
        return <Loader2 className="h-24 w-24 animate-spin text-accent" />;
    }
    if (isSuccess) {
        return <CheckCircle className="h-24 w-24 text-green-500" />;
    }
    if (errorState) {
        return <AlertCircle className="h-24 w-24 text-destructive" />;
    }
    return <Mic className="h-24 w-24 text-muted-foreground" />;
  }

  const getDescription = () => {
    if (isProcessing) {
        return "Please wait while the AI evaluates the session...";
    }
    if (isSuccess) {
        return "Your session was submitted and analyzed successfully.";
    }
    if (errorState) {
        return "An error occurred. Please try again.";
    }
    return "The AI will generate a report based on a sample lesson."
  }

  return (
    <Card className="w-full max-w-lg text-center shadow-xl">
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Teaching Evaluation</CardTitle>
        <CardDescription>
            Click the button below to start a new teaching evaluation session.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-8 p-10">
        <div className="relative h-48 w-48 flex items-center justify-center">
            {getIcon()}
        </div>

        <p className="text-muted-foreground">
            {getDescription()}
        </p>

        <Button
          size="lg"
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
          onClick={handleButtonClick}
          disabled={isProcessing}
        >
          {getButtonState()}
        </Button>
      </CardContent>
    </Card>
  );
}
