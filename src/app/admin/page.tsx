import AdminDashboard from '@/components/admin/dashboard';
import { getSubmissions } from '@/lib/data';

export default async function AdminPage() {
  const submissions = await getSubmissions();

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <h1 className="font-headline text-3xl font-bold text-foreground mb-6">
        Submissions Dashboard
      </h1>
      <AdminDashboard initialSubmissions={submissions} />
    </div>
  );
}
