'use server';

/**
 * @fileOverview Evaluates the quality of teaching based on an audio transcription and a detailed rubric.
 *
 * - evaluateTeachingQuality - A function that handles the evaluation process.
 * - EvaluateTeachingQualityInput - The input type for the evaluateTeachingQuality function.
 * - EvaluateTeachingQualityOutput - The return type for the evaluateTeachingQuality function.
 */

import {ai} from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import {z} from 'genkit';

const EvaluateTeachingQualityInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "The audio recording of the teaching session, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type EvaluateTeachingQualityInput = z.infer<typeof EvaluateTeachingQualityInputSchema>;


const BehaviorEvaluationSchema = z.object({
    score: z.number().min(0).max(5).describe('A score from 1 to 5, where 1 is lowest and 5 is highest. A score of 0 indicates the behavior could not be assessed from the audio.'),
    feedback: z.string().describe('Specific, constructive feedback for this behavior based on the observed actions in the transcript.')
});

const EvaluateTeachingQualityOutputSchema = z.object({
  classroomCulture: z.object({
    supportiveLearningEnvironment: z.object({
        '1.1': BehaviorEvaluationSchema.describe('Behavior: The teacher treats all students respectfully'),
        '1.2': BehaviorEvaluationSchema.describe('Behavior: The teacher uses positive language with students'),
        '1.3': BehaviorEvaluationSchema.describe('Behavior: The teacher responds to students’ needs'),
        '1.4': BehaviorEvaluationSchema.describe('Behavior: The teacher does not exhibit bias and challenges stereotypes in the classroom')
    }).describe('Element: Supportive Learning Environment'),
    positiveBehavioralExpectations: z.object({
        '2.1': BehaviorEvaluationSchema.describe('Behavior: The teacher sets clear behavioral expectations for classroom activities'),
        '2.2': BehaviorEvaluationSchema.describe('Behavior: The teacher acknowledges positive student behavior'),
        '2.3': BehaviorEvaluationSchema.describe('Behavior: The teacher redirects misbehavior and focuses on the expected behavior, rather than the undesired behavior')
    }).describe('Element: Positive Behavioral Expectations'),
  }),
  instruction: z.object({
    lessonFacilitation: z.object({
        '3.1': BehaviorEvaluationSchema.describe('Behavior: The teacher explicitly articulates the objectives of the lesson and relates classroom activities to the objectives'),
        '3.2': BehaviorEvaluationSchema.describe('Behavior: The teacher explains content using multiple forms of representation'),
        '3.3': BehaviorEvaluationSchema.describe('Behavior: The teacher makes connections in the lesson that relate to other content knowledge or students’ daily lives'),
        '3.4': BehaviorEvaluationSchema.describe('Behavior: The teacher models by enacting or thinking aloud')
    }).describe('Element: Lesson Facilitation'),
    checksForUnderstanding: z.object({
        '4.1': BehaviorEvaluationSchema.describe('Behavior: The teacher uses questions, prompts or other strategies to determine students’ level of understanding'),
        '4.2': BehaviorEvaluationSchema.describe('Behavior: The teacher monitors most students during independent/group work'),
        '4.3': BehaviorEvaluationSchema.describe('Behavior: The teacher adjusts teaching to the level of students')
    }).describe('Element: Checks for Understanding'),
    feedback: z.object({
        '5.1': BehaviorEvaluationSchema.describe('Behavior: The teacher provides specific comments or prompts that help clarify students’ misunderstandings'),
        '5.2': BehaviorEvaluationSchema.describe('Behavior: The teacher provides specific comments or prompts that help identify students’ successes')
    }).describe('Element: Feedback'),
    criticalThinking: z.object({
        '6.1': BehaviorEvaluationSchema.describe('Behavior: The teacher asks open-ended questions'),
        '6.2': BehaviorEvaluationSchema.describe('Behavior: The teacher provides thinking tasks'),
        '6.3': BehaviorEvaluationSchema.describe('Behavior: The students ask open-ended questions or perform thinking tasks')
    }).describe('Element: Critical Thinking'),
  }),
  socioEmotionalSkills: z.object({
    autonomy: z.object({
        '7.1': BehaviorEvaluationSchema.describe('Behavior: The teacher provides students with choices'),
        '7.2': BehaviorEvaluationSchema.describe('Behavior: The teacher provides students with opportunities to take on roles in the classroom'),
        '7.3': BehaviorEvaluationSchema.describe('Behavior: The students volunteer to participate in the classroom')
    }).describe('Element: Autonomy'),
    perseverance: z.object({
        '8.1': BehaviorEvaluationSchema.describe('Behavior: The teacher acknowledges students’ efforts'),
        '8.2': BehaviorEvaluationSchema.describe('Behavior: The teacher has a positive attitude toward students’ challenges'),
        '8.3': BehaviorEvaluationSchema.describe('Behavior: The teacher encourages goal setting')
    }).describe('Element: Perseverance'),
    socialAndCollaborativeSkills: z.object({
        '9.1': BehaviorEvaluationSchema.describe('Behavior: The teacher promotes students’ collaboration through peer interaction'),
        '9.2': BehaviorEvaluationSchema.describe('Behavior: The teacher promotes students’ interpersonal skills'),
        '9.3': BehaviorEvaluationSchema.describe('Behavior: The students collaborate with one another through peer interaction')
    }).describe('Element: Social & Collaborative Skills'),
  }),
  overallAssessment: z.string().describe('A final, overall summary of the teaching quality.'),
  strengths: z.string().describe('A summary of the key strengths of the session.'),
  areasForImprovement: z.string().describe('A summary of the main areas that could be improved.'),
  transcription: z.string().describe('A full transcription of the provided audio.'),
});

export type EvaluateTeachingQualityOutput = z.infer<typeof EvaluateTeachingQualityOutputSchema>;

export async function evaluateTeachingQuality(
  input: EvaluateTeachingQualityInput
): Promise<EvaluateTeachingQualityOutput> {
  return evaluateTeachingQualityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'evaluateTeachingQualityPrompt',
  model: googleAI('gemini-1.5-pro-latest'),
  input: {schema: EvaluateTeachingQualityInputSchema},
  output: {schema: EvaluateTeachingQualityOutputSchema},
  prompt: `You are an AI assistant specializing in evaluating the quality of elementary school teaching based on audio recordings and a specific rubric.

Your first task is to accurately transcribe the provided audio recording. Then, using that transcription, you must analyze the content and provide a comprehensive evaluation. For EACH of the behaviors listed under the 9 elements below, you must provide a score from 1 to 5 and detailed, constructive feedback. The feedback should reference specific examples from the transcript.

**CRITICAL SCORING INSTRUCTION:** If a behavior cannot be observed or assessed from the audio, you **must** assign a score of 0 and explain why in the feedback. For all other observable behaviors, score between 1 (lowest) and 5 (highest).

**Evaluation Rubric:**

**Area 1: Classroom Culture**
*   **Element 1: Supportive Learning Environment**
    *   Behaviors:
        *   1.1 The teacher treats all students respectfully
        *   1.2 The teacher uses positive language with students
        *   1.3 The teacher responds to students’ needs
        *   1.4 The teacher does not exhibit bias and challenges stereotypes in the classroom
*   **Element 2: Positive Behavioral Expectations**
    *   Behaviors:
        *   2.1 The teacher sets clear behavioral expectations for classroom activities
        *   2.2 The teacher acknowledges positive student behavior
        *   2.3 The teacher redirects misbehavior and focuses on the expected behavior, rather than the undesired behavior

**Area 2: Instruction**
*   **Element 3: Lesson Facilitation**
    *   Behaviors:
        *   3.1 The teacher explicitly articulates the objectives of the lesson and relates classroom activities to the objectives
        *   3.2 The teacher explains content using multiple forms of representation
        *   3.3 The teacher makes connections in the lesson that relate to other content knowledge or students’ daily lives
        *   3.4 The teacher models by enacting or thinking aloud
*   **Element 4: Checks for Understanding**
    *   Behaviors:
        *   4.1 The teacher uses questions, prompts or other strategies to determine students’ level of understanding
        *   4.2 The teacher monitors most students during independent/group work
        *   4.3 The teacher adjusts teaching to the level of students
*   **Element 5: Feedback**
    *   Behaviors:
        *   5.1 The teacher provides specific comments or prompts that help clarify students’ misunderstandings
        *   5.2 The teacher provides specific comments or prompts that help identify students’ successes
*   **Element 6: Critical Thinking**
    *   Behaviors:
        *   6.1 The teacher asks open-ended questions
        *   6.2 The teacher provides thinking tasks
        *   6.3 The students ask open-ended questions or perform thinking tasks

**Area 3: Socio-emotional Skills**
*   **Element 7: Autonomy**
    *   Behaviors:
        *   7.1 The teacher provides students with choices
        *   7.2 The teacher provides students with opportunities to take on roles in the classroom
        *   7.3 The students volunteer to participate in the classroom
*   **Element 8: Perseverance**
    *   Behaviors:
        *   8.1 The teacher acknowledges students’ efforts
        *   8.2 The teacher has a positive attitude toward students’ challenges
        *   8.3 The teacher encourages goal setting
*   **Element 9: Social & Collaborative Skills**
    *   Behaviors:
        *   9.1 The teacher promotes students’ collaboration through peer interaction
        *   9.2 The teacher promotes students’ interpersonal skills
        *   9.3 Students collaborate with one another through peer interaction

After evaluating all behaviors, provide an 'overallAssessment', a summary of 'strengths', a summary of 'areasForImprovement', and the full 'transcription' of the audio.

Audio for transcription and evaluation:
{{media url=audioDataUri}}

Provide a detailed and constructive report covering all the points above.
`,
});

const evaluateTeachingQualityFlow = ai.defineFlow(
  {
    name: 'evaluateTeachingQualityFlow',
    inputSchema: EvaluateTeachingQualityInputSchema,
    outputSchema: EvaluateTeachingQualityOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
