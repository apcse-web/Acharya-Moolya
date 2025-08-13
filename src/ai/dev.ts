import { config } from 'dotenv';
config(); // This must be the first line to ensure environment variables are loaded.

import '@/ai/flows/evaluate-teaching-quality.ts';
