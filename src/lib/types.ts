export interface EvaluationResult {
  overallAssessment: string;
  parameterBreakdown: string;
  strengths: string;
  areasForImprovement: string;
  dictionQuality: string;
  interactionQuality: string;
  childFriendliness: string;
  mistakesAndErrors: string;
}

export interface Submission {
  id: string;
  teacherName: string;
  submittedAt: string;
  audioUrl: string;
  status: 'Pending' | 'Evaluated';
  transcription?: string;
  evaluation?: EvaluationResult;
}
