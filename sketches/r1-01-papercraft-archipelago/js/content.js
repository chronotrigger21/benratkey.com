// Panel content per island. Names and titles are real (docs/brief.md); every piece of prose is a copy slot.
// `lm` links a project to its landmark label on the Projects island.
export const CONTENT = {
  projects: {
    kicker: 'Island · the workshop',
    title: 'Projects',
    items: [
      { name: 'Memex', lm: 'Memex' },
      { name: 'Hard 17', lm: 'Hard 17' },
      { name: 'Mosswick', lm: 'Mosswick' },
      { name: 'Monoco', lm: 'Monoco' },
      { name: 'Lumiere', lm: 'Lumiere' },
      { name: 'Flight award tracker', lm: 'Flight awards' },
      { name: 'Personal AI agent', lm: 'AI agent' },
      { name: 'Time Travel', lm: 'Time Travel' },
      { name: 'Unciv controller support', lm: 'Unciv' },
    ],
    hint: 'Tap a project to fly to its landmark',
    slot: 'One line: what you make and why',
    cta: 'All projects',
  },
  writing: {
    kicker: 'Island · the telegraph office',
    title: 'Writing',
    sub: 'What Hath God Wrought',
    items: [
      { name: 'Weekly round up #03: AI and tech', meta: 'Jun 24, 2026' },
      { name: 'Weekly round up #02: Games and emulation', meta: 'Jun 11, 2026' },
      { name: 'Weekly round up #01: Personal updates from Oregon', meta: 'May 27, 2026' },
      { name: 'books I read in 2023', meta: 'Jan 17, 2024' },
      { name: 'advice to my past self', meta: 'Jul 13, 2023' },
    ],
    slot: 'One line: what the blog is for',
    cta: 'All dispatches',
  },
  guestbook: {
    kicker: 'Island · the inn',
    title: 'Guestbook',
    items: [{ name: 'Sign the book' }, { name: 'Read the entries' }],
    slot: 'One line: an invitation to sign',
    cta: 'Sign the guestbook',
  },
  about: {
    kicker: 'Island · the lighthouse',
    title: 'About',
    items: [{ name: 'Bio' }, { name: 'Now' }, { name: 'Uses' }],
    slot: 'Two lines: who you are',
    cta: 'More about Ben',
  },
  contact: {
    kicker: 'Islet · the mailbox',
    title: 'Contact',
    items: [{ name: 'Email' }, { name: 'GitHub', meta: 'chronotrigger21' }],
    slot: 'One line: how and why to get in touch',
    cta: 'Send a letter',
  },
  friends: {
    kicker: 'Islets · the campsite',
    title: 'Friends',
    items: [{ name: 'Neighbors' }, { name: 'Webrings' }],
    slot: 'One line: who lives nearby',
    cta: 'Visit the neighbors',
  },
  colophon: {
    kicker: 'Islet · the cutting mat',
    title: 'Colophon',
    items: [{ name: 'Built with Claude Code' }, { name: 'Version archive' }, { name: '2023: the Courier site', meta: 'first edition' }],
    slot: 'One line: how this site was made',
    cta: 'Read the colophon',
  },
};

export const ORDER = ['projects', 'writing', 'guestbook', 'about', 'contact', 'friends', 'colophon'];
