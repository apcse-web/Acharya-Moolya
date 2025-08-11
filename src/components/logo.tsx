import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
}

const Logo = ({ className }: LogoProps) => {
  return (
    <div className={cn("flex items-center gap-2 text-primary-foreground", className)}>
      <div className="rounded-lg bg-accent p-2">
        <GraduationCap className="h-6 w-6 text-accent-foreground" />
      </div>
      <div className="flex flex-col">
        <h1 className="font-headline text-2xl font-bold tracking-tighter text-foreground">
          LEAP Acharya Moolya
        </h1>
        <p className="text-xs text-muted-foreground">AI-Powered Evaluation</p>
      </div>
    </div>
  );
};

export default Logo;
