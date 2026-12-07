// Most copy lives here. Projects marked placeholder: true are invented samples: replace them.
export const site = {
  name: 'Gulsher',
  role: 'Designer, engineer and creative developer',
  url: 'https://gulsherahmad.github.io/Portfolio/',
  email: 'gulsherahmadkazi@gmail.com',
  description: 'Gulsher is a designer, engineer and creative developer. Walk down the mountain to see the work.',
  statement: 'Creating stuff. Walk down the mountain to see what I do.',
  socials: [
    { label: 'GitHub', href: 'https://github.com/gulsherahmad' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/gulsherahmadkazi/' },
    { label: 'Instagram', href: 'https://instagram.com/thegulsher' },
  ],
};

export type Project = {
  slug: string; title: string; kind: string; year: string; summary: string;
  problem: string; idea: string; outcome: string; scope: string[];
  seed: number; color: string; placeholder: boolean;
};

export const projects: Project[] = [
  {
    slug: 'tide-table', title: 'Tide table', kind: 'Web app', year: '2026', seed: 1, color: '#2f9fb3', placeholder: true,
    summary: 'A tide timetable you can read at arm’s length, in glare, with wet hands.',
    problem: 'Printed tide tables pack a month into one page. On a phone at the water’s edge, nobody can find today.',
    idea: 'Make today the whole screen. One curve shows the water now, where it is heading, and the next turn in large figures. The month sits one swipe away.',
    outcome: 'Sample outcome: replace with what actually changed for the people who used it.',
    scope: ['Interface design', 'Front-end build', 'Data visualisation'],
  },
  {
    slug: 'night-market', title: 'Night market', kind: 'Identity', year: '2025', seed: 2, color: '#e5883a', placeholder: true,
    summary: 'An identity for a weekly street market, built to survive a photocopier.',
    problem: 'Stallholders make their own signs. Any identity that needed a designer to apply it would be gone by week two.',
    idea: 'One condensed typeface, two colours and a stamp. Anyone can print a sign that still looks like it belongs.',
    outcome: 'Sample outcome: replace with what actually changed for the organisers.',
    scope: ['Identity', 'Signage system', 'Poster templates'],
  },
  {
    slug: 'field-notes', title: 'Field notes', kind: 'Editorial site', year: '2025', seed: 3, color: '#8cb45a', placeholder: true,
    summary: 'A reading site where long articles keep your place and your attention.',
    problem: 'Long pieces were abandoned halfway, and returning readers had to hunt for where they stopped.',
    idea: 'A calm single column, footnotes in the margin and a bookmark that remembers the paragraph, not the scroll position.',
    outcome: 'Sample outcome: replace with reading data or a quote you have permission to use.',
    scope: ['Editorial design', 'Front-end build', 'Content model'],
  },
];

export const services = [
  { name: 'Identity', text: 'Wordmarks, type systems and the rules that keep them consistent after handover.' },
  { name: 'Web design', text: 'Layouts designed around real copy and real images, for phones first and large screens properly.' },
  { name: 'Front-end', text: 'Fast, accessible builds. Semantic HTML, careful CSS and only the JavaScript the idea needs.' },
  { name: 'Motion', text: 'Transitions that show where things went, and stay out of the way when you ask them to.' },
];
