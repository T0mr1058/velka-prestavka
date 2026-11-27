import base from './defaultScenario.json'
// Šablona vychází ze struktury výchozího scénáře, takže je vždy platná a dá se rovnou nahrát.
export function makeTemplate() {
  const t = structuredClone(base)
  t.id = 'muj-scenar'
  t.title = 'Název vlastního scénáře'
  t.description = 'Krátký popis tématu.'
  t.locations = [{ ...t.locations[0], id: 'lokace1', name: 'Název lokace', description: 'Co je tu vidět a slyšet.' }]
  const c = { ...t.characters[0], id: 'postava1', name: 'Jméno', locationId: 'lokace1', topic: 'Téma', teaser: 'Čeho si žák na postavě všimne.', intro: ['Popis situace.', '„Co postava říká.“'], missed: 'Co se stalo, když za postavou nikdo nepřišel.' }
  c.facilitator = { question: 'Otázka do kruhu?', followUps: ['Doplňující otázka?'], note: 'Poznámka pro lektora.' }
  c.options = c.options.map((o, i) => ({
    ...o, label: `${i + 1}. volba: odpověď žáka`, reaction: 'Reakce postavy.',
    followUps: o.followUps.map((f, j) => ({
      ...f, label: `Navazující volba ${j + 1}`, reaction: 'Okamžitá reakce (bez prozrazení důsledku).',
      summary: 'První věta shrnutí rozhodnutí. Druhá věta o jeho dopadu.',
      consequence: { text: 'Odložený důsledek ve 2. dějství.', mood: f.consequence.mood, ...(i === 0 && j === 0 ? { choices: [1, 2].map((n) => ({ id: 'g' + n, label: `Nepovinná volba ve 2. dějství ${n}`, result: 'Co následuje.', summary: 'První věta shrnutí. Druhá věta po této volbě.' })) } : {}) },
    })),
  }))
  t.characters = [c]
  return t
}
