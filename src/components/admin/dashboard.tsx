'use client';

import { useState, useTransition, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, FileText, BarChart, Star, Building2, BrainCircuit, Smile } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

import {
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts"

import type { Submission, EvaluationResult, EvaluationElement } from '@/lib/types';
import { evaluateSubmissionAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import ClientFormattedDate from './client-formatted-date';

interface AdminDashboardProps {
  initialSubmissions: Submission[];
}

const rubricDetails = {
    classroomCulture: {
        title: "Classroom Culture",
        icon: Building2,
        elements: {
            supportiveLearningEnvironment: {
                title: "Supportive Learning Environment",
                behaviors: [
                    "1.1 The teacher treats all students respectfully",
                    "1.2 The teacher uses positive language with students",
                    "1.3 The teacher responds to students’ needs",
                    "1.4 The teacher does not exhibit bias and challenges stereotypes in the classroom"
                ]
            },
            positiveBehavioralExpectations: {
                title: "Positive Behavioral Expectations",
                behaviors: [
                    "2.1 The teacher sets clear behavioral expectations for classroom activities",
                    "2.2 The teacher acknowledges positive student behavior",
                    "2.3 The teacher redirects misbehavior and focuses on the expected behavior, rather than the undesired behavior"
                ]
            }
        }
    },
    instruction: {
        title: "Instruction",
        icon: BrainCircuit,
        elements: {
            lessonFacilitation: {
                title: "Lesson Facilitation",
                behaviors: [
                    "3.1 The teacher explicitly articulates the objectives of the lesson and relates classroom activities to the objectives",
                    "3.2 The teacher explains content using multiple forms of representation",
                    "3.3 The teacher makes connections in the lesson that relate to other content knowledge or students’ daily lives",
                    "3.4 The teacher models by enacting or thinking aloud"
                ]
            },
            checksForUnderstanding: {
                title: "Checks for Understanding",
                behaviors: [
                    "4.1 The teacher uses questions, prompts or other strategies to determine students’ level of understanding",
                    "4.2 The teacher monitors most students during independent/group work",
                    "4.3 The teacher adjusts teaching to the level of students"
                ]
            },
            feedback: {
                title: "Feedback",
                behaviors: [
                    "5.1 The teacher provides specific comments or prompts that help clarify students’ misunderstandings",
                    "5.2 The teacher provides specific comments or prompts that help identify students’ successes"
                ]
            },
            criticalThinking: {
                title: "Critical Thinking",
                behaviors: [
                    "6.1 The teacher asks open-ended questions",
                    "6.2 The teacher provides thinking tasks",
                    "6.3 The students ask open-ended questions or perform thinking tasks"
                ]
            }
        }
    },
    socioEmotionalSkills: {
        title: "Socio-emotional Skills",
        icon: Smile,
        elements: {
            autonomy: {
                title: "Autonomy",
                behaviors: [
                    "7.1 The teacher provides students with choices",
                    "7.2 The teacher provides students with opportunities to take on roles in the classroom",
                    "7.3 The students volunteer to participate in the classroom"
                ]
            },
            perseverance: {
                title: "Perseverance",
                behaviors: [
                    "8.1 The teacher acknowledges students’ efforts",
                    "8.2 The teacher has a positive attitude toward students’ challenges",
                    "8.3 The teacher encourages goal setting"
                ]
            },
            socialAndCollaborativeSkills: {
                title: "Social & Collaborative Skills",
                behaviors: [
                    "9.1 The teacher promotes students’ collaboration through peer interaction",
                    "9.2 The teacher promotes students’ interpersonal skills",
                    "9.3 Students collaborate with one another through peer interaction"
                ]
            }
        }
    }
}

const ScoreDisplay = ({ score }: { score: number }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <Star
                key={i}
                className={`h-5 w-5 ${i < score ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
            />
        ))}
        <span className="ml-2 font-bold text-lg">{score}/5</span>
    </div>
);


const EvaluationArea = ({ title, Icon, children }: { title: string, Icon: React.ElementType, children: React.ReactNode }) => (
    <Card>
        <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Icon className="h-6 w-6 text-accent" />
                {title}
            </CardTitle>
        </CardHeader>
        <CardContent>
            <Accordion type="single" collapsible className="w-full">
                {children}
            </Accordion>
        </CardContent>
    </Card>
)

const EvaluationElementDisplay = ({ element, details }: { element: EvaluationElement, details: { title: string, behaviors: string[] } }) => (
    <AccordionItem value={details.title}>
        <AccordionTrigger>
            <div className="flex justify-between items-center w-full pr-4">
                <span className="font-semibold text-base">{details.title}</span>
                <ScoreDisplay score={element.score} />
            </div>
        </AccordionTrigger>
        <AccordionContent className="space-y-4">
            <div>
                <h4 className="font-semibold text-sm mb-2">Feedback:</h4>
                <p className="text-sm text-muted-foreground">{element.feedback}</p>
            </div>
            <div>
                <h4 className="font-semibold text-sm mb-2">Evaluated Behaviors:</h4>
                <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                    {details.behaviors.map(b => <li key={b}>{b}</li>)}
                </ul>
            </div>
        </AccordionContent>
    </AccordionItem>
)

const EvaluationReportChart = ({ evaluation }: { evaluation: EvaluationResult }) => {
    const chartData = useMemo(() => {
        if (!evaluation || !evaluation.classroomCulture || !evaluation.instruction || !evaluation.socioEmotionalSkills) return [];
        return [
            {
                subject: "Supportive Env.",
                score: evaluation.classroomCulture.supportiveLearningEnvironment.score,
            },
            {
                subject: "Behavior Exp.",
                score: evaluation.classroomCulture.positiveBehavioralExpectations.score,
            },
            {
                subject: "Facilitation",
                score: evaluation.instruction.lessonFacilitation.score,
            },
            {
                subject: "Understanding",
                score: evaluation.instruction.checksForUnderstanding.score,
            },
            {
                subject: "Feedback",
                score: evaluation.instruction.feedback.score,
            },
            {
                subject: "Crit. Thinking",
                score: evaluation.instruction.criticalThinking.score,
            },
            {
                subject: "Autonomy",
                score: evaluation.socioEmotionalSkills.autonomy.score,
            },
            {
                subject: "Perseverance",
                score: evaluation.socioEmotionalSkills.perseverance.score,
            },
            {
                subject: "Collaboration",
                score: evaluation.socioEmotionalSkills.socialAndCollaborativeSkills.score,
            },
        ]
    }, [evaluation]);

    return (
        <ResponsiveContainer width="100%" height={300}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 5]} tick={false} axisLine={false} />
                <Radar name="Score" dataKey="score" stroke="hsl(var(--accent))" fill="hsl(var(--accent))" fillOpacity={0.6} />
            </RadarChart>
        </ResponsiveContainer>
    )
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
                            <DialogContent className="max-w-6xl">
                            <DialogHeader>
                                <DialogTitle className="font-headline text-3xl">Evaluation Report</DialogTitle>
                                <DialogDescription>
                                    For {submission.teacherName}, submitted on <ClientFormattedDate dateString={submission.submittedAt} />
                                </DialogDescription>
                            </DialogHeader>
                            <ScrollArea className="max-h-[80vh] p-1">
                                <div className="space-y-6 p-6">
                                
                                {submission.evaluation && submission.evaluation.classroomCulture && submission.evaluation.instruction && submission.evaluation.socioEmotionalSkills ? (
                                <>
                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Overall Summary</CardTitle></CardHeader>
                                    <CardContent className="space-y-4">
                                       <p><strong>Assessment:</strong> {submission.evaluation.overallAssessment}</p>
                                       <p><strong>Strengths:</strong> {submission.evaluation.strengths}</p>
                                       <p><strong>Areas for Improvement:</strong> {submission.evaluation.areasForImprovement}</p>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Performance Overview</CardTitle></CardHeader>
                                    <CardContent>
                                        <EvaluationReportChart evaluation={submission.evaluation} />
                                    </CardContent>
                                </Card>
                                
                                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                                    <EvaluationArea title={rubricDetails.classroomCulture.title} Icon={rubricDetails.classroomCulture.icon}>
                                        <EvaluationElementDisplay element={submission.evaluation.classroomCulture.supportiveLearningEnvironment} details={rubricDetails.classroomCulture.elements.supportiveLearningEnvironment} />
                                        <EvaluationElementDisplay element={submission.evaluation.classroomCulture.positiveBehavioralExpectations} details={rubricDetails.classroomCulture.elements.positiveBehavioralExpectations} />
                                    </EvaluationArea>

                                    <EvaluationArea title={rubricDetails.instruction.title} Icon={rubricDetails.instruction.icon}>
                                        <EvaluationElementDisplay element={submission.evaluation.instruction.lessonFacilitation} details={rubricDetails.instruction.elements.lessonFacilitation} />
                                        <EvaluationElementDisplay element={submission.evaluation.instruction.checksForUnderstanding} details={rubricDetails.instruction.elements.checksForUnderstanding} />
                                        <EvaluationElementDisplay element={submission.evaluation.instruction.feedback} details={rubricDetails.instruction.elements.feedback} />
                                        <EvaluationElementDisplay element={submission.evaluation.instruction.criticalThinking} details={rubricDetails.instruction.elements.criticalThinking} />
                                    </EvaluationArea>

                                    <EvaluationArea title={rubricDetails.socioEmotionalSkills.title} Icon={rubricDetails.socioEmotionalSkills.icon}>
                                        <EvaluationElementDisplay element={submission.evaluation.socioEmotionalSkills.autonomy} details={rubricDetails.socioEmotionalSkills.elements.autonomy} />
                                        <EvaluationElementDisplay element={submission.evaluation.socioEmotionalSkills.perseverance} details={rubricDetails.socioEmotionalSkills.elements.perseverance} />
                                        <EvaluationElementDisplay element={submission.evaluation.socioEmotionalSkills.socialAndCollaborativeSkills} details={rubricDetails.socioEmotionalSkills.elements.socialAndCollaborativeSkills} />
                                    </EvaluationArea>
                                </div>
                                </>
                                ) : (
                                  <Card>
                                    <CardHeader><CardTitle>Evaluation Incomplete</CardTitle></CardHeader>
                                    <CardContent>
                                      <p>The evaluation data is not available or is incomplete.</p>
                                    </CardContent>
                                  </Card>
                                )}
                                <Card>
                                    <CardHeader><CardTitle className="text-lg font-headline">Transcription</CardTitle></CardHeader>
                                    <CardContent className="prose prose-sm max-w-none max-h-48 overflow-y-auto">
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
