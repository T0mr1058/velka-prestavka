import { Presentation, Smartphone } from 'lucide-react'
export function Home({ onStudent, onTeacher }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 p-5">
      <header className="animate-rise">
        <h1 className="text-5xl font-extrabold sm:text-7xl">Velká přestávka</h1>
        <p className="mt-4 max-w-xl text-lg text-dim">Dvacet minut mezi hodinami. Lidé, kteří něco řeší. A rozhodnutí, která se projeví až později.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <button onClick={onStudent} className="flex animate-rise flex-col gap-3 rounded-2xl bg-sun p-6 text-left text-board transition-colors hover:bg-[#ffd96e]">
          <Smartphone size={32} /><span className="font-display text-2xl font-bold">Připojit se ke hře</span><span>Mám kód místnosti z tabule.</span>
        </button>
        <button onClick={onTeacher} className="card flex animate-rise flex-col gap-3 p-6 text-left transition-colors hover:bg-raise">
          <Presentation size={32} /><span className="font-display text-2xl font-bold">Vedu hodinu</span><span className="text-dim">Založím místnost a promítnu výsledky.</span>
        </button>
      </div>
    </main>
  )
}
