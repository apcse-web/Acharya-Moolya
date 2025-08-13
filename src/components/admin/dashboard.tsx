'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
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

import type { Submission, EvaluationResult, EvaluationElement } from '@/lib/types';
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

const EvaluationElementDisplay = ({ element, details }: { element: EvaluationElement, details: { title: string, behaviors: {id: string, text: string}[] } }) => (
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
                    {details.behaviors.map(b => <li key={b.id}>{b.text}</li>)}
                </ul>
            </div>
        </AccordionContent>
    </AccordionItem>
)

const EvaluationReportChart = ({ evaluation }: { evaluation: EvaluationResult }) => {
    const chartData = useMemo(() => {
        if (!evaluation || !evaluation.classroomCulture || !evaluation.instruction || !evaluation.socioEmotionalSkills) return [];
        return [
            { subject: "Supportive Env.", score: evaluation.classroomCulture.supportiveLearningEnvironment.score, fullMark: 5 },
            { subject: "Behavior Exp.", score: evaluation.classroomCulture.positiveBehavioralExpectations.score, fullMark: 5 },
            { subject: "Facilitation", score: evaluation.instruction.lessonFacilitation.score, fullMark: 5 },
            { subject: "Understanding", score: evaluation.instruction.checksForUnderstanding.score, fullMark: 5 },
            { subject: "Feedback", score: evaluation.instruction.feedback.score, fullMark: 5 },
            { subject: "Crit. Thinking", score: evaluation.instruction.criticalThinking.score, fullMark: 5 },
            { subject: "Autonomy", score: evaluation.socioEmotionalSkills.autonomy.score, fullMark: 5 },
            { subject: "Perseverance", score: evaluation.socioEmotionalSkills.perseverance.score, fullMark: 5 },
            { subject: "Collaboration", score: evaluation.socioEmotionalSkills.socialAndCollaborativeSkills.score, fullMark: 5 },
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
      // Add headers for each behavior
      ...Object.values(rubricDetails).flatMap(area => 
        Object.values(area.elements).flatMap(element => 
            element.behaviors.map(behavior => `${element.id}.${element.title} - ${behavior.id} ${behavior.text}`.replace(/,/g, ''))
        )
      )
    ];

    const rows = submissions.map(s => {
      const evaluationData: (string | number)[] = [];
       // This is a placeholder for behavior-level scoring if it were available
       // Currently, we only have element-level scores. We'll put the element score for each behavior.
       Object.values(rubricDetails).forEach(area => {
        Object.values(area.elements).forEach(element => {
            const areaKey = Object.keys(rubricDetails).find(key => rubricDetails[key as keyof typeof rubricDetails].title === area.title) as keyof EvaluationResult;
            const elementKey = Object.keys(area.elements).find(key => area.elements[key as keyof typeof area.elements].title === element.title) as keyof EvaluationResult[keyof EvaluationResult];
            
            element.behaviors.forEach(() => {
                const score = s.evaluation?.[areaKey]?.[elementKey as keyof object]?.score ?? '';
                evaluationData.push(score);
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
