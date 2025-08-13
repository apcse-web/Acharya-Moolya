'use client';

import { useState } from 'react';
import { Sparkles, Loader2, CheckCircle, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createSubmissionAction } from '@/app/actions';

export default function Recorder() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  const handleStartSession = async () => {
    setIsProcessing(true);
    setIsSuccess(false);

    try {
        // Using a hardcoded teacherId as auth is not needed for this flow.
        const result = await createSubmissionAction('teacher-01');
        
        if (result.success) {
          setIsSuccess(true);
          toast({ title: 'Session Submitted', description: 'Your session is now being processed for evaluation.' });
        } else {
          // This will now display the specific error from the server
          toast({
            variant: 'destructive',
            title: 'Submission Error',
            description: result.error || 'An unknown error occurred on the server.'
          });
        }
    } catch (error) {
        // Catching errors from the action call itself
        const errorMessage = error instanceof Error ? error.message : 'A client-side error occurred.';
        toast({
            variant: 'destructive',
            title: 'Client Error',
            description: errorMessage
        });
    } finally {
        setIsProcessing(false);
    }
  };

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
    return (
      <>
        <Sparkles className="mr-2 h-4 w-4" /> Start Evaluation Session
      </>
    );
  };
  
  const handleButtonClick = () => {
    if (isSuccess) {
        setIsSuccess(false);
    }
    handleStartSession();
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
            {isSuccess ? (
                <CheckCircle className="h-24 w-24 text-green-500" />
            ) : isProcessing ? (
                <Loader2 className="h-24 w-24 animate-spin text-accent" />
            ) : (
                <Mic className="h-24 w-24 text-muted-foreground" />
            )}
        </div>

        <p className="text-muted-foreground">
            {isSuccess ? "Your session was submitted successfully for analysis." : "The AI will generate a report based on a sample lesson."}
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
