import type { Database } from './database.types';

export interface BehaviorEvaluation {
  score: number;
  feedback: string;
}

export interface EvaluationElement {
  [behaviorId: string]: BehaviorEvaluation;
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

// Note: We are now using the raw database row type directly
// to simplify things after removing the deep auth integration.
export type Submission = Database['public']['Tables']['submissions']['Row'] & {
  evaluation?: EvaluationResult;
};
