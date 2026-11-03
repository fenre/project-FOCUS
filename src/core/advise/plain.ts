// The plain-language layer (D-031): every customer-facing word for catalog terms comes from here,
// so jargon can't slip into the advisor. Technical terms stay behind "For your Splunk team".

import type { Difficulty } from '../catalog/types';
import type { PhaseId } from './advise';

export const EFFORT: Record<Difficulty, { label: string; hint: string }> = {
  beginner: { label: 'Easy', hint: 'Mostly turning on data you already have' },
  intermediate: { label: 'Moderate', hint: 'Some setup and tuning' },
  advanced: { label: 'Involved', hint: 'Needs someone who knows Splunk well' },
  expert: { label: 'Specialist', hint: 'Plan time with a Splunk specialist or partner' },
};

export const PHASE_COPY: Record<PhaseId, { title: string; lead: string; after: string }> = {
  visibility: {
    title: 'Get visibility',
    lead: 'Start here. The basics, on the equipment you already have.',
    after: 'You know when equipment goes down, slows down or changes, before users call.',
  },
  ahead: {
    title: 'Get ahead',
    lead: 'Next. Builds on the data from phase 1, so most of the setup is done.',
    after: 'You spot problems early and find the cause faster.',
  },
  further: {
    title: 'Go further',
    lead: 'Later. Deeper checks once the basics run smoothly.',
    after: 'You cover security, compliance and connections across your equipment.',
  },
};

/** What a monitoring type means for an IT manager. Unknown types are left out, not guessed. */
export const TYPE_PLAIN: Record<string, string> = {
  Availability: 'Is it up?',
  Fault: 'What broke?',
  Performance: 'Is it fast enough?',
  Capacity: 'Is it running out of room?',
  Reliability: 'Does it stay stable?',
  Operations: 'Day-to-day running',
  Change: 'What changed?',
  Configuration: 'Is it set up right?',
  Inventory: 'What do we have?',
  Security: 'Is anyone attacking or misusing it?',
  Anomaly: 'Is something unusual going on?',
  Compliance: 'Can we prove we follow the rules?',
  Audit: 'Who did what, when?',
  Risk: 'Where are we exposed?',
};

/** Words that must not appear in the customer view outside "For your Splunk team". */
export const JARGON: readonly string[] = [
  'sourcetype',
  'CIM',
  'SPL',
  'tstats',
  'crawl',
  'index=',
  'datamodel',
];
