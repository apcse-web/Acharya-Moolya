'use server';

import { revalidatePath } from 'next/cache';
import { addSubmission, updateSubmission } from '@/lib/data';
import { evaluateTeachingQuality } from '@/ai/flows/evaluate-teaching-quality';

// A sample transcription to be used for evaluation since we are no longer using real audio.
const SAMPLE_TRANSCRIPTION = `
Teacher: Good morning, class! Today, we're going to learn about fractions. Can anyone tell me what a fraction is?
Student 1: Is it like a piece of a whole pizza?
Teacher: That's a great way to think about it! Yes, a fraction represents a part of a whole. Let's say I have one whole apple. If I cut it into two equal pieces, what is each piece called?
Student 2: A half?
Teacher: Exactly! One-half. We write it like this. (Teacher writes 1/2 on the board). The number on the bottom tells us how many equal pieces we've divided the whole into. The number on top tells us how many of those pieces we have. Now, let's try another one. If I cut the apple into four equal pieces, and I give you three of them, what fraction of the apple do you have?
Student 3: Three... fourths?
Teacher: You got it! Three-fourths. Excellent work. Now, everyone take out your worksheets, and let's practice identifying some fractions together. I want you to work with your partner on the first three problems.
(Students work in pairs)
Teacher: (Walking around the room) I see some great collaboration here. Team 5, that's a clever way to draw the fraction. Can you explain your thinking to me?
Student 4: We pretended the circle was a cookie, and we shaded in the parts we 'ate'.
Teacher: I love that! Connecting it to something real like a cookie makes it easier to understand. Great job. Okay, everyone, let's review the first problem.
`;

export async function createSubmissionAction(teacherId: string) {
  let submissionId: string | null = null;
  try {
    console.log('Step 1: Adding submission to database...');
    // We pass a placeholder URL as the audio_url is a required field.
    const newSubmission = await addSubmission({
      teacherId,
      audioUrl: 'N/A - Audio removed',
    });
    submissionId = newSubmission.id;
    console.log(`Step 2: Submission ${submissionId} created.`);

    revalidatePath('/admin');
    revalidatePath('/teacher');

    // Kick off background processing (no need to await this)
    processSubmissionInBackground(submissionId);

    return { success: true, submissionId };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during submission.';
    console.error('Full error in createSubmissionAction:', error);
    return { success: false, error: errorMessage };
  }
}

async function processSubmissionInBackground(submissionId: string) {
  try {
    console.log(`Starting background processing for submission ${submissionId}...`);
    
    // Update status to 'Processing'
    await updateSubmission(submissionId, { status: 'Processing', transcription: SAMPLE_TRANSCRIPTION });
    revalidatePath('/admin');
    revalidatePath('/teacher');
    console.log(`Status for ${submissionId} updated to Processing and sample transcription saved.`);
    
    console.log(`Evaluating teaching quality for ${submissionId}...`);
    const evaluation = await evaluateTeachingQuality({
      audioTranscription: SAMPLE_TRANSCRIPTION,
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
