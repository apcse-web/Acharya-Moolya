'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Key, User, Mail, Shield, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

export default function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [role, setRole] = useState<'teacher' | 'admin'>('teacher');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    // This is a mock login. A real app would have proper authentication.
    setTimeout(() => {
      if (role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/teacher');
      }
      router.refresh();
      setIsLoading(false);
    }, 500);
  };

  return (
    <form onSubmit={handleLogin} className="space-y-6 pt-4">
      <div className="space-y-3">
        <Label>Select Your Role</Label>
        <RadioGroup
          defaultValue="teacher"
          className="grid grid-cols-2 gap-4"
          onValueChange={(value) => setRole(value as 'teacher' | 'admin')}
          disabled={isLoading}
        >
          <div>
            <RadioGroupItem value="teacher" id="teacher" className="peer sr-only" />
            <Label
              htmlFor="teacher"
              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
            >
              <UserCheck className="mb-3 h-6 w-6" />
              Teacher
            </Label>
          </div>
          <div>
            <RadioGroupItem value="admin" id="admin" className="peer sr-only" />
            <Label
              htmlFor="admin"
              className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
            >
              <Shield className="mb-3 h-6 w-6" />
              Admin
            </Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email-in">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="email-in"
            type="email"
            placeholder="your.email@example.com"
            required
            className="pl-10"
            disabled={isLoading}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password-in">Password</Label>
        <div className="relative">
          <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="password-in"
            type="password"
            placeholder="Enter your password"
            required
            className="pl-10"
            disabled={isLoading}
          />
        </div>
      </div>
      <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={isLoading}>
        {isLoading ? 'Logging In...' : 'Login'}
      </Button>
    </form>
  );
}
