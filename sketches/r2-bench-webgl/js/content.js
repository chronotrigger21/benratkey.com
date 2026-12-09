// `path` and `node` feed the dev-mode inspector (labels, not prose).
// Panel content per island. Names and titles are real (docs/brief.md); every piece of prose is a copy slot.
// `lm` links a project to its landmark label on the Projects island.
export const CONTENT = {
  projects: {
    path: '/projects', node: '0x01',
    kicker: 'Island · the workshop',
    title: 'Projects',
    items: [
      { name: 'Memex', lm: 'Memex', path: '/projects/memex' },
      { name: 'Hard 17', lm: 'Hard 17', path: '/projects/hard-17' },
      { name: 'Mosswick', lm: 'Mosswick', path: '/projects/mosswick' },
      { name: 'Monoco', lm: 'Monoco', path: '/projects/monoco' },
      { name: 'Lumiere', lm: 'Lumiere', path: '/projects/lumiere' },
      { name: 'Flight award tracker', lm: 'Flight awards', path: '/projects/flight-awards' },
      { name: 'Personal AI agent', lm: 'AI agent', path: '/projects/ai-agent' },
      { name: 'Time Travel', lm: 'Time Travel', path: '/projects/time-travel' },
      { name: 'Unciv controller support', lm: 'Unciv', path: '/projects/unciv' },
    ],
    hint: 'Tap a project to fly to its landmark',
    slot: 'One line: what you make and why',
    cta: 'All projects',
  },
  writing: {
    path: '/writing', node: '0x02',
    kicker: 'Island · the telegraph office',
    title: 'Writing',
    sub: 'What Hath God Wrought',
    items: [
      { name: 'Weekly round up #03: AI and tech', meta: 'Jun 24, 2026', path: '/writing/2026-06-24' },
      { name: 'Weekly round up #02: Games and emulation', meta: 'Jun 11, 2026', path: '/writing/2026-06-11' },
      { name: 'Weekly round up #01: Personal updates from Oregon', meta: 'May 27, 2026', path: '/writing/2026-05-27' },
      { name: 'books I read in 2023', meta: 'Jan 17, 2024', path: '/writing/2024-01-17' },
      { name: 'advice to my past self', meta: 'Jul 13, 2023', path: '/writing/2023-07-13' },
    ],
    slot: 'One line: what the blog is for',
    cta: 'All dispatches',
  },
  guestbook: {
    path: '/guestbook', node: '0x03',
    kicker: 'Island · the inn',
    title: 'Guestbook',
    items: [{ name: 'Sign the book', path: '/guestbook/sign' }, { name: 'Read the entries', path: '/guestbook/entries' }],
    slot: 'One line: an invitation to sign',
    cta: 'Sign the guestbook',
  },
  about: {
    path: '/about', node: '0x04',
    kicker: 'Island · the lighthouse',
    title: 'About',
    items: [{ name: 'Bio', path: '/about' }, { name: 'Now', path: '/now' }, { name: 'Uses', path: '/uses' }],
    slot: 'Two lines: who you are',
    cta: 'More about Ben',
  },
  contact: {
    path: '/contact', node: '0x05',
    kicker: 'Islet · the mailbox',
    title: 'Contact',
    items: [{ name: 'Email', path: 'mailto:' }, { name: 'GitHub', meta: 'chronotrigger21', path: 'github.com/chronotrigger21' }],
    slot: 'One line: how and why to get in touch',
    cta: 'Send a letter',
  },
  friends: {
    path: '/friends', node: '0x06',
    kicker: 'Islets · the campsite',
    title: 'Friends',
    items: [{ name: 'Neighbors', path: '/friends' }, { name: 'Webrings', path: '/friends/rings' }],
    slot: 'One line: who lives nearby',
    cta: 'Visit the neighbors',
  },
  colophon: {
    path: '/colophon', node: '0x07',
    kicker: 'Islet · the cutting mat',
    title: 'Colophon',
    items: [{ name: 'Built with Claude Code', path: '/colophon' }, { name: 'Version archive', path: '/colophon/versions' }, { name: '2023: the Courier site', meta: 'first edition', path: '/colophon/v/2023' }],
    slot: 'One line: how this site was made',
    cta: 'Read the colophon',
  },
};

export const ORDER = ['projects', 'writing', 'guestbook', 'about', 'contact', 'friends', 'colophon'];
