'use client';

import { useState, useTransition } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, FileText, BarChart, Mic, MessageCircle, Smile, AlertTriangle } from 'lucide-react';

import type { Submission } from '@/lib/types';
import { evaluateSubmissionAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import ClientFormattedDate from './client-formatted-date';

interface AdminDashboardProps {
  initialSubmissions: Submission[];
}

export default function AdminDashboard({ initialSubmissions }: AdminDashboardProps) {
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const [isPending, startTransition] = useTransition();
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleEvaluate = (id: string) => {
    setEvaluatingId(id);
    startTransition(async () => {
      const result = await evaluateSubmissionAction(id);
      if (result.error || !result.submission) {
        toast({
          variant: 'destructive',
          title: 'Evaluation Failed',
          description: result.error || 'Could not retrieve updated submission.',
        });
      } else {
        toast({
          title: 'Evaluation Complete',
          description: 'The submission has been successfully evaluated.',
        });
        
        // Update the state with the returned submission data
        setSubmissions(currentSubmissions =>
          currentSubmissions.map(s => (s.id === id ? result.submission! : s))
        );
      }
      setEvaluatingId(null);
    });
  };

  return (
    <Card className="shadow-lg">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Teacher</TableHead>
                <TableHead>Submitted At</TableHead>
                <TableHead>Audio</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                    No submissions yet.
                    </TableCell>
                </TableRow>
              ) : (
                submissions.map((submission) => (
                    <TableRow key={submission.id}>
                    <TableCell className="font-medium">{submission.teacherName}</TableCell>
                    <TableCell>
                      <ClientFormattedDate dateString={submission.submittedAt} />
                    </TableCell>
                    <TableCell>
                        <audio controls src={submission.audioUrl} className="w-64 h-10" />
                    </TableCell>
                    <TableCell>
                        <Badge variant={submission.status === 'Evaluated' ? 'default' : 'secondary'} className={submission.status === 'Evaluated' ? 'bg-green-100 text-green-800' : ''}>
                        {submission.status}
                        </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                        {submission.status === 'Pending' ? (
                        <Button
                            size="sm"
                            onClick={() => handleEvaluate(submission.id)}
                            disabled={isPending && evaluatingId === submission.id}
                            className="bg-accent text-accent-foreground hover:bg-accent/90"
                        >
                            {isPending && evaluatingId === submission.id ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                            <BarChart className="mr-2 h-4 w-4" />
                            )}
                            Evaluate
                        </Button>
                        ) : (
                        <Dialog>
                            <DialogTrigger asChild>
                            <Button size="sm" variant="outline">
                                <FileText className="mr-2 h-4 w-4" /> View Report
                            </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl">
                            <DialogHeader>
                                <DialogTitle className="font-headline text-2xl">Evaluation Report</DialogTitle>
                            </DialogHeader>
                            <ScrollArea className="max-h-[70vh] p-1">
                                <div className="space-y-6 p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <p><strong>Teacher:</strong> {submission.teacherName}</p>
                                    <p><strong>Submitted:</strong> <ClientFormattedDate dateString={submission.submittedAt} /></p>
                                </div>
                                
                                {submission.evaluation && (
                                <>
                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Overall Assessment</CardTitle></CardHeader>
                                    <CardContent><p>{submission.evaluation.overallAssessment}</p></CardContent>
                                </Card>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    <Card>
                                        <CardHeader><CardTitle className="text-lg font-headline flex items-center gap-2"><Mic className="h-5 w-5 text-blue-500" /> Diction Quality</CardTitle></CardHeader>
                                        <CardContent><p>{submission.evaluation.dictionQuality}</p></CardContent>
                                    </Card>
                                    <Card>
                                        <CardHeader><CardTitle className="text-lg font-headline flex items-center gap-2"><MessageCircle className="h-5 w-5 text-purple-500" /> Interaction Quality</CardTitle></CardHeader>
                                        <CardContent><p>{submission.evaluation.interactionQuality}</p></CardContent>
                                    </Card>
                                    <Card>
                                        <CardHeader><CardTitle className="text-lg font-headline flex items-center gap-2"><Smile className="h-5 w-5 text-pink-500" /> Child Friendliness</CardTitle></CardHeader>
                                        <CardContent><p>{submission.evaluation.childFriendliness}</p></CardContent>
                                    </Card>
                                </div>

                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline text-orange-700 flex items-center gap-2"><AlertTriangle className="h-5 w-5"/> Mistakes & Errors</CardTitle></CardHeader>
                                    <CardContent><p>{submission.evaluation.mistakesAndErrors}</p></CardContent>
                                </Card>

                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Standard Parameter Breakdown</CardTitle></CardHeader>
                                    <CardContent><p>{submission.evaluation.parameterBreakdown}</p></CardContent>
                                </Card>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline text-green-700">Strengths</CardTitle></CardHeader>
                                    <CardContent><p>{submission.evaluation.strengths}</p></CardContent>
                                    </Card>
                                    <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline text-amber-700">Areas for Improvement</CardTitle></CardHeader>
                                    <CardContent><p>{submission.evaluation.areasForImprovement}</p></CardContent>
                                    </Card>
                                </div>
                                </>
                                )}
                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Transcription</CardTitle></CardHeader>
                                    <CardContent className="prose prose-sm max-w-none">
                                    <p>{submission.transcription || 'No transcription available.'}</p>
                                    </CardContent>
                                </Card>
                                </div>
                            </ScrollArea>
                            </DialogContent>
                        </Dialog>
                        )}
                    </TableCell>
                    </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
