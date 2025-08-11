'use server';

/**
 * @fileOverview Evaluates the quality of teaching based on an audio transcription and predefined parameters.
 *
 * - evaluateTeachingQuality - A function that handles the evaluation process.
 * - EvaluateTeachingQualityInput - The input type for the evaluateTeachingQuality function.
 * - EvaluateTeachingQualityOutput - The return type for the evaluateTeachingQuality function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EvaluateTeachingQualityInputSchema = z.object({
  audioTranscription: z
    .string()
    .describe('The transcription of the audio recording of the teaching session.'),
});
export type EvaluateTeachingQualityInput = z.infer<typeof EvaluateTeachingQualityInputSchema>;

const EvaluateTeachingQualityOutputSchema = z.object({
  overallAssessment: z
    .string()
    .describe('An overall assessment of the teaching quality.'),
  parameterBreakdown: z
    .string()
    .describe(
      'A breakdown of the teaching quality based on the standard parameters (Clarity, Engagement, Pace, Enthusiasm, Questioning Skills).'
    ),
  strengths: z.string().describe('Strengths observed in the teaching session.'),
  areasForImprovement: z
    .string()
    .describe('Areas identified for improvement in the teaching session.'),
  dictionQuality: z.string().describe('Assessment of the teacher\'s diction and language clarity.'),
  interactionQuality: z.string().describe('Evaluation of the teacher\'s interaction with the children.'),
  childFriendliness: z.string().describe('Assessment of the teaching style\'s child-friendliness and use of playful learning.'),
  mistakesAndErrors: z.string().describe('Specific examples of mistakes or errors made during the session.'),
});
export type EvaluateTeachingQualityOutput = z.infer<typeof EvaluateTeachingQualityOutputSchema>;

export async function evaluateTeachingQuality(
  input: EvaluateTeachingQualityInput
): Promise<EvaluateTeachingQualityOutput> {
  return evaluateTeachingQualityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'evaluateTeachingQualityPrompt',
  input: {schema: EvaluateTeachingQualityInputSchema},
  output: {schema: EvaluateTeachingQualityOutputSchema},
  prompt: `You are an AI assistant specializing in evaluating the quality of elementary school teaching based on audio transcriptions.

You will be provided with a transcription of a teaching session. Your task is to analyze the transcription and provide a comprehensive evaluation.

Evaluate the following aspects:
1.  **Standard Parameters**: Assess Clarity, Engagement, Pace, Enthusiasm, and Questioning Skills. Provide a summary in 'parameterBreakdown'.
2.  **Diction Quality**: Analyze the teacher's clarity of speech, pronunciation, and language.
3.  **Interaction Quality**: How well does the teacher interact with the students? Is it a two-way conversation?
4.  **Child Friendliness**: Is the tone and approach suitable for children? Is there evidence of playful learning techniques?
5.  **Mistakes and Errors**: Pinpoint any specific factual errors, significant grammatical mistakes, or pedagogical missteps. If there are none, state that clearly.
6.  **Strengths**: Summarize the key strengths of the session.
7.  **Areas for Improvement**: Provide constructive feedback on what could be improved.
8.  **Overall Assessment**: Give a final, overall summary of the teaching quality.


Transcription:
{{audioTranscription}}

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
