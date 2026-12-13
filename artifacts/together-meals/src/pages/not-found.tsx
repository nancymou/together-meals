import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] lamp grid place-items-center px-6">
      <div className="text-center max-w-md rise">
        <p className="font-mono text-primary font-bold tracking-widest">FTN-00404</p>
        <h1 className="font-serif text-5xl mt-3">This hallway doesn't go anywhere.</h1>
        <p className="text-muted-foreground mt-4">The page you were looking for isn't here. Let's walk you back.</p>
        <Link href="/" data-testid="link-home" className="inline-block mt-8 rounded-full bg-primary text-primary-foreground px-6 py-3 font-semibold hover:-translate-y-0.5 transition">
          Back to giving a meal
        </Link>
      </div>
    </div>
  );
}
