import { Customer, CustomerStatus, COUNTRIES, Invoice, InvoiceStatus, Task, TEAM } from './models';
import { toIsoDate } from './utils';

// Deterministic PRNG so the demo data is stable between resets.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261117);
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
const between = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

export const AVATAR_COLORS = ['#6750a4', '#0b74a8', '#1b8a5a', '#c77700', '#b3261e', '#7d5260', '#006a6a', '#4a5bd4'];

const PEOPLE = [
  ['Olivia Bennett', 'Brightline Studios'], ['Liam Carter', 'Northwind Logistics'], ['Emma Rodriguez', 'Helix Biotech'],
  ['Noah Kim', 'Summit Ventures'], ['Ava Thompson', 'Bluepeak Media'], ['Ethan Walker', 'Ironclad Security'],
  ['Sophia Patel', 'Lumen Energy'], ['Mason Clarke', 'Quantum Retail'], ['Isabella Rossi', 'Verde Foods'],
  ['Lucas Müller', 'Kraftwerk GmbH'], ['Mia Dubois', 'Atelier Lumière'], ['Arjun Mehta', 'Indus Tech'],
  ['Fatima Al Mansoori', 'Desert Rose Trading'], ['Hiro Tanaka', 'Sakura Robotics'], ['Chloe Martin', 'Maple Analytics'],
  ['James O’Neill', 'Harbor Freight Co.'], ['Zara Ahmed', 'Crescent Health'], ['Daniel Silva', 'Rio Digital'],
  ['Grace Lim', 'Lion City Fintech'], ['Ruben de Vries', 'Polder Design'], ['Amelia Scott', 'Outback Outfitters'],
  ['Omar Haddad', 'Falcon Aviation'], ['Hannah Weber', 'Alpen Cloud'], ['Leo Fischer', 'Brücke Partners'],
] as const;

const SERVICES: [string, number][] = [
  ['Website redesign', 4800], ['Monthly retainer', 2500], ['UX research sprint', 3200], ['Brand identity package', 5400],
  ['Cloud hosting (annual)', 1200], ['SEO audit', 950], ['Mobile app development', 9800], ['Support hours', 120],
  ['Analytics dashboard', 3600], ['Content strategy', 1800], ['API integration', 2750], ['Security assessment', 4100],
];

export function seedCustomers(): Customer[] {
  return PEOPLE.map(([name, company], i) => {
    const slug = name.toLowerCase().split(' ')[0]!.replace(/[^a-z]/g, '');
    const domain = company.toLowerCase().replace(/[^a-z]/g, '').slice(0, 14);
    const status: CustomerStatus = i % 7 === 3 ? 'inactive' : i % 5 === 2 ? 'lead' : 'active';
    return {
      id: `c${String(i + 1).padStart(3, '0')}`,
      name,
      company,
      email: `${slug}@${domain}.com`,
      phone: `+1 (555) ${between(200, 999)}-${between(1000, 9999)}`,
      country: COUNTRIES[i % COUNTRIES.length]!,
      status,
      createdAt: toIsoDate(daysAgo(between(30, 720))),
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length]!,
    };
  });
}

export function seedInvoices(customers: Customer[]): Invoice[] {
  const billable = customers.filter((c) => c.status !== 'lead');
  const invoices: Invoice[] = [];
  const year = new Date().getFullYear();
  for (let i = 0; i < 56; i++) {
    const issue = daysAgo(between(0, 360));
    const due = new Date(issue);
    due.setDate(due.getDate() + 30);
    const now = new Date();
    let status: InvoiceStatus;
    if (due < now) {
      status = rand() < 0.82 ? 'paid' : 'overdue';
    } else {
      const r = rand();
      status = r < 0.5 ? 'sent' : r < 0.72 ? 'draft' : 'paid';
    }
    const items = Array.from({ length: between(1, 4) }, () => {
      const [description, unitPrice] = pick(SERVICES);
      const quantity = unitPrice < 200 ? between(5, 40) : between(1, 3);
      return { description, quantity, unitPrice };
    });
    invoices.push({
      id: `i${String(i + 1).padStart(3, '0')}`,
      number: '',
      customerId: pick(billable).id,
      issueDate: toIsoDate(issue),
      dueDate: toIsoDate(due),
      status,
      items,
      taxRate: pick([0, 5, 10, 18]),
      notes: rand() < 0.3 ? 'Thank you for your business. Payment due within 30 days.' : '',
    });
  }
  invoices.sort((a, b) => a.issueDate.localeCompare(b.issueDate));
  invoices.forEach((inv, idx) => (inv.number = `INV-${year}-${String(idx + 1).padStart(4, '0')}`));
  return invoices.reverse();
}

export function seedTasks(): Task[] {
  const raw: [string, string, Task['status'], Task['priority'], string[]][] = [
    ['Finalize Q4 pricing page', 'Review copy with marketing and publish the new tiers.', 'todo', 'high', ['web', 'marketing']],
    ['Migrate invoices to new PDF template', 'Use the brand-approved template and test on all locales.', 'in-progress', 'medium', ['billing']],
    ['Onboard Helix Biotech', 'Kickoff call, workspace setup, and access provisioning.', 'todo', 'high', ['client']],
    ['Fix sidebar overflow on Safari', 'Nav labels clip at 1280px in Safari 17.', 'review', 'low', ['bug', 'web']],
    ['Quarterly security review', 'Rotate keys and audit admin access.', 'todo', 'medium', ['security']],
    ['Customer churn report', 'Cohort analysis for the last 6 months.', 'in-progress', 'medium', ['analytics']],
    ['Set up automated payment reminders', 'Send reminders 3 days before and after due date.', 'review', 'high', ['billing', 'automation']],
    ['Design system: table density tokens', 'Add compact density to data tables.', 'done', 'low', ['design']],
    ['Renew SSL certificates', 'Production and staging domains.', 'done', 'high', ['ops']],
    ['Write API docs for webhooks', 'Document event payloads and retries.', 'in-progress', 'low', ['docs']],
    ['Plan team offsite', 'Shortlist venues and draft agenda.', 'todo', 'low', ['team']],
    ['Close Summit Ventures renewal', 'Send revised proposal with 2-year discount.', 'review', 'medium', ['sales', 'client']],
    ['Archive inactive leads', 'Move leads with no activity in 180 days.', 'done', 'low', ['sales']],
  ];
  return raw.map(([title, description, status, priority, tags], i) => ({
    id: `t${String(i + 1).padStart(3, '0')}`,
    title,
    description,
    status,
    priority,
    tags,
    assignee: TEAM[i % TEAM.length]!,
    dueDate: rand() < 0.8 ? toIsoDate(daysAgo(-between(-5, 21))) : null,
  }));
}
