
export interface CampaignConfig {
  clientName: string;
  industry: string;
  location: string;
  campaignType: 'newsletter' | 'drip_sequence';
  topic: string;
  audience: string;
  tone: string;
}

export interface EmailContent {
  subject: string;
  preheader: string;
  body: string; // HTML content
}

export interface GeneratedCampaign {
  type: 'newsletter' | 'drip_sequence';
  emails: EmailContent[];
}

export interface SavedCampaign extends GeneratedCampaign {
  id: string;
  uid: string;
  title: string;
  industry: string;
  createdAt: string;
  scheduledAt?: string;
  status: 'draft' | 'scheduled' | 'sent';
}

export interface OptimizationAdvice {
  title: string;
  category: 'Operations' | 'Marketing' | 'Financial' | 'Technology';
  impact: 'High' | 'Medium' | 'Low';
  description: string;
  actionItems: string[];
}

export enum Industry {
  GENERAL_CONTRACTOR = 'General Contractor',
  PLUMBING = 'Plumbing',
  HVAC = 'HVAC',
  LANDSCAPING = 'Landscaping',
  ELECTRICAL = 'Electrical',
  ROOFING = 'Roofing',
  PAINTING = 'Painting',
  CARPENTRY = 'Carpentry'
}

export const INDUSTRIES = Object.values(Industry);

export const TONES = [
  'Professional',
  'Friendly',
  'Urgent',
  'Helpful',
  'Persuasive',
  'Trustworthy'
];

export const INDUSTRY_OPTIONS: Record<Industry, { audiences: string[]; topics: string[] }> = {
  [Industry.GENERAL_CONTRACTOR]: {
    audiences: ['Homeowners', 'Commercial Property Owners', 'Real Estate Investors', 'Architects'],
    topics: ['Kitchen & Bath Remodel Promo', 'New Home Addition', 'Commercial Tenant Fit-out', 'Post-Storm Repair Services', 'Free Estimate Special']
  },
  [Industry.PLUMBING]: {
    audiences: ['Residential Homeowners', 'Property Managers', 'General Contractors', 'Restaurant Owners'],
    topics: ['Winter Pipe Protection', 'Tankless Water Heater Upgrade', 'Emergency Leak Repair Service', 'Annual Plumbing Inspection', 'Sewer Line Maintenance']
  },
  [Industry.HVAC]: {
    audiences: ['Homeowners', 'Facility Managers', 'New Construction Builders', 'Small Business Owners'],
    topics: ['Spring AC Tune-Up', 'Fall Furnace Safety Check', 'Smart Thermostat Installation', 'Air Quality & Filtration', 'Energy Efficiency Upgrade']
  },
  [Industry.LANDSCAPING]: {
    audiences: ['Homeowners (HOA)', 'Commercial Campuses', 'Property Management Firms', 'Municipalities'],
    topics: ['Spring Cleanup Package', 'Weekly Lawn Maintenance', 'Hardscaping & Patio Design', 'Irrigation System Winterization', 'Snow Removal Contracts']
  },
  [Industry.ELECTRICAL]: {
    audiences: ['Homeowners', 'Commercial Retailers', 'Industrial Plant Managers', 'General Contractors'],
    topics: ['EV Charger Installation', 'Panel Upgrade Service', 'Whole-Home Generator Promo', 'LED Lighting Retrofit', 'Smart Home Automation']
  },
  [Industry.ROOFING]: {
    audiences: ['Homeowners', 'Insurance Adjusters', 'Commercial Building Owners', 'Condo Associations'],
    topics: ['Free Roof Inspection', 'Storm Damage Assessment', 'Spring Gutter Cleaning', 'Roof Replacement Special', 'Solar Shingle Options']
  },
  [Industry.PAINTING]: {
    audiences: ['Homeowners', 'Interior Designers', 'Real Estate Agents', 'Office Managers'],
    topics: ['Exterior Spring Refresh', 'Interior Color Consultation', 'Cabinet Refinishing', 'Deck Staining & Sealing', 'Commercial Office Repaint']
  },
  [Industry.CARPENTRY]: {
    audiences: ['Homeowners', 'General Contractors', 'Historic Home Owners', 'Retail Shop Owners'],
    topics: ['Custom Built-in Shelving', 'Deck & Porch Construction', 'Window & Door Replacement', 'Trim & Molding Upgrade', 'Rot Repair Services']
  }
};