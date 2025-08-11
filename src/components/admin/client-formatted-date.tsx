'use client';

import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';

interface ClientFormattedDateProps {
  dateString: string;
}

export default function ClientFormattedDate({ dateString }: ClientFormattedDateProps) {
  const [formattedDate, setFormattedDate] = useState('');

  useEffect(() => {
    // Parsing and formatting happens only on the client-side
    setFormattedDate(format(parseISO(dateString), 'PPpp'));
  }, [dateString]);

  // Render a placeholder or nothing on the server and initial client render
  if (!formattedDate) {
    return null; 
  }

  return <>{formattedDate}</>;
}
