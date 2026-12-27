const en = {
  locale: 'en-GB',
  pageTitle: 'year-diff: your GitHub year against the one before',
  description: 'Type a GitHub login and see the year as a diff against the year before: commits, pull requests, issues and new repositories.',
  headline: 'What changed in your year on GitHub?',
  lead: 'Type a login. The page compares the year with the one before it, line by line.',
  login: 'GitHub login', year: 'Year', submit: 'Show the diff',
  badLogin: 'A login has letters, digits and hyphens only, up to 39 characters.',
  example: 'An example with made-up numbers',
  resultTitle: (login, year) => `${login}: ${year - 1} to ${year}`,
  sameDays: (from, to) => `Both years are counted from ${from} to ${to}.`,
  fullYears: 'Both years are counted in full.',
  rows: {
    all: 'All contributions', commits: 'Commits', prs: 'Pull requests opened', merged: 'Pull requests merged',
    issues: 'Issues opened', answers: 'Other people\'s threads commented on', reviews: 'Other people\'s pull requests reviewed', repos: 'New repositories',
  },
  same: 'no change', fromZero: 'up from zero', times: (x) => `${x} times as many`, percent: (p) => `${p}`, pending: 'counting',
  titles: {
    owl: ['Night owl', (s) => `${s} of commits between 22:00 and 5:00`],
    early: ['Early bird', (s) => `${s} of commits between 5:00 and 9:00`],
    weekend: ['Weekend builder', (s) => `${s} of activity on Saturdays and Sundays`],
    guest: ['Welcome guest', (s) => `${s} of commits in other people's repositories`],
    closer: ['Closer', (s) => `pull requests merged equal ${s} of those opened`],
    steady: ['Steady hand', (s) => `active on ${s} of days`],
  },
  calendar: { commits: 'Commits day by day', contributions: 'Contributions day by day', months: 'Commits month by month' },
  less: 'fewer', more: 'more', day: 'Day', month: 'Month', count: 'Count', hour: 'Hour',
  active: 'Active days', streak: 'Longest streak', best: 'Busiest day', days: (n) => (n === 1 ? '1 day' : `${n} days`),
  hours: 'Commits by hour', weekdays: 'Activity by weekday',
  topRepos: 'Where the commits went', languages: 'Main language of those repositories', otherLang: 'Other',
  tooMany: 'There are over 1000 public commits, more than GitHub lets a page list without signing in. Days, hours and repositories need a token.',
  empty: 'No public commits in this period.',
  share: 'Take it with you', copy: 'Copy link', copied: 'Link copied', copyFailed: 'Could not copy. The link is in the address bar.', png: 'Download PNG', svg: 'Download SVG',
  cardAlt: (login, year) => `Summary card of ${login} for ${year}`,
  tokenTitle: 'Count private contributions too',
  tokenHelp: 'Without signing in GitHub shows only public activity. With a personal access token the page also gets totals for private work, never repository names. A classic token with no scopes ticked is enough if you turned on private contributions in your profile. The token goes only to api.github.com and is forgotten when you close or reload the page.',
  tokenLabel: 'Personal access token', tokenSubmit: 'Count again with the token',
  hidden: (n) => `${n} of the contributions are private.`,
  loading: 'Asking GitHub', waiting: (s) => `GitHub allows 10 searches a minute. Next batch in ${s} s.`,
  approximate: 'GitHub returned partial results for some searches, so the numbers may be too low.',
  ownOnly: 'This account has over 1000 public commits, so only those in its own repositories are counted here.',
  method: 'Public repositories only. Commits are counted on default branches, by author date, each one once. Threads and reviews are counted in the year the thread was opened. Forks are not counted as new repositories.',
  errors: {
    'not-found': (l) => `There is no GitHub user called ${l}. Check the spelling.`,
    organization: (l) => `${l} is an organization. Type the login of a person.`,
    network: () => 'Could not reach api.github.com. Check the connection or an ad blocker, then try again.',
    limit: (l, t) => `GitHub's hourly limit for this network is used up.${t ? ` Try again after ${t}.` : ' Try again in an hour.'}`,
    token: () => 'GitHub rejected the token. Check that it was copied whole and has not expired.',
    path: () => 'This address does not point to a year. Type a login below.',
    http: () => 'GitHub answered with an error. Try again in a moment.',
  },
  retry: 'Try again', source: 'Source code', notAffiliated: 'An independent project, not affiliated with GitHub.',
  otherLangName: 'Polski',
};

const pl = {
  locale: 'pl-PL',
  pageTitle: 'year-diff: Twój rok na GitHubie na tle poprzedniego',
  description: 'Wpisz login z GitHuba i zobacz rok jako diff względem poprzedniego: commity, pull requesty, zgłoszenia i nowe repozytoria.',
  headline: 'Co się zmieniło w Twoim roku na GitHubie?',
  lead: 'Wpisz login. Strona porówna rok z poprzednim, linia po linii.',
  login: 'Login na GitHubie', year: 'Rok', submit: 'Pokaż diff',
  badLogin: 'Login ma tylko litery, cyfry i łączniki, najwyżej 39 znaków.',
  example: 'Przykład ze zmyślonymi liczbami',
  resultTitle: (login, year) => `${login}: ${year - 1} a ${year}`,
  sameDays: (from, to) => `Oba lata liczone od ${from} do ${to}.`,
  fullYears: 'Oba lata liczone w całości.',
  rows: {
    all: 'Wszystkie kontrybucje', commits: 'Commity', prs: 'Otwarte pull requesty', merged: 'Scalone pull requesty',
    issues: 'Założone zgłoszenia', answers: 'Cudze wątki z komentarzem', reviews: 'Zrecenzowane cudze pull requesty', repos: 'Nowe repozytoria',
  },
  same: 'bez zmian', fromZero: 'od zera', times: (x) => `${x} razy tyle`, percent: (p) => `${p}`, pending: 'liczę',
  titles: {
    owl: ['Nocna zmiana', (s) => `${s} commitów między 22:00 a 5:00`],
    early: ['Ranny ptaszek', (s) => `${s} commitów między 5:00 a 9:00`],
    weekend: ['Weekendowy budowniczy', (s) => `${s} aktywności w soboty i niedziele`],
    guest: ['Mile widziany gość', (s) => `${s} commitów w cudzych repozytoriach`],
    closer: ['Domykacz', (s) => `scalone pull requesty to ${s} otwartych`],
    steady: ['Stała ręka', (s) => `aktywność w ${s} dni`],
  },
  calendar: { commits: 'Commity dzień po dniu', contributions: 'Kontrybucje dzień po dniu', months: 'Commity miesiąc po miesiącu' },
  less: 'mniej', more: 'więcej', day: 'Dzień', month: 'Miesiąc', count: 'Liczba', hour: 'Godzina',
  active: 'Aktywne dni', streak: 'Najdłuższa seria', best: 'Najbardziej pracowity dzień', days: (n) => (n === 1 ? '1 dzień' : `${n} dni`),
  hours: 'Commity według godziny', weekdays: 'Aktywność według dnia tygodnia',
  topRepos: 'Dokąd trafiły commity', languages: 'Główny język tych repozytoriów', otherLang: 'Inne',
  tooMany: 'Publicznych commitów jest ponad 1000, a tylu GitHub nie pozwala wypisać bez logowania. Dni, godziny i repozytoria wymagają tokena.',
  empty: 'Brak publicznych commitów w tym okresie.',
  share: 'Zabierz ze sobą', copy: 'Kopiuj link', copied: 'Link skopiowany', copyFailed: 'Nie udało się skopiować. Link jest w pasku adresu.', png: 'Pobierz PNG', svg: 'Pobierz SVG',
  cardAlt: (login, year) => `Karta z podsumowaniem: ${login}, ${year}`,
  tokenTitle: 'Dolicz prywatne kontrybucje',
  tokenHelp: 'Bez logowania GitHub pokazuje tylko publiczną aktywność. Z osobistym tokenem strona dostanie też sumy z prywatnej pracy, nigdy nazwy repozytoriów. Wystarczy klasyczny token bez zaznaczonych uprawnień, jeśli w profilu masz włączone prywatne kontrybucje. Token trafia tylko do api.github.com i znika po zamknięciu lub odświeżeniu strony.',
  tokenLabel: 'Osobisty token dostępu', tokenSubmit: 'Policz ponownie z tokenem',
  hidden: (n) => `W tym prywatne: ${n}.`,
  loading: 'Pytam GitHuba', waiting: (s) => `GitHub pozwala na 10 wyszukiwań na minutę. Następna porcja za ${s} s.`,
  approximate: 'Dla części wyszukiwań GitHub zwrócił niepełne wyniki, więc liczby mogą być zaniżone.',
  ownOnly: 'To konto ma ponad 1000 publicznych commitów, więc tu liczą się tylko te we własnych repozytoriach.',
  method: 'Tylko publiczne repozytoria. Commity liczone są na gałęziach domyślnych, według daty autora, każdy raz. Wątki i recenzje liczą się w roku założenia wątku. Forki nie są liczone jako nowe repozytoria.',
  errors: {
    'not-found': (l) => `Na GitHubie nie ma użytkownika ${l}. Sprawdź pisownię.`,
    organization: (l) => `${l} to organizacja. Wpisz login osoby.`,
    network: () => 'Nie udało się połączyć z api.github.com. Sprawdź połączenie albo blokadę reklam i spróbuj ponownie.',
    limit: (l, t) => `Godzinny limit GitHuba dla tej sieci jest wyczerpany.${t ? ` Spróbuj po ${t}.` : ' Spróbuj za godzinę.'}`,
    token: () => 'GitHub odrzucił token. Sprawdź, czy jest skopiowany w całości i nie wygasł.',
    path: () => 'Ten adres nie prowadzi do żadnego roku. Wpisz login poniżej.',
    http: () => 'GitHub odpowiedział błędem. Spróbuj za chwilę.',
  },
  retry: 'Spróbuj ponownie', source: 'Kod źródłowy', notAffiliated: 'Niezależny projekt, niepowiązany z GitHubem.',
  otherLangName: 'English',
};

export const STRINGS = { en, pl };

export function formatters(t) {
  const num = new Intl.NumberFormat(t.locale, { useGrouping: 'always' });
  const ratio = new Intl.NumberFormat(t.locale, { maximumFractionDigits: 1 });
  const pct = new Intl.NumberFormat(t.locale, { style: 'percent', maximumFractionDigits: 0 });
  const signed = new Intl.NumberFormat(t.locale, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'always' });
  const date = (iso, opts) => new Intl.DateTimeFormat(t.locale, { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`));
  return {
    num: (n) => num.format(n),
    pct: (n) => pct.format(n),
    dayMonth: (iso) => date(iso, { day: 'numeric', month: 'long' }),
    month: (m) => date(`2024-${String(m + 1).padStart(2, '0')}-01`, { month: 'short' }).replace('.', ''),
    weekday: (d) => date(`2024-01-0${d + 1}`, { weekday: 'short' }).replace('.', ''), // 2024-01-01 was a Monday
    change([before, now]) {
      if (before === now) return t.same;
      if (!before) return t.fromZero;
      if (now / before >= 3) return t.times(ratio.format(now / before));
      return t.percent(signed.format(now / before - 1));
    },
  };
}
