'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, getSubmissionById, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';
import { supabase } from '@/lib/supabaseClient';
import { Buffer } from 'buffer';

export async function uploadAudioAction(audioDataUri: string, submissionId: string) {
  try {
    // Convert base64 to buffer
    const base64Str = audioDataUri.split(',')[1];
    const audioBuffer = Buffer.from(base64Str, 'base64');
    const filePath = `public/${submissionId}.webm`;
    
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('recordings') // Bucket name
      .upload(filePath, audioBuffer, {
        contentType: 'audio/webm',
        upsert: true,
      });

    if (error) {
      throw error;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('recordings')
      .getPublicUrl(filePath);
      
    if (!publicUrl) {
        throw new Error('Could not get public URL for the uploaded file.');
    }
    
    // Update submission with the URL
    await updateSubmission(submissionId, { audioUrl: publicUrl });

    return { success: true, audioUrl: publicUrl };

  } catch(error) {
    console.error('Audio upload failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during audio upload.';
    return { success: false, error: errorMessage };
  }
}

export async function addAndEvaluateSubmissionAction(teacherId: string) {
  let submissionId: string | null = null;
  try {
    // 1. Add initial submission record (without audio URL)
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: '', // Will be updated after upload
    });
    submissionId = newSubmission.id;

    revalidatePath('/admin');
    
    return { success: true, submissionId };

  } catch (error) {
    console.error(`Initial submission creation failed:`, error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during submission creation.';
    revalidatePath('/admin');
    return { success: false, error: errorMessage };
  }
}

export async function transcribeAndEvaluateAction(submissionId: string, audioDataUri: string) {
    try {
        // First, upload audio and get URL, then update submission
        const uploadResult = await uploadAudioAction(audioDataUri, submissionId);
        if (!uploadResult.success) {
            throw new Error(uploadResult.error);
        }

        // Revalidate so the UI shows the "Processing" state immediately with audio player
        revalidatePath('/admin');
        revalidatePath('/teacher');

        // 2. Transcribe Audio
        const { transcription } = await transcribeAudio({ audioDataUri });

        if (!transcription) {
          throw new Error('Transcription failed or returned empty.');
        }

        await updateSubmission(submissionId, { transcription });
        revalidatePath('/admin');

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
