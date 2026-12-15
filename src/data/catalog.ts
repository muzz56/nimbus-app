/** Fictional catalogue for Nimbus Mobile. Nothing here is real. */

export type Plan = {
  id: string;
  name: string;
  price: number;
  dataGb: number | null;
  tagline: string;
  perks: string[];
  popular?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: 'drizzle',
    name: 'Drizzle',
    price: 25,
    dataGb: 10,
    tagline: 'For light scrollers',
    perks: ['10 GB high-speed data', 'Unlimited talk and text', 'Wi-Fi calling'],
  },
  {
    id: 'breeze',
    name: 'Breeze',
    price: 35,
    dataGb: 40,
    tagline: 'The everyday pick',
    perks: ['40 GB high-speed data', 'Unlimited talk and text', '10 GB hotspot', 'Wi-Fi calling'],
    popular: true,
  },
  {
    id: 'gale',
    name: 'Gale',
    price: 45,
    dataGb: 80,
    tagline: 'Stream without counting',
    perks: ['80 GB high-speed data', 'Unlimited talk and text', '25 GB hotspot', 'Calls to 20 countries'],
  },
  {
    id: 'storm',
    name: 'Storm',
    price: 60,
    dataGb: null,
    tagline: 'No ceiling at all',
    perks: ['Unlimited high-speed data', 'Unlimited talk and text', '50 GB hotspot', 'Calls to 60 countries'],
  },
];

export const planById = (id: string | null | undefined) => PLANS.find((p) => p.id === id) ?? null;

export type AddOnCategory = 'data' | 'travel' | 'calling';

export type AddOn = {
  id: string;
  name: string;
  price: number;
  category: AddOnCategory;
  description: string;
  dataGb?: number;
};

export const ADD_ONS: AddOn[] = [
  {
    id: 'data-5',
    name: '5 GB data top-up',
    price: 10,
    category: 'data',
    description: 'Adds 5 GB high-speed data to this cycle.',
    dataGb: 5,
  },
  {
    id: 'data-15',
    name: '15 GB data top-up',
    price: 25,
    category: 'data',
    description: 'Adds 15 GB high-speed data to this cycle.',
    dataGb: 15,
  },
  { id: 'hotspot-10', name: 'Hotspot boost', price: 6, category: 'data', description: '10 GB extra hotspot for laptops and tablets.' },
  { id: 'roam-day', name: 'Roam day pass', price: 7, category: 'travel', description: 'Use your plan abroad for 24 hours.' },
  { id: 'roam-week', name: 'Roam week pass', price: 35, category: 'travel', description: 'Seven days of roaming in 140 destinations.' },
  { id: 'intl-300', name: 'World calling 300', price: 8, category: 'calling', description: '300 minutes to 80 countries this cycle.' },
  { id: 'intl-text', name: 'World texting', price: 4, category: 'calling', description: 'Unlimited international texts this cycle.' },
];

export const CARRIERS = ['Halcyon Wireless', 'Pinecone Mobile', 'Brightwave Cellular', 'Northstar Talk', 'Other'];
/** Same fictional providers as the Nimbus API's PortProviders query. */
export const LANDLINE_PROVIDERS = ['Cedar Telephone', 'Maple Line Co.', 'Riverbend Voice', 'Other'];

export const AREA_CODES = ['206', '312', '415', '512', '617', '720'];

export type Reward = { id: string; title: string; cost: number; detail: string; icon: string };

export const REWARDS: Reward[] = [
  { id: 'r-data', title: '2 GB bonus data', cost: 500, detail: 'Added to your current cycle.', icon: 'cellular' },
  { id: 'r-credit', title: '$5 account credit', cost: 900, detail: 'Applied to your next renewal.', icon: 'wallet' },
  { id: 'r-roam', title: 'Free roam day', cost: 700, detail: 'One 24-hour roam day pass.', icon: 'airplane' },
  { id: 'r-coffee', title: 'Café voucher', cost: 400, detail: 'A $4 voucher at partner cafés (fictional).', icon: 'cafe' },
  { id: 'r-tree', title: 'Plant a tree', cost: 300, detail: 'We plant one in your name (pretend).', icon: 'leaf' },
];

export type HelpTopic = { id: string; title: string; icon: string; body: string[] };

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'esim',
    title: 'Installing an eSIM',
    icon: 'qr-code',
    body: [
      'Keep Wi-Fi on while the eSIM downloads.',
      'Open the app, go to Account → Change SIM, and tap Install eSIM.',
      'If the status says "not installed yet", wait a minute and check again.',
    ],
  },
  {
    id: 'port',
    title: 'Bringing your number',
    icon: 'swap-horizontal',
    body: [
      'Keep your old service active until the transfer finishes.',
      'You need the account number and transfer PIN from your old provider.',
      'Most mobile transfers finish in minutes; landlines can take 1–3 business days.',
    ],
  },
  {
    id: 'billing',
    title: 'Payments and renewal',
    icon: 'card',
    body: [
      'Your plan renews every 30 days from your account balance.',
      'Add funds by card or voucher any time before your renewal date.',
      'Turn on auto-pay to top up automatically when the balance is short.',
    ],
  },
  {
    id: 'data',
    title: 'Data and speeds',
    icon: 'speedometer',
    body: [
      'After your high-speed data runs out, speeds slow to 512 kbps.',
      'Add a data top-up from Subscription → Shop add-ons.',
      'Hotspot data comes out of your plan allowance.',
    ],
  },
  {
    id: 'travel',
    title: 'Travelling abroad',
    icon: 'airplane',
    body: [
      'Buy a roam pass before you leave.',
      'Roam passes start the first time you use data abroad.',
      'Turn on data roaming in your phone settings.',
    ],
  },
];

export const SURVEY = [
  { id: 'ease', question: 'How easy was it to get set up?' },
  { id: 'recommend', question: 'How likely are you to recommend Nimbus to a friend?' },
];
