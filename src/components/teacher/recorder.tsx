'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { addAndEvaluateSubmissionAction, transcribeAndEvaluateAction } from '@/app/actions';

const RECORDING_DURATION = 600; // 10 minutes in seconds

export default function Recorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [timeLeft, setTimeLeft] = useState(RECORDING_DURATION);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const timerInterval = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, []);

  const startTimer = () => {
    setTimeLeft(RECORDING_DURATION);
    setIsSuccess(false);
    timerInterval.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopRecording();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        audioChunks.current.push(event.data);
      };

      mediaRecorder.current.onstop = async () => {
        setIsProcessing(true);
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
            const base64Audio = reader.result as string;
            if (base64Audio) {
                // In a real app, this would come from an auth session
                const teacherId = `teacher_${Math.random().toString(36).substring(2, 9)}`; 
                
                // 1. Create the submission record first
                const submissionResult = await addAndEvaluateSubmissionAction(teacherId);

                if (!submissionResult.success || !submissionResult.submissionId) {
                  toast({ variant: 'destructive', title: 'Error', description: submissionResult.error || "Could not create submission record." });
                  setIsProcessing(false);
                  return;
                }
                
                // Let the user know we're processing in the background.
                toast({ title: 'Submission Uploaded', description: 'Your recording is now being processed. You can check the admin dashboard for updates.' });
                
                // 2. Now, trigger the background processing but don't wait for it
                transcribeAndEvaluateAction(submissionResult.submissionId, base64Audio)
                  .then(processResult => {
                      if (processResult.success) {
                          setIsSuccess(true);
                          // This toast might be seen if the user stays on the page
                          toast({ title: 'Success', description: 'Your recording has been submitted and evaluated.' });
                      } else {
                          toast({ variant: 'destructive', title: 'Processing Error', description: processResult.error });
                      }
                  })
                  .catch(error => {
                      console.error("Background processing failed", error);
                      toast({ variant: 'destructive', title: 'Background Error', description: 'An unexpected error occurred during processing.' });
                  });

                // Reset the UI immediately after starting the background job
                setIsProcessing(false);
                setIsSuccess(true); 
            }
        };

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);
      startTimer();
    } catch (err) {
      console.error('Error accessing microphone:', err);
      toast({
        variant: 'destructive',
        title: 'Microphone Error',
        description: 'Could not access microphone. Please check your browser permissions.',
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state === 'recording') {
      mediaRecorder.current.stop();
    }
    if (timerInterval.current) {
      clearInterval(timerInterval.current);
    }
    setIsRecording(false);
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getButtonState = () => {
    if (isProcessing) {
      return (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
        </>
      );
    }
    if (isRecording) {
      return (
        <>
          <Square className="mr-2 h-4 w-4 fill-current" /> Stop Recording
        </>
      );
    }
    if (isSuccess) {
      return (
        <>
          <Mic className="mr-2 h-4 w-4" /> Record Another Session
        </>
      );
    }
    return (
      <>
        <Mic className="mr-2 h-4 w-4" /> Start Teaching
      </>
    );
  };
  
  const handleButtonClick = () => {
    if (isSuccess) {
        setIsSuccess(false);
        setTimeLeft(RECORDING_DURATION);
        startRecording();
    } else if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
  }

  return (
    <Card className="w-full max-w-lg text-center shadow-xl">
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Teaching Session Recorder</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-8 p-10">
        <div className="relative h-48 w-48">
            <Progress
              value={( (RECORDING_DURATION - timeLeft) / RECORDING_DURATION) * 100}
              className="absolute h-full w-full rounded-full"
              style={{
                transform: 'rotate(-90deg)',
                clipPath: 'circle(50%)',
              }}
            />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {isSuccess ? (
                <CheckCircle className="h-16 w-16 text-green-500" />
            ) : isRecording || isProcessing ? (
              <>
                <p className="font-headline text-5xl font-bold tabular-nums">
                  {formatTime(timeLeft)}
                </p>
                <p className="text-sm text-muted-foreground">Time Remaining</p>
              </>
            ) : (
                <Mic className="h-16 w-16 text-muted-foreground" />
            )}
          </div>
        </div>

        <p className="text-muted-foreground">
            {isSuccess ? "Your session was submitted successfully." : isRecording ? "Your session is being recorded for up to 10 minutes." : "Click below to start your 10-minute teaching session."}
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
