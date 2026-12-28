import { BASIS_LABEL, CONTACT_BASES, STAGES, STAGE_LABEL, type Prospect } from './prospects'
import { PROMOTION_INTEREST_OPTIONS } from '@/lib/promotion/packages'

const TYPES = { podcast: 'Podcast', network: 'Podcast network', brand: 'Brand', publisher: 'Publisher', agency: 'Agency', event: 'Event', other: 'Other' }

export function prospectFields(p?: Prospect) {
  return [
    { name: 'name', label: 'Podcast or business', value: p?.name, required: true },
    { name: 'business_type', label: 'Type', type: 'select' as const, value: p?.business_type ?? 'podcast', options: Object.entries(TYPES).map(([value, label]) => ({ value, label })) },
    { name: 'website', label: 'Website', type: 'url' as const, value: p?.website },
    { name: 'country', label: 'Country', value: p?.country },
    { name: 'contact_name', label: 'Contact name', value: p?.contact_name },
    { name: 'contact_email', label: 'Contact email', type: 'email' as const, value: p?.contact_email },
    { name: 'contact_source', label: 'Where these details came from', value: p?.contact_source, required: true },
    { name: 'proposed_package', label: 'Package', type: 'select' as const, value: p?.proposed_package ?? 'not_sure', options: PROMOTION_INTEREST_OPTIONS },
    { name: 'estimated_value_pence', label: 'Estimated value (£)', type: 'pounds' as const, value: p?.estimated_value_pence },
    { name: 'stage', label: 'Stage', type: 'select' as const, value: p?.stage ?? 'new', options: STAGES.map(value => ({ value, label: STAGE_LABEL[value] })) },
    { name: 'next_follow_up_on', label: 'Follow up on', type: 'date' as const, value: p?.next_follow_up_on },
    { name: 'contact_basis', label: 'May we email them?', type: 'select' as const, value: p?.contact_basis ?? 'not_assessed', options: CONTACT_BASES.map(value => ({ value, label: BASIS_LABEL[value] })), help: 'In the UK, sole traders and individuals must have agreed first. Companies may be emailed if they can opt out.' },
    { name: 'contact_basis_note', label: 'Reason (needed before any email)', value: p?.contact_basis_note, wide: true, help: 'For example the company name and number, or when and how they agreed.' },
    { name: 'notes', label: 'Notes', type: 'textarea' as const, value: p?.notes },
  ]
}
