import type { Customer, Engineer, RegionId, Site } from "@/lib/types"

export const CUSTOMERS: Customer[] = [
  {
    id: "vektor",
    name: "Vektor Bank",
    contract: "Gold · 4 hour response",
    contact: "Marina Eliseeva, duty manager",
    phone: "+7 495 120-44-10",
    aliases: ["vektor"],
  },
  {
    id: "severhost",
    name: "Severhost",
    contract: "Silver · next business day",
    contact: "Oleg Baranov, colo",
    phone: "+7 812 440-19-33",
    aliases: ["severhost", "sever host"],
  },
  {
    id: "kama",
    name: "Kama Logistics",
    contract: "Standard · 3 business days",
    contact: "Alina Gataullina, warehouse IT",
    phone: "+7 843 210-66-04",
    aliases: ["kama"],
  },
  {
    id: "lumen",
    name: "Lumen Clinic",
    contract: "Gold · 4 hour response",
    contact: "Dr. Kirill Antonov, clinical IT",
    phone: "+7 495 660-18-20",
    aliases: ["lumen"],
  },
  {
    id: "arktika",
    name: "Arktika Retail",
    contract: "Silver · next business day",
    contact: "Nina Sorokina, infrastructure",
    phone: "+7 495 333-70-15",
    aliases: ["arktika"],
  },
  {
    id: "polytech",
    name: "Polytech University",
    contract: "Standard · 3 business days",
    contact: "Ilya Voronov, lab admin",
    phone: "+7 812 310-55-47",
    aliases: ["polytech", "polytech university"],
  },
  {
    id: "nordchem",
    name: "Nordchem",
    contract: "Gold · 4 hour response",
    contact: "Rustem Khayrullin, plant IT",
    phone: "+7 843 555-01-90",
    aliases: ["nordchem", "nord chem"],
  },
  {
    id: "archive",
    name: "City Archive",
    contract: "Standard · scheduled windows",
    contact: "Yulia Petrova, reading room",
    phone: "+7 495 200-14-77",
    aliases: ["city archive", "archive"],
  },
]

export const SITES: Site[] = [
  {
    id: "vektor-primary",
    customerId: "vektor",
    name: "Primary hall",
    city: "Moscow",
    region: "moscow",
    address: "Presnenskaya embankment 8",
    access: "Cage 12. Escort from the loading dock. Change window closes at 18:00.",
    aliases: ["cage 12", "primary hall", "presnenskaya", "primary"],
  },
  {
    id: "vektor-dr",
    customerId: "vektor",
    name: "DR hall",
    city: "Moscow",
    region: "moscow",
    address: "Volgogradsky prospect 42",
    access: "Row D, hosts 4–6. Badge at reception, then the night guard.",
    aliases: ["dr hall", "volgogradsky", "disaster recovery", "dr site"],
  },
  {
    id: "sever-colo",
    customerId: "severhost",
    name: "Pulkovo colo, hall 3",
    city: "Saint Petersburg",
    region: "spb",
    address: "Pulkovskoye shosse 40",
    access: "Hall 3, cage B. Ticket the colo desk before going upstairs.",
    aliases: ["pulkovo", "hall 3", "colo", "severhost"],
  },
  {
    id: "kama-wh",
    customerId: "kama",
    name: "Warehouse server room",
    city: "Kazan",
    region: "kazan",
    address: "M7 logistics park, building 2",
    access: "Ground floor, behind the dispatch office. Ask Alina.",
    aliases: ["warehouse", "m7", "kama"],
  },
  {
    id: "lumen-hq",
    customerId: "lumen",
    name: "Clinic server room",
    city: "Moscow",
    region: "moscow",
    address: "Usacheva 35",
    access: "Basement, past radiology. Quiet hours 08:00–11:00 on clinic days.",
    aliases: ["clinic", "usacheva", "ehr", "lumen"],
  },
  {
    id: "arktika-msk",
    customerId: "arktika",
    name: "Flagship closet",
    city: "Moscow",
    region: "moscow",
    address: "Tverskaya 19",
    access: "Back office, second floor. Store stays open, so work in the closet.",
    aliases: ["flagship", "tverskaya", "moscow store"],
  },
  {
    id: "arktika-spb",
    customerId: "arktika",
    name: "Store cluster",
    city: "Saint Petersburg",
    region: "spb",
    address: "Nevsky 88",
    access: "Mezzanine rack. The store manager has the key.",
    aliases: ["nevsky", "store cluster", "petersburg store", "spb store"],
  },
  {
    id: "poly-lab",
    customerId: "polytech",
    name: "Compute lab",
    city: "Saint Petersburg",
    region: "spb",
    address: "Politekhnicheskaya 29",
    access: "Lab 214. Students may be in the room; the admin cage is at the back.",
    aliases: ["compute lab", "lab 214", "polytech"],
  },
  {
    id: "nord-plant",
    customerId: "nordchem",
    name: "Plant control room",
    city: "Kazan",
    region: "kazan",
    address: "Sibirsky trakt 22",
    access: "Control room annex. Steel toes, and sign the permit at the gate.",
    aliases: ["plant", "control room", "historian", "nordchem"],
  },
  {
    id: "archive-vault",
    customerId: "archive",
    name: "Vault annex",
    city: "Moscow",
    region: "moscow",
    address: "Znamenka 9",
    access: "Annex behind the reading room. No liquids. Escort stays with you.",
    aliases: ["vault", "znamenka", "reading room", "archive"],
  },
]

export const ENGINEERS: Engineer[] = [
  {
    id: "irina",
    name: "Irina Volkova",
    short: "Irina",
    region: "moscow",
    skills: ["hardware", "storage"],
    weeklyHours: 22,
    color: "#9a3412",
    role: "Storage lead",
  },
  {
    id: "pavel",
    name: "Pavel Semyonov",
    short: "Pavel",
    region: "moscow",
    skills: ["network", "hardware"],
    weeklyHours: 24,
    color: "#1d4ed8",
    role: "Network",
  },
  {
    id: "denis",
    name: "Denis Orlov",
    short: "Denis",
    region: "moscow",
    skills: ["os", "virtualization"],
    weeklyHours: 20,
    color: "#047857",
    role: "Systems",
  },
  {
    id: "olga",
    name: "Olga Belova",
    short: "Olga",
    region: "moscow",
    skills: ["power", "hardware"],
    weeklyHours: 16,
    color: "#a16207",
    role: "Power, part week",
  },
  {
    id: "sergei",
    name: "Sergei Morozov",
    short: "Sergei",
    region: "moscow",
    skills: ["virtualization", "os", "network"],
    weeklyHours: 24,
    color: "#6d28d9",
    role: "Senior, clusters",
  },
  {
    id: "marina",
    name: "Marina Kuznetsova",
    short: "Marina",
    region: "spb",
    skills: ["storage", "hardware"],
    weeklyHours: 22,
    color: "#0f766e",
    role: "Storage, Petersburg",
  },
  {
    id: "alexei",
    name: "Alexei Petrov",
    short: "Alexei",
    region: "spb",
    skills: ["network", "power"],
    weeklyHours: 24,
    color: "#be123c",
    role: "Network, Petersburg",
  },
  {
    id: "timur",
    name: "Timur Nasyrov",
    short: "Timur",
    region: "kazan",
    skills: ["hardware", "os"],
    weeklyHours: 20,
    color: "#c2410c",
    role: "Kazan field",
  },
]

export function customerById(id: string | null | undefined): Customer | undefined {
  if (!id) return undefined
  return CUSTOMERS.find((customer) => customer.id === id)
}

export function siteById(id: string | null | undefined): Site | undefined {
  if (!id) return undefined
  return SITES.find((site) => site.id === id)
}

export function engineerById(id: string | null | undefined): Engineer | undefined {
  if (!id) return undefined
  return ENGINEERS.find((engineer) => engineer.id === id)
}

export function sitesFor(customerId: string | null): Site[] {
  if (!customerId) return []
  return SITES.filter((site) => site.customerId === customerId)
}

export function regionOfSite(siteId: string | null): RegionId | null {
  return siteById(siteId)?.region ?? null
}
