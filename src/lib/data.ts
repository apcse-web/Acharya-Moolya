import type { Submission } from './types';

// In-memory store for submissions
let submissions: Submission[] = [];

// This is a workaround to prevent the in-memory store from being reset during hot-reloading in development.
if (process.env.NODE_ENV === 'development') {
  if (!(global as any).submissions) {
    (global as any).submissions = [];
  }
  submissions = (global as any).submissions;
}

export const getSubmissions = async (): Promise<Submission[]> => {
  // Return a deep copy to prevent direct mutation
  return JSON.parse(JSON.stringify(submissions.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())));
};

export const getSubmissionById = async (id: string): Promise<Submission | undefined> => {
  const submission = submissions.find((s) => s.id === id);
  return submission ? JSON.parse(JSON.stringify(submission)) : undefined;
};

export const addSubmission = async (newSubmission: Omit<Submission, 'id' | 'submittedAt' | 'status'>): Promise<Submission> => {
  const submission: Submission = {
    ...newSubmission,
    id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    submittedAt: new Date().toISOString(),
    status: 'Processing',
  };
  submissions.push(submission);
  return JSON.parse(JSON.stringify(submission));
};

export const updateSubmission = async (id: string, updates: Partial<Omit<Submission, 'id'>>): Promise<Submission | null> => {
  const index = submissions.findIndex((s) => s.id === id);
  if (index !== -1) {
    submissions[index] = { ...submissions[index], ...updates };
    return JSON.parse(JSON.stringify(submissions[index]));
  }
  return null;
};
