export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-24 text-center text-foreground">
      <div className="max-w-md space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          NutriCraft
        </h1>
        <p className="text-sm text-foreground/70">
          Application initialized and ready for development.
        </p>
      </div>
    </main>
  );
}
