import AdminDashboard from '@/components/admin/dashboard';
import { getSubmissions } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';

export default async function AdminPage() {
  const submissions = await getSubmissions();

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-headline text-3xl font-bold text-foreground">
          Submissions Dashboard
        </h1>
      </div>
      <AdminDashboard initialSubmissions={submissions} />
    </div>
  );
}
