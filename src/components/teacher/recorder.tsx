'use client';

import { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, CheckCircle, Mic, AlertCircle, Square, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { uploadAudioAndCreateSubmissionAction } from '@/app/actions';

type Status = 'idle' | 'recording' | 'processing' | 'success' | 'error';

// 10 minutes in milliseconds
const RECORDING_LIMIT_MS = 10 * 60 * 1000; 

export default function Recorder() {
  const [status, setStatus] = useState<Status>('idle');
  const [errorState, setErrorState] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(RECORDING_LIMIT_MS / 1000);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const resetState = () => {
    setStatus('idle');
    setErrorState(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(RECORDING_LIMIT_MS / 1000);
  };
  
  const startCountdown = () => {
    setTimeLeft(RECORDING_LIMIT_MS / 1000);
    countdownRef.current = setInterval(() => {
        setTimeLeft(prev => {
            if (prev <= 1) {
                if(countdownRef.current) clearInterval(countdownRef.current);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  }

  const handleStartRecording = async () => {
    resetState();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorState('Media Devices API not supported in this browser.');
      setStatus('error');
      toast({ variant: 'destructive', title: 'Browser Not Supported', description: 'Audio recording is not available.' });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream; // Save stream reference
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'audio/opus' });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/opus' });
        
        // Convert Blob to Base64 Data URI
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64data = reader.result as string;
          setStatus('processing');
          // Using a hardcoded teacherId as auth is not needed for this flow.
          const result = await uploadAudioAndCreateSubmissionAction('teacher-01', base64data);
          
          if (result.success) {
            setStatus('success');
            toast({ title: 'Session Submitted', description: 'Your session has been successfully submitted for evaluation.' });
          } else {
            setErrorState(result.error || 'An unknown server error occurred.');
            setStatus('error');
            toast({ variant: 'destructive', title: 'Submission Error', description: result.error || 'Could not process your submission.' });
          }
        };
      };

      mediaRecorderRef.current.start();
      setStatus('recording');
      startCountdown();

      // Enforce 10-minute limit
      timerRef.current = setTimeout(() => {
        handleStopRecording();
        toast({ title: 'Recording Limit Reached', description: 'The recording automatically stopped after 10 minutes.' });
      }, RECORDING_LIMIT_MS);

    } catch (err) {
      console.error('Error starting recording:', err);
      const errorMessage = (err instanceof Error && err.message.includes('Permission denied'))
        ? 'Permission to use microphone was denied.'
        : 'Could not start recording.';
      setErrorState(errorMessage);
      setStatus('error');
      toast({ variant: 'destructive', title: 'Recording Error', description: errorMessage });
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && status === 'recording') {
      mediaRecorderRef.current.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop()); // Stop stream here
      }
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    }
  };

  const getButton = () => {
    switch (status) {
      case 'recording':
        return (
          <Button size="lg" className="w-full bg-red-600 text-white hover:bg-red-700" onClick={handleStopRecording}>
            <Square className="mr-2 h-4 w-4" /> Stop Recording
          </Button>
        );
      case 'processing':
        return (
          <Button size="lg" className="w-full" disabled>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
          </Button>
        );
      case 'success':
         return (
          <Button size="lg" className="w-full" onClick={resetState}>
            <Sparkles className="mr-2 h-4 w-4" /> Start New Session
          </Button>
        );
      case 'error':
        return (
          <Button size="lg" className="w-full" onClick={resetState}>
            <Sparkles className="mr-2 h-4 w-4" /> Try Again
          </Button>
        );
      case 'idle':
      default:
        return (
          <Button size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={handleStartRecording}>
            <Mic className="mr-2 h-4 w-4" /> Start Recording
          </Button>
        );
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  const getIcon = () => {
    switch(status) {
        case 'recording': return <Mic className="h-24 w-24 text-red-500 animate-pulse" />;
        case 'processing': return <Loader2 className="h-24 w-24 animate-spin text-accent" />;
        case 'success': return <CheckCircle className="h-24 w-24 text-green-500" />;
        case 'error': return <AlertCircle className="h-24 w-24 text-destructive" />;
        case 'idle':
        default: return <Mic className="h-24 w-24 text-muted-foreground" />;
    }
  }

  const getDescription = () => {
    switch(status) {
        case 'recording': return "Recording in progress. The session will automatically end after 10 minutes.";
        case 'processing': return "Please wait while we upload your audio and analyze the session...";
        case 'success': return "Your session was submitted and analyzed successfully.";
        case 'error': return errorState || "An unexpected error occurred. Please try again.";
        case 'idle':
        default: return "Click the button below to start a new teaching evaluation session.";
    }
  }

  return (
    <Card className="w-full max-w-lg text-center shadow-xl">
      <CardHeader>
        <CardTitle className="font-headline text-3xl">Teaching Evaluation</CardTitle>
        <CardDescription>
            {status === 'idle' ? 'Your session can be up to 10 minutes long.' : ' '}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-8 p-10">
        <div className="relative h-48 w-48 flex items-center justify-center">
            {getIcon()}
        </div>

        {status === 'recording' && (
          <div className="flex items-center font-mono text-xl text-muted-foreground">
            <Timer className="mr-2 h-5 w-5" />
            <span>{formatTime(timeLeft)}</span>
          </div>
        )}

        <p className="text-muted-foreground h-10 flex items-center">{getDescription()}</p>

        {getButton()}
      </CardContent>
    </Card>
  );
}
