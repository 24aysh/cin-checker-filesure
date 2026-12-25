/**
 * Code tables for the state (characters 7-8) and company type (13-15) of a CIN.
 *
 * Compiled from public guides, not an official MCA list, and compared with about 300 real register
 * entries. The register has the last word: a number it knows is valid whatever these say. Source:
 * https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
 */

export interface StateEntry {
  name: string;
  /** Every code that maps to this state; the first is the usual one. */
  codes: string[];
}

export const STATES: StateEntry[] = [
  { name: "Andaman and Nicobar Islands", codes: ["AN"] },
  { name: "Andhra Pradesh", codes: ["AP"] },
  { name: "Arunachal Pradesh", codes: ["AR"] },
  { name: "Assam", codes: ["AS"] },
  { name: "Bihar", codes: ["BR"] },
  { name: "Chandigarh", codes: ["CH"] },
  { name: "Chhattisgarh", codes: ["CT"] },
  { name: "Dadra and Nagar Haveli", codes: ["DN"] },
  { name: "Daman and Diu", codes: ["DD"] },
  { name: "Delhi", codes: ["DL", "DC"] },
  { name: "Goa", codes: ["GA"] },
  { name: "Gujarat", codes: ["GJ"] },
  { name: "Haryana", codes: ["HR"] },
  { name: "Himachal Pradesh", codes: ["HP"] },
  { name: "Jammu and Kashmir", codes: ["JK"] },
  { name: "Jharkhand", codes: ["JH"] },
  { name: "Karnataka", codes: ["KA"] },
  { name: "Kerala", codes: ["KL"] },
  { name: "Ladakh", codes: ["LH"] },
  { name: "Lakshadweep", codes: ["LD"] },
  { name: "Madhya Pradesh", codes: ["MP"] },
  { name: "Maharashtra", codes: ["MH", "PN", "MR", "ME"] },
  { name: "Manipur", codes: ["MN"] },
  { name: "Meghalaya", codes: ["ML"] },
  { name: "Mizoram", codes: ["MZ"] },
  { name: "Nagaland", codes: ["NL"] },
  { name: "Odisha", codes: ["OR", "OD"] },
  { name: "Puducherry", codes: ["PY"] },
  { name: "Punjab", codes: ["PB"] },
  { name: "Rajasthan", codes: ["RJ"] },
  { name: "Sikkim", codes: ["SK"] },
  { name: "Tamil Nadu", codes: ["TN", "TZ"] },
  { name: "Telangana", codes: ["TG", "TS"] },
  { name: "Tripura", codes: ["TR"] },
  { name: "Uttar Pradesh", codes: ["UP", "UW"] },
  { name: "Uttarakhand", codes: ["UR", "UT"] },
  { name: "West Bengal", codes: ["WB", "WR"] },
];

export interface CompanyTypeEntry {
  code: string;
  name: string;
}

export const COMPANY_TYPES: CompanyTypeEntry[] = [
  { code: "PTC", name: "Private limited company" },
  { code: "PLC", name: "Public limited company" },
  { code: "PLN", name: "Public Nidhi company" },
  { code: "OPC", name: "One-person company" },
  { code: "GOI", name: "Central government company" },
  { code: "SGC", name: "State government company" },
  { code: "NPL", name: "Not-for-profit (Section 8) company" },
  { code: "FTC", name: "Private subsidiary of a foreign company" },
  { code: "FLC", name: "Public subsidiary of a foreign company" },
  { code: "GAT", name: "Private company limited by guarantee" },
  { code: "GAP", name: "Public company limited by guarantee" },
  { code: "ULT", name: "Private company with unlimited liability" },
  { code: "ULL", name: "Public company with unlimited liability" },
];
