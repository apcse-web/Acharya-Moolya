'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, updateSubmission } from '@/lib/data';
import { transcribeAudio } from '@/ai/flows/transcribe-audio';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { Buffer } from 'buffer';

export async function uploadAudioAndCreateSubmissionAction(audioDataUri: string, teacherId: string) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options) {
          cookieStore.set(name, value, options);
        },
        remove(name: string, options) {
          cookieStore.delete(name, options);
        },
      },
    }
  );

  let submissionId: string | null = null;
  try {
    // 1. UPLOAD AUDIO FIRST
    const base64Str = audioDataUri.split(',')[1];
    const audioBuffer = Buffer.from(base64Str, 'base64');
    const filePath = `${teacherId}-${Date.now()}.webm`;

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

    revalidatePath('/admin');
    revalidatePath('/teacher');

    // 3. KICK OFF BACKGROUND PROCESSING (no need to await this)
    processSubmissionInBackground(submissionId, audioDataUri);

    return { success: true, submissionId };

  } catch (error) {
    console.error('Submission and upload failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during submission.';
    return { success: false, error: errorMessage };
  }
}

async function processSubmissionInBackground(submissionId: string, audioDataUri: string) {
  try {
    // First, update the status to 'Processing' immediately
    await updateSubmission(submissionId, { status: 'Processing' });
    revalidatePath('/admin');
    revalidatePath('/teacher');

    const { transcription } = await transcribeAudio({ audioDataUri });
    if (!transcription) {
      throw new Error('Transcription failed or returned empty.');
    }
    await updateSubmission(submissionId, { transcription });
    revalidatePath('/admin');
    revalidatePath('/teacher');

    const evaluation = await evaluateTeachingQuality({
      audioTranscription: transcription,
    });

    await updateSubmission(submissionId, { evaluation, status: 'Evaluated' });

    revalidatePath('/admin');
    revalidatePath('/teacher');
  } catch (error) {
    console.error(`Background processing failed for submission ${submissionId}:`, error);
    if (submissionId) {
      try {
        await updateSubmission(submissionId, { status: 'Failed' });
        revalidatePath('/admin');
        revalidatePath('/teacher');
      } catch (updateError) {
        console.error(`Failed to update submission status to 'Failed' for ${submissionId}:`, updateError);
      }
    }
  }
}
