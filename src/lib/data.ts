import { supabase } from './supabaseClient';
import type { Submission } from './types';

// Converts database row to application-facing Submission type
const fromDatabaseRow = (row: any): Submission => ({
  id: row.id,
  teacherId: row.teacher_id,
  submittedAt: row.submitted_at,
  audioUrl: row.audio_url,
  status: row.status,
  transcription: row.transcription,
  evaluation: row.evaluation,
});

export const getSubmissions = async (): Promise<Submission[]> => {
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .order('submitted_at', { ascending: false });

  if (error) {
    console.error('Error fetching submissions:', error);
    throw error;
  }
  
  return data.map(fromDatabaseRow);
};

export const getSubmissionById = async (id: string): Promise<Submission | undefined> => {
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found, which is not an error here
    console.error(`Error fetching submission ${id}:`, error);
    throw error;
  }

  return data ? fromDatabaseRow(data) : undefined;
};

export const addSubmission = async (newSubmission: Omit<Submission, 'id' | 'submittedAt' | 'status' | 'evaluation' | 'transcription' >): Promise<Submission> => {
  const { data, error } = await supabase
    .from('submissions')
    .insert({
      teacher_id: newSubmission.teacherId,
      audio_url: newSubmission.audioUrl,
      status: 'Processing',
      // 'submitted_at' will be set by default in the database
    })
    .select()
    .single();

  if (error) {
    console.error('Error adding submission:', error);
    throw error;
  }

  return fromDatabaseRow(data);
};

export const updateSubmission = async (id: string, updates: Partial<Omit<Submission, 'id' | 'teacherId' | 'submittedAt'>>): Promise<Submission | null> => {
  const dbUpdates: { [key: string]: any } = {};
  if (updates.status) dbUpdates.status = updates.status;
  if (updates.transcription) dbUpdates.transcription = updates.transcription;
  if (updates.evaluation) dbUpdates.evaluation = updates.evaluation;
  if (updates.audioUrl) dbUpdates.audio_url = updates.audioUrl;

  const { data, error } = await supabase
    .from('submissions')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error(`Error updating submission ${id}:`, error);
    return null;
  }
  
  return fromDatabaseRow(data);
};
