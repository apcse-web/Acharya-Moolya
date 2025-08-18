'use server';
import 'dotenv/config';

import { revalidatePath } from 'next/cache';
import { addSubmission, updateSubmission, supabase } from '@/lib/data';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';

export async function uploadAudioAndCreateSubmissionAction(teacherId: string, audioDataUri: string) {
  let submissionId: string | null = null;
  try {
    // Step 1: Upload audio to Supabase Storage
    console.log('Step 1: Uploading audio...');
    const audioBuffer = Buffer.from(audioDataUri.split(',')[1], 'base64');
    const filePath = `audio_${teacherId}_${Date.now()}.opus`;
    
    const { error: uploadError } = await supabase.storage
      .from('audio-submissions')
      .upload(filePath, audioBuffer, {
        contentType: 'audio/opus',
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

    // Step 2: Add initial submission record
    console.log('Step 2: Adding submission to database...');
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: publicUrl,
    });
    submissionId = newSubmission.id;
    console.log(`Submission ${submissionId} created.`);

    // Step 3: Update status to 'Processing'
    console.log(`Updating status to 'Processing' for ${submissionId}...`);
    await updateSubmission(submissionId, { status: 'Processing' });
    revalidatePath('/admin');
    revalidatePath('/teacher');
    console.log(`Status for ${submissionId} updated to Processing.`);

    // Step 4: Call the AI for transcription and evaluation
    console.log(`Evaluating teaching quality for ${submissionId}...`);
    const evaluationResult = await evaluateTeachingQuality({
      audioDataUri: audioDataUri,
    });
    console.log(`Evaluation received for ${submissionId}.`);

    const { transcription, ...evaluation } = evaluationResult;

    // Step 5: Update submission with evaluation, transcription, and 'Evaluated' status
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
