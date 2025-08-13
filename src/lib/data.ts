import { createClient } from '@supabase/supabase-js';
import type { Submission } from './types';
import type { Database } from './database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);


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
    console.error(`Error fetching submission ${id}:`, error);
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

export const updateSubmission = async (id: string, updates: Partial<Omit<Submission, 'id' | 'teacher_id' | 'submitted_at'>>): Promise<Submission | null> => {
  const dbUpdates: { [key: string]: any } = {};
  if (updates.status) dbUpdates.status = updates.status;
  if (updates.transcription) dbUpdates.transcription = updates.transcription;
  if (updates.evaluation) dbUpdates.evaluation = updates.evaluation;
  if (updates.audio_url) dbUpdates.audio_url = updates.audio_url;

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
