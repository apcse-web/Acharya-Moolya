'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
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
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, FileText, Star, Building2, BrainCircuit, Smile, Download, FileDown } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

import {
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts"

import type { Submission, EvaluationResult, EvaluationElement, BehaviorEvaluation } from '@/lib/types';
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
                id: '1', title: "Supportive Learning Environment",
                behaviors: [
                    { id: '1.1', text: "The teacher treats all students respectfully" },
                    { id: '1.2', text: "The teacher uses positive language with students" },
                    { id: '1.3', text: "The teacher responds to students’ needs" },
                    { id: '1.4', text: "The teacher does not exhibit bias and challenges stereotypes in the classroom" }
                ]
            },
            positiveBehavioralExpectations: {
                id: '2', title: "Positive Behavioral Expectations",
                behaviors: [
                    { id: '2.1', text: "The teacher sets clear behavioral expectations for classroom activities" },
                    { id: '2.2', text: "The teacher acknowledges positive student behavior" },
                    { id: '2.3', text: "The teacher redirects misbehavior and focuses on the expected behavior, rather than the undesired behavior" }
                ]
            }
        }
    },
    instruction: {
        title: "Instruction",
        icon: BrainCircuit,
        elements: {
            lessonFacilitation: {
                id: '3', title: "Lesson Facilitation",
                behaviors: [
                    { id: '3.1', text: "The teacher explicitly articulates the objectives of the lesson and relates classroom activities to the objectives" },
                    { id: '3.2', text: "The teacher explains content using multiple forms of representation" },
                    { id: '3.3', text: "The teacher makes connections in the lesson that relate to other content knowledge or students’ daily lives" },
                    { id: '3.4', text: "The teacher models by enacting or thinking aloud" }
                ]
            },
            checksForUnderstanding: {
                id: '4', title: "Checks for Understanding",
                behaviors: [
                    { id: '4.1', text: "The teacher uses questions, prompts or other strategies to determine students’ level of understanding" },
                    { id: '4.2', text: "The teacher monitors most students during independent/group work" },
                    { id: '4.3', text: "The teacher adjusts teaching to the level of students" }
                ]
            },
            feedback: {
                id: '5', title: "Feedback",
                behaviors: [
                    { id: '5.1', text: "The teacher provides specific comments or prompts that help clarify students’ misunderstandings" },
                    { id: '5.2', text: "The teacher provides specific comments or prompts that help identify students’ successes" }
                ]
            },
            criticalThinking: {
                id: '6', title: "Critical Thinking",
                behaviors: [
                    { id: '6.1', text: "The teacher asks open-ended questions" },
                    { id: '6.2', text: "The teacher provides thinking tasks" },
                    { id: '6.3', text: "The students ask open-ended questions or perform thinking tasks" }
                ]
            }
        }
    },
    socioEmotionalSkills: {
        title: "Socio-emotional Skills",
        icon: Smile,
        elements: {
            autonomy: {
                id: '7', title: "Autonomy",
                behaviors: [
                    { id: '7.1', text: "The teacher provides students with choices" },
                    { id: '7.2', text: "The teacher provides students with opportunities to take on roles in the classroom" },
                    { id: '7.3', text: "The students volunteer to participate in the classroom" }
                ]
            },
            perseverance: {
                id: '8', title: "Perseverance",
                behaviors: [
                    { id: '8.1', text: "The teacher acknowledges students’ efforts" },
                    { id: '8.2', text: "The teacher has a positive attitude toward students’ challenges" },
                    { id: '8.3', text: "The teacher encourages goal setting" }
                ]
            },
            socialAndCollaborativeSkills: {
                id: '9', title: "Social & Collaborative Skills",
                behaviors: [
                    { id: '9.1', text: "The teacher promotes students’ collaboration through peer interaction" },
                    { id: '9.2', text: "The teacher promotes students’ interpersonal skills" },
                    { id: '9.3', text: "The students collaborate with one another through peer interaction" }
                ]
            }
        }
    }
}

const ScoreDisplay = ({ score, size = 'sm' }: { score: number, size?: 'sm' | 'md' }) => {
    const starSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
    const textSize = size === 'sm' ? 'text-sm' : 'text-lg';

    if (score === 0) {
        return <span className={`font-bold ${textSize}`}>N/A</span>
    }

    return (
        <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
                <Star
                    key={i}
                    className={`${starSize} ${i < score ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
                />
            ))}
            <span className={`ml-2 font-bold ${textSize}`}>{score.toFixed(1)}/5</span>
        </div>
    )
};

const EvaluationArea = ({ title, Icon, children }: { title: string, Icon: React.ElementType, children: React.ReactNode }) => (
    <Card>
        <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2">
                <Icon className="h-6 w-6 text-accent" />
                {title}
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            {children}
        </CardContent>
    </Card>
)

const EvaluationElementDisplay = ({ elementData, details }: { elementData: EvaluationElement, details: { title: string, behaviors: {id: string, text: string}[] } }) => {
    const averageScore = useMemo(() => {
        if (!elementData) return 0;
        // Filter out scores of 0 (N/A) before calculating the average
        const scores = Object.values(elementData).map(b => b.score).filter(score => score > 0);
        if (scores.length === 0) return 0;
        return scores.reduce((acc, score) => acc + score, 0) / scores.length;
    }, [elementData]);
    
    return (
        <Accordion type="single" collapsible className="w-full border rounded-lg">
            <AccordionItem value={details.title} className="border-b-0">
                <AccordionTrigger className="p-4 hover:no-underline">
                    <div className="flex justify-between items-center w-full">
                        <span className="font-semibold text-base text-left">{details.title}</span>
                        <ScoreDisplay score={averageScore} size="md" />
                    </div>
                </AccordionTrigger>
                <AccordionContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[60%]">Behavior</TableHead>
                                <TableHead className="text-center">Score</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {details.behaviors.map(behavior => {
                                const evaluation = elementData?.[behavior.id];
                                if (!evaluation) return null;
                                return (
                                    <React.Fragment key={behavior.id}>
                                        <TableRow>
                                            <TableCell className="font-medium">{behavior.id} {behavior.text}</TableCell>
                                            <TableCell className="text-center w-[120px]"><ScoreDisplay score={evaluation.score} /></TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell colSpan={2} className="py-2 px-6 bg-secondary/50">
                                                <p className="text-xs text-muted-foreground italic">Feedback: {evaluation.feedback}</p>
                                            </TableCell>
                                        </TableRow>
                                    </React.Fragment>
                                )
                            })}
                        </TableBody>
                    </Table>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    )
};

const getElementAverage = (element?: EvaluationElement) => {
    if (!element) return 0;
    // Filter out scores of 0 (N/A) before calculating the average
    const scores = Object.values(element).map(b => b.score).filter(score => score > 0);
    if (scores.length === 0) return 0;
    return scores.reduce((acc, score) => acc + score, 0) / scores.length;
}

const EvaluationReportChart = ({ evaluation }: { evaluation: EvaluationResult }) => {
    const chartData = useMemo(() => {
        if (!evaluation || !evaluation.classroomCulture || !evaluation.instruction || !evaluation.socioEmotionalSkills) return [];
        return [
            { subject: "Supportive Env.", score: getElementAverage(evaluation.classroomCulture.supportiveLearningEnvironment), fullMark: 5 },
            { subject: "Behavior Exp.", score: getElementAverage(evaluation.classroomCulture.positiveBehavioralExpectations), fullMark: 5 },
            { subject: "Facilitation", score: getElementAverage(evaluation.instruction.lessonFacilitation), fullMark: 5 },
            { subject: "Understanding", score: getElementAverage(evaluation.instruction.checksForUnderstanding), fullMark: 5 },
            { subject: "Feedback", score: getElementAverage(evaluation.instruction.feedback), fullMark: 5 },
            { subject: "Crit. Thinking", score: getElementAverage(evaluation.instruction.criticalThinking), fullMark: 5 },
            { subject: "Autonomy", score: getElementAverage(evaluation.socioEmotionalSkills.autonomy), fullMark: 5 },
            { subject: "Perseverance", score: getElementAverage(evaluation.socioEmotionalSkills.perseverance), fullMark: 5 },
            { subject: "Collaboration", score: getElementAverage(evaluation.socioEmotionalSkills.socialAndCollaborativeSkills), fullMark: 5 },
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

const getStatusBadge = (status: Submission['status']) => {
    switch(status) {
        case 'Evaluated': return <Badge className="bg-green-100 text-green-800">{status}</Badge>;
        case 'Processing': return <Badge variant="secondary" className="animate-pulse"><Loader2 className="mr-2 h-3 w-3 animate-spin"/>{status}</Badge>;
        case 'Failed': return <Badge variant="destructive">{status}</Badge>;
        default:
            return <Badge variant="secondary">{status || 'Pending'}</Badge>;
    }
}

export default function AdminDashboard({ initialSubmissions }: AdminDashboardProps) {
  const [submissions] = useState<Submission[]>(initialSubmissions);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  const handleDownloadPdf = async (teacherId: string) => {
    if (!reportRef.current) return;
    setIsDownloadingPdf(true);
    try {
      const canvas = await html2canvas(reportRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;
      const imgY = 10;
      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
      pdf.save(`evaluation-report-${teacherId}.pdf`);
    } catch (error) {
      console.error("Failed to download PDF", error);
      toast({ variant: 'destructive', title: 'PDF Download Failed', description: 'Could not generate PDF.' });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      "Submission ID", "Teacher ID", "Submitted At", "Status",
      ...Object.values(rubricDetails).flatMap(area => 
        Object.values(area.elements).flatMap(element => 
            element.behaviors.map(behavior => `${element.id}.${behavior.id} ${behavior.text.replace(/,/g, '')} Score`)
        )
      )
    ];

    const rows = submissions.map(s => {
      const evaluationData: (string | number)[] = [];
       Object.values(rubricDetails).forEach(area => {
        const areaKey = Object.keys(rubricDetails).find(key => rubricDetails[key as keyof typeof rubricDetails].title === area.title) as keyof EvaluationResult;
        
        Object.values(area.elements).forEach(element => {
            const elementKey = Object.keys(area.elements).find(key => area.elements[key as keyof typeof area.elements].title === element.title) as keyof EvaluationResult[keyof EvaluationResult];
            
            element.behaviors.forEach(behavior => {
                const behaviorEval = s.evaluation?.[areaKey]?.[elementKey as keyof object]?.[behavior.id as keyof object] as BehaviorEvaluation | undefined;
                evaluationData.push(behaviorEval?.score ?? '');
            });
        });
    });

      return [
        s.id,
        s.teacher_id,
        s.submitted_at,
        s.status,
        ...evaluationData
      ].join(',');
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "submissions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleDownloadCsv} disabled={submissions.length === 0}>
          <FileDown className="mr-2 h-4 w-4" />
          Download All as CSV
        </Button>
      </div>
      <Card className="shadow-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Teacher ID</TableHead>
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
                      <TableCell className="font-medium">{submission.teacher_id}</TableCell>
                      <TableCell>
                        <ClientFormattedDate dateString={submission.submitted_at} />
                      </TableCell>
                      <TableCell>
                          {submission.audio_url ? (
                            <audio controls src={submission.audio_url} className="w-64 h-10" />
                          ) : 'N/A'}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(submission.status)}
                      </TableCell>
                      <TableCell className="text-right">
                          {submission.status === 'Evaluated' ? (
                          <Dialog>
                              <DialogTrigger asChild>
                              <Button size="sm" variant="outline">
                                  <FileText className="mr-2 h-4 w-4" /> View Report
                              </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-6xl">
                                <DialogHeader className="p-6 pb-0">
                                    <DialogTitle className="font-headline text-3xl">Evaluation Report</DialogTitle>
                                    <DialogDescription>
                                        For {submission.teacher_id}, submitted on <ClientFormattedDate dateString={submission.submitted_at} />
                                    </DialogDescription>
                                </DialogHeader>
                                <ScrollArea className="max-h-[70vh] p-6 pt-0">
                                  <div ref={reportRef} className="space-y-6 pt-6 bg-background text-foreground">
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
                                    
                                    <div className="space-y-6">
                                        <EvaluationArea title={rubricDetails.classroomCulture.title} Icon={rubricDetails.classroomCulture.icon}>
                                            <EvaluationElementDisplay elementData={submission.evaluation.classroomCulture.supportiveLearningEnvironment} details={rubricDetails.classroomCulture.elements.supportiveLearningEnvironment} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.classroomCulture.positiveBehavioralExpectations} details={rubricDetails.classroomCulture.elements.positiveBehavioralExpectations} />
                                        </EvaluationArea>

                                        <EvaluationArea title={rubricDetails.instruction.title} Icon={rubricDetails.instruction.icon}>
                                            <EvaluationElementDisplay elementData={submission.evaluation.instruction.lessonFacilitation} details={rubricDetails.instruction.elements.lessonFacilitation} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.instruction.checksForUnderstanding} details={rubricDetails.instruction.elements.checksForUnderstanding} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.instruction.feedback} details={rubricDetails.instruction.elements.feedback} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.instruction.criticalThinking} details={rubricDetails.instruction.elements.criticalThinking} />
                                        </EvaluationArea>

                                        <EvaluationArea title={rubricDetails.socioEmotionalSkills.title} Icon={rubricDetails.socioEmotionalSkills.icon}>
                                            <EvaluationElementDisplay elementData={submission.evaluation.socioEmotionalSkills.autonomy} details={rubricDetails.socioEmotionalSkills.elements.autonomy} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.socioEmotionalSkills.perseverance} details={rubricDetails.socioEmotionalSkills.elements.perseverance} />
                                            <EvaluationElementDisplay elementData={submission.evaluation.socioEmotionalSkills.socialAndCollaborativeSkills} details={rubricDetails.socioEmotionalSkills.elements.socialAndCollaborativeSkills} />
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
                              <DialogFooter className="p-6 border-t">
                                <Button
                                  variant="default"
                                  onClick={() => handleDownloadPdf(submission.teacher_id)}
                                  disabled={isDownloadingPdf}
                                >
                                  {isDownloadingPdf ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <Download className="mr-2 h-4 w-4" />
                                  )}
                                  Download PDF
                                </Button>
                              </DialogFooter>
                              </DialogContent>
                          </Dialog>
                          ) : (
                            <Button size="sm" variant="outline" disabled>
                                {submission.status}
                            </Button>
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
    </>
  );
}
