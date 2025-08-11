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
  qualityParameters: z
    .string()
    .describe(
      'A comma-separated list of parameters to evaluate the teaching quality against, e.g., clarity, engagement, accuracy.'
    ),
});
export type EvaluateTeachingQualityInput = z.infer<typeof EvaluateTeachingQualityInputSchema>;

const EvaluateTeachingQualityOutputSchema = z.object({
  overallAssessment: z
    .string()
    .describe('An overall assessment of the teaching quality.'),
  parameterBreakdown: z
    .string()
    .describe(
      'A breakdown of the teaching quality based on the provided parameters.'
    ),
  strengths: z.string().describe('Strengths observed in the teaching session.'),
  areasForImprovement: z
    .string()
    .describe('Areas identified for improvement in the teaching session.'),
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
  prompt: `You are an AI assistant specializing in evaluating teaching quality based on audio transcriptions.

You will be provided with a transcription of a teaching session and a list of quality parameters.
Your task is to analyze the transcription and provide a comprehensive evaluation of the teaching quality.

Consider the following parameters:
{{qualityParameters}}

Transcription:
{{audioTranscription}}

Provide an overall assessment, a breakdown based on the parameters, strengths, and areas for improvement.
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
