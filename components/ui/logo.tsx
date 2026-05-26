import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center space-x-2 ${className}`}>
      <div className="flex items-center">
        <span className="text-2xl font-bold tracking-tight text-foreground">
          Shopy
        </span>
        <span className="text-2xl font-bold tracking-tight text-accent">
          Jay
        </span>
      </div>
    </Link>
  );
}
