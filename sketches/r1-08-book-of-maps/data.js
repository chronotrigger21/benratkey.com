// Plates and their places. Names and dates are real (from docs/brief.md); every piece of prose is a copy slot.
export const PLATES = [
  {
    n: 1, numeral: "I", title: "The Projects", tab: "Projects", treatment: "Land relief", color: "#7d8757",
    pages: [1, 2], unit: "project",
    places: [
      { id: "memex", name: "Memex", type: "town", feature: "town", x: 330, y: 300, lab: [9, 4, "start"], big: true, href: "/projects/memex" },
      { id: "hard17", name: "Hard 17", type: "peak", feature: "summit", x: 168, y: 214, lab: [0, -12, "middle"], sub: "1,717", big: true, href: "/projects/hard-17" },
      { id: "mosswick", name: "Mosswick", type: "village", feature: "village", x: 312, y: 452, lab: [9, 4, "start"], big: true, href: "/projects/mosswick" },
      { id: "monoco", name: "Monoco", type: "town", feature: "town", x: 190, y: 540, lab: [-9, 4, "end"], big: true, href: "/projects/monoco" },
      { id: "lumiere", name: "Lumiere", type: "beacon", feature: "beacon", x: 468, y: 190, lab: [0, -13, "middle"], href: "/projects/lumiere" },
      { id: "flight", name: "Flight award\ntracker", type: "airfield", feature: "airfield", x: 372, y: 612, lab: [-10, -4, "end"], href: "/projects/flight-award-tracker" },
      { id: "agent", name: "Personal\nAI agent", type: "tower", feature: "tower", x: 470, y: 392, lab: [10, -2, "start"], href: "/projects/personal-ai-agent" },
      { id: "timetravel", name: "Time Travel", type: "ruins", feature: "ruins", x: 112, y: 404, lab: [0, 20, "middle"], href: "/projects/time-travel" },
      { id: "unciv", name: "Unciv controller\nsupport", type: "fort", feature: "fort", x: 330, y: 146, lab: [12, 0, "start"], href: "/projects/unciv-controller" },
    ],
  },
  {
    n: 2, numeral: "II", title: "What Hath God Wrought", tab: "Writing", treatment: "Sea chart", color: "#6f8a80",
    pages: [3, 4], unit: "post",
    places: [
      { id: "wr03", name: "Weekly round up #03", type: "island", feature: "island", date: "Jun 24, 2026", x: 438, y: 150, amp: 0.4, r: 30, lab: [0, -14, "middle"], href: "/writing/weekly-round-up-03" },
      { id: "wr02", name: "Weekly round up #02", type: "island", feature: "island", date: "Jun 11, 2026", x: 512, y: 226, amp: 0.36, r: 25, lab: [0, 26, "end"], href: "/writing/weekly-round-up-02" },
      { id: "wr01", name: "Weekly round up #01", type: "island", feature: "island", date: "May 27, 2026", x: 424, y: 300, amp: 0.38, r: 28, lab: [0, 30, "middle"], href: "/writing/weekly-round-up-01" },
      { id: "books", name: "books I read in 2023", type: "bank", feature: "bank", date: "Jan 17, 2024", x: 236, y: 240, amp: 0.2, r: 48, lab: [0, 20, "middle"], href: "/writing/books-2023" },
      { id: "advice", name: "advice to my past self", type: "light", feature: "light", date: "Jul 13, 2023", x: 168, y: 444, amp: 0.34, r: 15, lab: [0, 22, "middle"], href: "/writing/advice" },
      { id: "philly", name: "Philadelphia and Vibecamp", type: "pd", feature: "islet (PD)", date: "Jun 12, 2023", x: 300, y: 560, amp: 0.3, r: 12, lab: [0, 20, "middle"], sub: "(PD) · to be recovered", href: "/writing/philadelphia-vibecamp" },
      { id: "jesus", name: "an open letter\nto jesus christ", type: "island", feature: "island", date: "Jan 30, 2022", x: 470, y: 452, amp: 0.42, r: 40, lab: [0, -40, "middle"], href: "/writing/open-letter" },
      { id: "deepfates", name: "worldview interview\nwith deepfates", type: "rock", feature: "rock", date: "Dec 15, 2021", x: 150, y: 640, amp: 0.3, r: 11, lab: [12, -4, "start"], href: "/writing/worldview-deepfates" },
      { id: "beast", name: "worldview interview\nwith BEAST", type: "rock", feature: "rock", date: "Oct 30, 2021", x: 232, y: 700, amp: 0.3, r: 11, lab: [12, -2, "start"], href: "/writing/worldview-beast" },
    ],
  },
  {
    n: 3, numeral: "III", title: "The Town", tab: "Town", treatment: "Town plan", color: "#8a6a4a",
    pages: [5, 6], unit: "section",
    streets: [["High Street", "C–D 1–8"], ["Market Sq.", "D3"], ["Projects Road", "A–C 3"], ["The Common", "B2"], ["Harbour Street", "D–F 4"], ["The Mill Race", "A–F 4–6"], ["Mill Lane", "A–F 6"]],
    places: [
      { id: "guestbook", name: "Guestbook", type: "hall", feature: "town hall", cell: null, x: 0, y: 0, lab: [0, -20, "middle"], big: true, href: "/guestbook" },
      { id: "about", name: "About", type: "house", feature: "house", cell: "8,2", lab: [0, -18, "middle"], big: true, href: "/about" },
      { id: "contact", name: "Contact", type: "post", feature: "post office", cell: "6,6", lab: [0, -18, "middle"], big: true, href: "/contact" },
      { id: "friends", name: "Friends", type: "terrace", feature: "terrace", cell: "2,9", lab: [0, -18, "middle"], big: true, href: "/friends" },
      { id: "colophon", name: "Colophon", type: "press", feature: "print works & archive", cell: "7,9", lab: [0, -18, "middle"], big: true, href: "/colophon" },
    ],
  },
];

// Plate extents on the key map (viewBox 600x420)
export const KEY_RECTS = {
  1: [36, 34, 186, 248],
  2: [352, 62, 196, 261],
  3: [270, 262, 44, 58],
};
