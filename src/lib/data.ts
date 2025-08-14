import { createClient } from '@supabase/supabase-js';
import type { Submission } from './types';
import type { Database } from './database.types';

// These variables are now correctly sourced from .env for server-side use.
const supabaseUrl = process.env.SUPABASE_URL!;
// IMPORTANT: We must use the service_role key for server-side writes
// to bypass Row Level Security.
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// This client is used for server-side operations where no user context is needed.
// It uses the service_role key to ensure it has permissions to write.
export const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

// Converts database row to application-facing Submission type
const fromDatabaseRow = (row: any): Submission => ({
  id: row.id,
  teacher_id: row.teacher_id,
  submitted_at: row.submitted_at,
  audio_url: row.audio_url,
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

export const getSubmissionById = async (id: string): Promise<Submission | null> => {
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code !== 'PGRST116') { // Ignore 'exact one row not found' error for this operation
      console.error(`Error fetching submission ${id}:`, error);
    }
    return null;
  }

  return data ? fromDatabaseRow(data) : null;
};

export const addSubmission = async (newSubmission: { teacherId: string, audioUrl: string }): Promise<Submission> => {
  const { data, error } = await supabase
    .from('submissions')
    .insert({
      teacher_id: newSubmission.teacherId,
      audio_url: newSubmission.audioUrl,
      status: 'Pending', // Start as Pending, background job will change it
    })
    .select()
    .single();

  if (error) {
    console.error('Error adding submission:', error);
    throw error;
  }

  return fromDatabaseRow(data);
};

export const updateSubmission = async (id: string, updates: Partial<Omit<Submission, 'id' | 'teacher_id' | 'submitted_at' | 'audio_url'>>): Promise<Submission | null> => {
  const dbUpdates: { [key: string]: any } = {};
  if (updates.status) dbUpdates.status = updates.status;
  if (updates.transcription) dbUpdates.transcription = updates.transcription;
  if (updates.evaluation) dbUpdates.evaluation = updates.evaluation;

  if (Object.keys(dbUpdates).length === 0) {
    const sub = await getSubmissionById(id);
    return sub;
  }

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
