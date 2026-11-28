// Starting content. Everything here can be changed from the admin panel.
// Text fields support *stars* around a word to colour it terracotta.

export const DEFAULT_SITE = {
  brand: { first: 'Kawthar', last: 'Anfal' },
  seo: {
    title: 'Kawthar Anfal · Muralist',
    description: 'Kawthar Anfal paints murals rich in pattern and colour for courtyards, restaurants, hotels, homes and public spaces.',
  },
  nav: { cta: 'Commission a mural' },
  hero: {
    kicker: 'Murals · Patterns · Public walls',
    title: 'Every wall has a *story* waiting in it',
    text: 'Kawthar Anfal paints murals rich in pattern and colour, inspired by tiled courtyards, painted doors and old market streets.',
    primary: 'See the murals',
    secondary: 'Meet Kawthar',
    images: ['/img/murals/watermelon-summer.jpg', '/img/murals/laughter-by-the-sea-detail.jpg', '/img/murals/crescent-and-acacia.jpg'],
  },
  murals: {
    title: 'Recent *murals*',
    button: 'All projects',
    pageTitle: 'All *murals*',
    pageText: 'Courtyards, restaurants, schools and streets. Every wall below was painted by hand, one shape at a time.',
  },
  about: {
    title: "Hello, I'm *Kawthar*",
    text: 'I grew up in streets full of tiled fountains, carved doors and painted shutters. Today I bring those patterns to walls everywhere: in hotels, schools, cafés and public squares, hand-painted, one shape at a time.',
    image: '/img/murals/laughter-by-the-sea.jpg',
    stats: [
      { value: '62', label: 'murals' },
      { value: '12', label: 'cities' },
      { value: '10', label: 'years' },
    ],
  },
  process: { title: "How we'll *work together*" },
  contact: {
    title: "Let's paint your *wall*",
    text: 'Now booking for 2027: courtyards, restaurants, hotels, homes and public spaces.',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'Email',
    messagePlaceholder: 'Where is the wall, and how big?',
    button: 'Send my request',
    success: 'Thank you! Kawthar will reply within a few days.',
  },
  footer: {
    email: 'hello@kawtharanfal.art',
    phone: '',
    socials: [
      { label: 'Instagram', url: 'https://instagram.com/' },
      { label: 'Pinterest', url: 'https://pinterest.com/' },
    ],
    copyright: '© {year} Kawthar Anfal',
  },
};

export const DEFAULT_MURALS = [
  { title: 'Laughter by the Sea', location: 'Portrait mural', year: null, category: 'Portrait', featured: true,
    description: 'A woman in a bright headwrap laughing with her whole heart, painted against a calm turquoise sea and a palm frond.',
    images: ['/img/murals/laughter-by-the-sea.jpg', '/img/murals/laughter-by-the-sea-detail.jpg'] },
  { title: 'Time Zones', location: 'School hallway', year: null, category: 'School', featured: true,
    description: 'A wall of real clocks above a globe floating in clouds, so pupils can see what time it is across the world on their way to class.',
    images: ['/img/murals/time-zones.jpg'] },
  { title: 'Watermelon Summer', location: 'Portrait mural', year: null, category: 'Portrait', featured: true,
    description: 'Summer in one gesture: a cool slice of watermelon under palm leaves, painted in warm skin tones and patterned cloth.',
    images: ['/img/murals/watermelon-summer.jpg'] },
  { title: 'Crescent & Acacia', location: 'Interior wall', year: null, category: 'Interior', featured: false,
    description: 'A tall figure in a woven hat beneath a crescent sun and an acacia tree, in clay, ochre and black.',
    images: ['/img/murals/crescent-and-acacia.jpg'] },
].map((m, i) => ({ id: 'demo-' + (i + 1), published: true, sort_order: i + 1, ...m }));

export const DEFAULT_STEPS = [
  { title: 'Mint tea & a chat', body: 'Your space, your story and your budget.' },
  { title: 'Pattern sketches', body: 'Two directions shown on a photo of your wall.' },
  { title: 'Painting', body: 'One to three weeks on site, by hand.' },
  { title: 'Reveal', body: 'A small celebration with your guests.' },
].map((s, i) => ({ id: 'step-' + (i + 1), sort_order: i + 1, ...s }));
