'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, getSubmissionById, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';
import { supabase } from '@/lib/supabaseClient';
import { Buffer } from 'buffer';

export async function uploadAudioAndCreateSubmissionAction(audioDataUri: string, teacherId: string) {
  let submissionId: string | null = null;
  try {
    // 1. UPLOAD AUDIO FIRST
    const base64Str = audioDataUri.split(',')[1];
    const audioBuffer = Buffer.from(base64Str, 'base64');
    // Use a unique name for the file, e.g., using a timestamp or a new UUID.
    const filePath = `public/${teacherId}-${Date.now()}.webm`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(filePath, audioBuffer, {
        contentType: 'audio/webm',
        upsert: false, // Don't upsert to avoid overwriting files
      });

    if (uploadError) {
      throw new Error(`Supabase Storage Error: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('recordings')
      .getPublicUrl(filePath);
      
    if (!publicUrl) {
        throw new Error('Could not get public URL for the uploaded file.');
    }

    // 2. CREATE SUBMISSION RECORD WITH THE AUDIO URL
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: publicUrl,
    });
    submissionId = newSubmission.id;
    
    // Invalidate paths to show the new "Processing" submission in the dashboard
    revalidatePath('/admin');
    revalidatePath('/teacher');

    // 3. KICK OFF BACKGROUND PROCESSING (no need to await this on the client)
    // We don't want the client to wait for this long process.
    // This will run on the server after the initial response has been sent.
    processSubmissionInBackground(submissionId, audioDataUri);

    // 4. Return success and the new submission ID to the client immediately
    return { success: true, submissionId };

  } catch(error) {
    console.error('Submission and upload failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during submission.';
    // No need to revalidate here, as the action failed before completion.
    return { success: false, error: errorMessage };
  }
}

// This function is not exported, so it can't be called from the client directly.
// It runs on the server after the initial request is handled.
async function processSubmissionInBackground(submissionId: string, audioDataUri: string) {
    try {
        // Transcribe Audio
        const { transcription } = await transcribeAudio({ audioDataUri });
        if (!transcription) {
          throw new Error('Transcription failed or returned empty.');
        }
        await updateSubmission(submissionId, { transcription });
        revalidatePath('/admin');

        // Evaluate Teaching Quality
        const evaluation = await evaluateTeachingQuality({
          audioTranscription: transcription,
        });

        // Update submission with evaluation and final status
        await updateSubmission(submissionId, { evaluation, status: 'Evaluated' });
        
        // Final revalidation to show the "Evaluated" status
        revalidatePath('/admin');
        revalidatePath('/teacher');

    } catch (error) {
        console.error(`Background processing failed for submission ${submissionId}:`, error);
        if (submissionId) {
          await updateSubmission(submissionId, { status: 'Failed' });
        }
        revalidatePath('/admin');
        revalidatePath('/teacher');
    }
}

// This action remains for fetching the final result, if needed, though not currently used.
export async function getSubmissionResultAction(submissionId: string) {
    try {
        const submission = await getSubmissionById(submissionId);
        if (!submission) {
            return { success: false, error: 'Submission not found.' };
        }
        return { success: true, submission };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, error: errorMessage };
    }
}
