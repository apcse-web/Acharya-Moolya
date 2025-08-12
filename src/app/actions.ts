'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, getSubmissionById, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';

export async function addAndEvaluateSubmissionAction(audioDataUri: string, teacherId: string) {
  let submissionId: string | null = null;
  try {
    // 1. Add initial submission record
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: '', // Will be uploaded separately if needed, or stored as data URI
    });
    submissionId = newSubmission.id;
    
    // In a real app, you'd upload the audio to Supabase Storage and get a URL.
    // For simplicity here, we'll just store the large data URI directly in the table.
    // This is not recommended for production due to performance implications.
    await updateSubmission(submissionId, { audioUrl: audioDataUri });

    // Revalidate so the UI shows the "Processing" state immediately
    revalidatePath('/admin');

    // 2. Transcribe Audio
    const { transcription } = await transcribeAudio({ audioDataUri });

    if (!transcription) {
      throw new Error('Transcription failed or returned empty.');
    }

    await updateSubmission(submissionId, { transcription });

    // 3. Evaluate Teaching Quality
    const evaluation = await evaluateTeachingQuality({
      audioTranscription: transcription,
    });

    // 4. Update submission with evaluation and final status
    await updateSubmission(submissionId, { evaluation, status: 'Evaluated' });
    
    revalidatePath('/admin');

    // Return the full updated submission to the client
    const updatedSubmission = await getSubmissionById(submissionId);
    return { success: true, submission: updatedSubmission };

  } catch (error) {
    console.error(`Evaluation failed for submission ${submissionId}:`, error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during evaluation.';
    if (submissionId) {
      await updateSubmission(submissionId, { status: 'Failed' });
    }
    revalidatePath('/admin');
    return { success: false, error: errorMessage };
  }
}
