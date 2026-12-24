/** What a tap dials. 911 and 988 stay as they are. */
export function dial(phone: string): string {
  return phone.length === 3 ? `tel:${phone}` : `tel:+1${phone.replace(/\D/g, '').slice(-10)}`;
}

/** 925-555-0100 as people here write it: (925) 555-0100. Other numbers stay as they are. */
export function phoneText(phone: string): string {
  return phone.replace(/^(\d{3})-(\d{3}-\d{4})/, '($1) $2');
}
