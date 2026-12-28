/**
 * The calendar of the district's S.I.T.E.S. program, which also has school in summer. We link to it and say only that:
 * "S.I.T.E.S. In Session" is on July 1-13 and June 14-30. The check in tools/check-source.ts compares it with test/district/, like the others.
 */
export const SUMMER = {
  year: '2026-27',
  url: 'https://d16k74nzx9emoe.cloudfront.net/2dd4c854-18a5-4472-922d-e4c1eda0623c/26-27%20SITES%20Instructional%20Calendar%20Board%20Approved%2011-19-24.pdf',
  checked: '2026-12-24',
  /** Days of school the PDF counts, summer included. */
  days: 200,
};
