'use server';
import 'dotenv/config';

import { revalidatePath } from 'next/cache';
import { addSubmission, updateSubmission, supabase } from '@/lib/data';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';

export async function uploadAudioAndCreateSubmissionAction(teacherId: string, audioDataUri: string) {
  let submissionId: string | null = null;
  try {
    // Step 1: Validate the audio data URI
    console.log('Step 1: Validating audio data...');
    if (!audioDataUri || !audioDataUri.startsWith('data:audio/') || !audioDataUri.includes(';base64,')) {
      throw new Error('Invalid or empty audio data received from recorder.');
    }
    const parts = audioDataUri.split(',');
    if (parts.length !== 2 || !parts[1]) {
      throw new Error('Invalid or empty audio data payload.');
    }
    const base64Data = parts[1];
    const mimeType = parts[0].split(':')[1].split(';')[0];
    console.log(`Audio validated. MIME type: ${mimeType}`);

    // Step 2: Upload audio to Supabase Storage
    console.log('Step 2: Uploading audio...');
    const audioBuffer = Buffer.from(base64Data, 'base64');
    const filePath = `audio_${teacherId}_${Date.now()}.webm`;
    
    const { error: uploadError } = await supabase.storage
      .from('audio-submissions')
      .upload(filePath, audioBuffer, {
        contentType: 'audio/webm',
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase upload error:', uploadError);
      throw new Error(`Failed to upload audio: ${uploadError.message}`);
    }
    console.log('Audio uploaded successfully.');

    // Get public URL for the uploaded file
    const { data: { publicUrl } } = supabase.storage
      .from('audio-submissions')
      .getPublicUrl(filePath);

    // Step 3: Add initial submission record
    console.log('Step 3: Adding submission to database...');
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: publicUrl,
    });
    submissionId = newSubmission.id;
    console.log(`Submission ${submissionId} created.`);

    // Step 4: Update status to 'Processing'
    console.log(`Updating status to 'Processing' for ${submissionId}...`);
    await updateSubmission(submissionId, { status: 'Processing' });
    revalidatePath('/admin');
    revalidatePath('/teacher');
    console.log(`Status for ${submissionId} updated to Processing.`);

    // Step 5: Call the AI for transcription and evaluation
    console.log(`Evaluating teaching quality for ${submissionId}...`);
    const evaluationResult = await evaluateTeachingQuality({
      mimeType: mimeType,
      audioBase64: base64Data,
    });
    console.log(`Evaluation received for ${submissionId}.`);

    const { transcription, ...evaluation } = evaluationResult;

    // Step 6: Update submission with evaluation, transcription, and 'Evaluated' status
    await updateSubmission(submissionId, { 
      evaluation, 
      transcription: transcription,
      status: 'Evaluated' 
    });
    console.log(`Evaluation for ${submissionId} saved. Status updated to Evaluated.`);

    // Final revalidation to ensure UI is up-to-date
    revalidatePath('/admin');
    revalidatePath('/teacher');
    
    console.log(`Process finished successfully for ${submissionId}.`);
    return { success: true, submissionId };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    console.error('Error in createSubmissionAction:', error);
    
    // If a submission was created, try to mark it as Failed
    if (submissionId) {
      try {
        await updateSubmission(submissionId, { status: 'Failed' });
        revalidatePath('/admin');
        revalidatePath('/teacher');
      } catch (updateError) {
        console.error(`Failed to update submission status to 'Failed' for ${submissionId}:`, updateError);
      }
    }
    
    return { success: false, error: `Submission failed: ${errorMessage}` };
  }
}
