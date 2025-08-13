'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';
import { Buffer } from 'buffer';
import { supabase } from '@/lib/data'; // Use the stable server client

export async function uploadAudioAndCreateSubmissionAction(audioDataUri: string, teacherId: string) {
  let submissionId: string | null = null;
  try {
    // 1. UPLOAD AUDIO FIRST
    const base64Str = audioDataUri.split(',')[1];
    if (!base64Str) {
        throw new Error('Invalid audio data URI: Base64 string not found.');
    }
    const audioBuffer = Buffer.from(base64Str, 'base64');
    const filePath = `${teacherId}-${Date.now()}.webm`;

    console.log(`Uploading to Supabase Storage at path: ${filePath}`);
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('recordings')
      .upload(filePath, audioBuffer, {
        contentType: 'audio/webm',
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase Storage Error:', uploadError);
      throw new Error(`Supabase Storage Error: ${uploadError.message}`);
    }
    console.log('Upload successful:', uploadData);

    const { data: { publicUrl } } = supabase.storage
      .from('recordings')
      .getPublicUrl(filePath);

    if (!publicUrl) {
      throw new Error('Could not get public URL for the uploaded file.');
    }
    console.log(`Got public URL: ${publicUrl}`);

    // 2. CREATE SUBMISSION RECORD WITH THE AUDIO URL
    console.log('Adding submission to database...');
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: publicUrl,
    });
    submissionId = newSubmission.id;
    console.log(`Submission ${submissionId} created.`);

    revalidatePath('/admin');
    revalidatePath('/teacher');

    // 3. KICK OFF BACKGROUND PROCESSING (no need to await this)
    processSubmissionInBackground(submissionId, audioDataUri);

    return { success: true, submissionId };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during submission.';
    console.error('Full error in uploadAudioAndCreateSubmissionAction:', error);
    return { success: false, error: errorMessage };
  }
}

async function processSubmissionInBackground(submissionId: string, audioDataUri: string) {
  try {
    console.log(`Starting background processing for submission ${submissionId}...`);
    // First, update the status to 'Processing' immediately
    await updateSubmission(submissionId, { status: 'Processing' });
    revalidatePath('/admin');
    revalidatePath('/teacher');
    console.log(`Status for ${submissionId} updated to Processing.`);

    console.log(`Transcribing audio for ${submissionId}...`);
    const { transcription } = await transcribeAudio({ audioDataUri });
    if (!transcription) {
      throw new Error('Transcription failed or returned empty.');
    }
    await updateSubmission(submissionId, { transcription });
    revalidatePath('/admin');
    revalidatePath('/teacher');
    console.log(`Transcription for ${submissionId} saved.`);

    console.log(`Evaluating teaching quality for ${submissionId}...`);
    const evaluation = await evaluateTeachingQuality({
      audioTranscription: transcription,
    });

    await updateSubmission(submissionId, { evaluation, status: 'Evaluated' });
    console.log(`Evaluation for ${submissionId} saved. Status updated to Evaluated.`);

    revalidatePath('/admin');
    revalidatePath('/teacher');
  } catch (error) {
    console.error(`Background processing failed for submission ${submissionId}:`, error);
    if (submissionId) {
      try {
        await updateSubmission(submissionId, { status: 'Failed' });
        revalidatePath('/admin');
        revalidatePath('/teacher');
        console.error(`Status for ${submissionId} updated to Failed.`);
      } catch (updateError) {
        console.error(`Failed to update submission status to 'Failed' for ${submissionId}:`, updateError);
      }
    }
  }
}
