'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, getSubmissionById, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';

export async function addSubmissionAction(audioDataUri: string) {
  try {
    await addSubmission({
      teacherName: 'Teacher', // In a real app, this would come from session
      audioUrl: audioDataUri,
    });
    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    console.error('Failed to add submission:', error);
    return { success: false, error: 'Could not save the recording. Please try again.' };
  }
}

export async function evaluateSubmissionAction(submissionId: string) {
  try {
    const submission = await getSubmissionById(submissionId);
    if (!submission) {
      throw new Error('Submission not found.');
    }

    if (!submission.audioUrl) {
      throw new Error('Audio data is missing.');
    }

    // 1. Transcribe Audio
    const { transcription } = await transcribeAudio({ audioDataUri: submission.audioUrl });

    if (!transcription) {
      throw new Error('Transcription failed or returned empty.');
    }

    await updateSubmission(submissionId, { transcription });

    // 2. Evaluate Teaching Quality
    const evaluation = await evaluateTeachingQuality({
      audioTranscription: transcription,
    });

    // 3. Update submission with evaluation
    await updateSubmission(submissionId, { evaluation, status: 'Evaluated' });

    revalidatePath('/admin');
    
    // Return the full updated submission to the client
    const updatedSubmission = await getSubmissionById(submissionId);
    return { success: true, submission: updatedSubmission };

  } catch (error) {
    console.error('Evaluation failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during evaluation.';
    // Optionally update submission status to 'Failed'
    // await updateSubmission(submissionId, { status: 'Failed' });
    return { success: false, error: errorMessage };
  }
}
