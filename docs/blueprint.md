# **App Name**: LEAP Acharya Moolya

## Core Features:

- Role-Based Login: Secure authentication for admin and teacher roles.
- Teacher Recording Portal: A Teacher interface dedicated to teaching audio recordings.
- One-Click Audio Recording: Initiate audio recording with a single click, automatically recording for 10 minutes.
- Automatic Submission: Automatically end recording at 10 minutes and submit to processing pipeline, without providing manual submit.
- Audio Transcription: Use the Google STT API to transcribe the recordings.
- AI-Powered Evaluation: AI tool using a Genkit API to assess parameters given and measure teaching quality based on audio analysis. This requires input parameters for the assessment, provided separately.
- Admin Dashboard: Display submissions in a tabular, column-based format resembling a database layout in the admin panel, this requires submissions management.

## Style Guidelines:

- Primary color: Light green (#90EE90) to evoke a fresh, learning-friendly atmosphere.
- Background color: Very light green (#F0FFF0), almost white, providing a clean, uncluttered look.
- Accent color: A slightly more saturated green (#32CD32) to highlight interactive elements and calls to action, such as record or play buttons.
- Font pairing: 'PT Sans' (sans-serif) for body text, paired with 'Playfair' (serif) for headings to add a touch of elegance to the kanban style layout.
- Implement a Kanban-style layout for the admin dashboard to visually organize submissions and their evaluation status, allowing easy drag-and-drop functionality.
- Use minimalist, clear icons in shades of green to represent different actions and categories within the app, enhancing usability and aesthetics.