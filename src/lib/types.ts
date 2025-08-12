export interface EvaluationElement {
  score: number;
  feedback: string;
}

export interface EvaluationResult {
  classroomCulture: {
    supportiveLearningEnvironment: EvaluationElement;
    positiveBehavioralExpectations: EvaluationElement;
  };
  instruction: {
    lessonFacilitation: EvaluationElement;
    checksForUnderstanding: EvaluationElement;
    feedback: EvaluationElement;
    criticalThinking: EvaluationElement;
  };
  socioEmotionalSkills: {
    autonomy: EvaluationElement;
    perseverance: EvaluationElement;
    socialAndCollaborativeSkills: EvaluationElement;
  };
  overallAssessment: string;
  strengths: string;
  areasForImprovement: string;
}


export interface Submission {
  id: string;
  teacherId: string;
  submittedAt: string;
  audioUrl: string;
  status: 'Pending' | 'Processing' | 'Evaluated' | 'Failed';
  transcription?: string;
  evaluation?: EvaluationResult;
}
