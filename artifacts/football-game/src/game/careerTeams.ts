// careerTeams.ts — Fictional team data for Career Mode level-based team selection
// BLF (Big League Football) uses the existing TEAMS array from teams.ts.
// This file provides college and high school fictional teams.

export type ContenderTier = 'rebuilding' | 'developing' | 'playoff' | 'contender' | 'super';
export type MarketSize = 'small' | 'medium' | 'large';

export interface CollegeTeam {
  name: string;
  abbr: string;
  offScheme: string;
  defScheme: string;
  prestige: number; // 1–5
  record: { w: number; l: number };
  conference: string;
}

export interface HSTeam {
  name: string;
  city: string;
  state: string;
  offScheme: string;
  defScheme: string;
  record: { w: number; l: number };
}

// 32 fictional college programs sorted loosely by prestige descending
export const COLLEGE_TEAMS: CollegeTeam[] = [
  // ── Prestige 5 — Elite Programs ───────────────────────────────────────────
  { name: 'Westbrook University',       abbr: 'WBU', offScheme: 'Air Raid',        defScheme: 'Man Coverage',  prestige: 5, record: { w: 11, l: 2 }, conference: 'Western Athletic Conference' },
  { name: 'Pacific Ridge University',   abbr: 'PRU', offScheme: 'Vertical Attack', defScheme: 'Zone Coverage', prestige: 5, record: { w: 12, l: 1 }, conference: 'Pacific Athletic Conference' },
  { name: 'Central State University',   abbr: 'CSU', offScheme: 'Balanced',        defScheme: 'Hybrid',        prestige: 5, record: { w: 10, l: 3 }, conference: 'Mid-American Conference' },
  { name: 'Northland University',       abbr: 'NLU', offScheme: 'RPO-focused',     defScheme: 'Blitz Heavy',   prestige: 5, record: { w: 11, l: 1 }, conference: 'Northern Plains Conference' },
  // ── Prestige 4 — Strong Programs ──────────────────────────────────────────
  { name: 'Coastal Atlantic University',abbr: 'CAU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 4, record: { w:  9, l: 3 }, conference: 'Atlantic Coast Conference' },
  { name: 'Meridian University',        abbr: 'MRU', offScheme: 'Balanced',         defScheme: 'Hybrid',        prestige: 4, record: { w:  8, l: 4 }, conference: 'Southern Conference' },
  { name: 'Blue Ridge University',      abbr: 'BRU', offScheme: 'Vertical Attack',  defScheme: 'Man Coverage',  prestige: 4, record: { w:  9, l: 4 }, conference: 'Ridge Valley Conference' },
  { name: 'Great Lakes University',     abbr: 'GLU', offScheme: 'Run Heavy',        defScheme: 'Zone Coverage', prestige: 4, record: { w:  8, l: 5 }, conference: 'Great Lakes Conference' },
  { name: 'Western Valley University',  abbr: 'WVU', offScheme: 'RPO-focused',      defScheme: 'Hybrid',        prestige: 4, record: { w:  9, l: 3 }, conference: 'Mountain West Conference' },
  { name: 'Southland University',       abbr: 'SLU', offScheme: 'Run Heavy',        defScheme: 'Blitz Heavy',   prestige: 4, record: { w:  8, l: 4 }, conference: 'Southland Athletic Conference' },
  // ── Prestige 3 — Solid Mid-Major Programs ─────────────────────────────────
  { name: 'Riverdale University',       abbr: 'RDU', offScheme: 'Air Raid',         defScheme: 'Zone Coverage', prestige: 3, record: { w:  7, l: 5 }, conference: 'River Valley Conference' },
  { name: 'Capitol University',         abbr: 'CPU', offScheme: 'Balanced',         defScheme: 'Hybrid',        prestige: 3, record: { w:  6, l: 6 }, conference: 'Capitol Athletic Conference' },
  { name: 'Mountain Peak University',   abbr: 'MPU', offScheme: 'Vertical Attack',  defScheme: 'Man Coverage',  prestige: 3, record: { w:  7, l: 5 }, conference: 'Mountain Peak Conference' },
  { name: 'Lakeside University',        abbr: 'LKU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 3, record: { w:  6, l: 6 }, conference: 'Lakeside Conference' },
  { name: 'Eastern Shore University',   abbr: 'ESU', offScheme: 'Balanced',         defScheme: 'Hybrid',        prestige: 3, record: { w:  7, l: 5 }, conference: 'Eastern Shore Conference' },
  { name: 'Redwood University',         abbr: 'RWU', offScheme: 'Run Heavy',        defScheme: 'Zone Coverage', prestige: 3, record: { w:  6, l: 6 }, conference: 'Pacific West Conference' },
  { name: 'Iron Gate University',       abbr: 'IGU', offScheme: 'Balanced',         defScheme: 'Blitz Heavy',   prestige: 3, record: { w:  7, l: 5 }, conference: 'Iron Belt Conference' },
  { name: 'Gulf Coast University',      abbr: 'GCU', offScheme: 'Air Raid',         defScheme: 'Zone Coverage', prestige: 3, record: { w:  6, l: 6 }, conference: 'Gulf Coast Conference' },
  // ── Prestige 2 — Developing Programs ──────────────────────────────────────
  { name: 'Prairie State University',   abbr: 'PSU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 2, record: { w:  5, l: 7 }, conference: 'Prairie Conference' },
  { name: 'Midlands University',        abbr: 'MDU', offScheme: 'Run Heavy',        defScheme: 'Hybrid',        prestige: 2, record: { w:  4, l: 8 }, conference: 'Midlands Conference' },
  { name: 'Thunder Ridge University',   abbr: 'TRU', offScheme: 'Vertical Attack',  defScheme: 'Zone Coverage', prestige: 2, record: { w:  5, l: 7 }, conference: 'Mountain East Conference' },
  { name: 'Pinecrest University',       abbr: 'PCU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 2, record: { w:  4, l: 8 }, conference: 'Pine Belt Conference' },
  { name: 'Emerald Valley University',  abbr: 'EVU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 2, record: { w:  5, l: 7 }, conference: 'Emerald Coast Conference' },
  { name: 'Harborview University',      abbr: 'HVU', offScheme: 'Balanced',         defScheme: 'Hybrid',        prestige: 2, record: { w:  4, l: 8 }, conference: 'Harbor Athletic Conference' },
  // ── Prestige 1 — Rebuilding / Underdog Programs ───────────────────────────
  { name: 'Crystal Lake University',    abbr: 'CLU', offScheme: 'Air Raid',         defScheme: 'Zone Coverage', prestige: 1, record: { w:  3, l: 9  }, conference: 'Northwoods Conference' },
  { name: 'Summit State University',    abbr: 'SSU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 1, record: { w:  2, l: 10 }, conference: 'Summit Conference' },
  { name: 'Ironwood University',        abbr: 'IWU', offScheme: 'Run Heavy',        defScheme: 'Hybrid',        prestige: 1, record: { w:  3, l: 9  }, conference: 'Ironwood Conference' },
  { name: 'Fort Carson University',     abbr: 'FCU', offScheme: 'RPO-focused',      defScheme: 'Zone Coverage', prestige: 1, record: { w:  2, l: 10 }, conference: 'Fort Belt Conference' },
  { name: 'Creekside University',       abbr: 'CKU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 1, record: { w:  3, l: 9  }, conference: 'Creek Valley Conference' },
  { name: 'Ashford University',         abbr: 'ASU', offScheme: 'West Coast',       defScheme: 'Hybrid',        prestige: 1, record: { w:  2, l: 10 }, conference: 'Ashford Athletic Conference' },
  { name: 'Stonegate University',       abbr: 'SGU', offScheme: 'Balanced',         defScheme: 'Zone Coverage', prestige: 1, record: { w:  3, l: 9  }, conference: 'Stonegate Conference' },
  { name: 'National Tech University',   abbr: 'NTU', offScheme: 'RPO-focused',      defScheme: 'Blitz Heavy',   prestige: 1, record: { w:  1, l: 11 }, conference: 'Technical Conference' },
  // ── Additional Prestige 5 Programs ────────────────────────────────────────
  { name: 'Empire State University',    abbr: 'ESU', offScheme: 'Air Raid',         defScheme: 'Hybrid',        prestige: 5, record: { w: 12, l: 1 }, conference: 'Empire Athletic Conference' },
  { name: 'Lone Star University',       abbr: 'LSU', offScheme: 'RPO-focused',      defScheme: 'Blitz Heavy',   prestige: 5, record: { w: 11, l: 2 }, conference: 'Texas Elite Conference' },

  // ── Additional Prestige 4 Programs ────────────────────────────────────────
  { name: 'Garden State University',    abbr: 'GSU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 4, record: { w: 9, l: 3 }, conference: 'Eastern Metro Conference' },
  { name: 'Hudson Valley University',   abbr: 'HVU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 4, record: { w: 8, l: 4 }, conference: 'Hudson Athletic Conference' },
  { name: 'Alamo State University',     abbr: 'ASU', offScheme: 'Run Heavy',        defScheme: 'Hybrid',        prestige: 4, record: { w: 9, l: 4 }, conference: 'Southern Plains Conference' },
  { name: 'Atlantic Metro University',  abbr: 'AMU', offScheme: 'Vertical Attack',  defScheme: 'Man Coverage',  prestige: 4, record: { w: 8, l: 4 }, conference: 'Atlantic Metro Conference' },

  // ── Additional Prestige 3 Programs ────────────────────────────────────────
  { name: 'Finger Lakes University',    abbr: 'FLU', offScheme: 'Balanced',         defScheme: 'Zone Coverage', prestige: 3, record: { w: 7, l: 5 }, conference: 'Empire North Conference' },
  { name: 'Metro City University',      abbr: 'MCU', offScheme: 'Air Raid',         defScheme: 'Hybrid',        prestige: 3, record: { w: 6, l: 6 }, conference: 'Metropolitan Conference' },
  { name: 'Jersey Coast University',    abbr: 'JCU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 3, record: { w: 7, l: 5 }, conference: 'Coastal Athletic Conference' },
  { name: 'Red River University',       abbr: 'RRU', offScheme: 'Run Heavy',        defScheme: 'Blitz Heavy',   prestige: 3, record: { w: 7, l: 5 }, conference: 'Red River Conference' },
  { name: 'Capital Tech University',    abbr: 'CTU', offScheme: 'RPO-focused',      defScheme: 'Hybrid',        prestige: 3, record: { w: 6, l: 6 }, conference: 'Technology Athletic Conference' },

  // ── Additional Prestige 2 Programs ────────────────────────────────────────
  { name: 'Niagara State University',   abbr: 'NSU', offScheme: 'Balanced',         defScheme: 'Man Coverage',  prestige: 2, record: { w: 5, l: 7 }, conference: 'Niagara Conference' },
  { name: 'South Jersey University',    abbr: 'SJU', offScheme: 'Vertical Attack',  defScheme: 'Zone Coverage', prestige: 2, record: { w: 5, l: 7 }, conference: 'Garden Conference' },
  { name: 'West Texas University',      abbr: 'WTU', offScheme: 'Run Heavy',        defScheme: 'Hybrid',        prestige: 2, record: { w: 4, l: 8 }, conference: 'West Plains Conference' },
  { name: 'Coastal Bay University',     abbr: 'CBU', offScheme: 'West Coast',       defScheme: 'Zone Coverage', prestige: 2, record: { w: 5, l: 7 }, conference: 'Coastal Bay Conference' },

  // ── Additional Prestige 1 Programs ────────────────────────────────────────
  { name: 'Bronx State University',     abbr: 'BXU', offScheme: 'Air Raid',         defScheme: 'Zone Coverage', prestige: 1, record: { w: 3, l: 9 }, conference: 'Metro State Conference' },
  { name: 'Queensbridge University',    abbr: 'QBU', offScheme: 'Balanced',         defScheme: 'Hybrid',        prestige: 1, record: { w: 2, l: 10 }, conference: 'Empire Metro Conference' },
  { name: 'Pioneer Valley University',  abbr: 'PVU', offScheme: 'Run Heavy',        defScheme: 'Man Coverage',  prestige: 1, record: { w: 3, l: 9 }, conference: 'Pioneer Athletic Conference' },
  { name: 'Liberty Tech University',    abbr: 'LTU', offScheme: 'RPO-focused',      defScheme: 'Blitz Heavy',   prestige: 1, record: { w: 2, l: 10 }, conference: 'Liberty Conference' },
];

// 32 fictional high school programs sorted by record descending
export const HS_TEAMS: HSTeam[] = [
  { name: 'Eastside Prep',           city: 'Eastside',       state: 'TX', offScheme: 'Air Raid',        defScheme: 'Man Coverage',  record: { w: 12, l:  0 } },
  { name: 'Highland Park Prep',      city: 'Highland Park',  state: 'TX', offScheme: 'Air Raid',        defScheme: 'Zone Coverage', record: { w: 11, l:  1 } },
  { name: 'North Ridge High',        city: 'North Ridge',    state: 'PA', offScheme: 'Balanced',        defScheme: 'Zone Coverage', record: { w: 11, l:  1 } },
  { name: 'Valley Central High',     city: 'Valley City',    state: 'CA', offScheme: 'Run Heavy',       defScheme: 'Hybrid',        record: { w: 10, l:  2 } },
  { name: 'Riverside High',          city: 'Riverside',      state: 'FL', offScheme: 'Vertical Attack', defScheme: 'Man Coverage',  record: { w: 10, l:  2 } },
  { name: 'Bayside Prep',            city: 'Bayside',        state: 'WA', offScheme: 'Air Raid',        defScheme: 'Man Coverage',  record: { w: 10, l:  2 } },
  { name: 'Pinehurst Academy',       city: 'Pinehurst',      state: 'NC', offScheme: 'Vertical Attack', defScheme: 'Man Coverage',  record: { w:  9, l:  2 } },
  { name: 'Lakewood Academy',        city: 'Lakewood',       state: 'OH', offScheme: 'West Coast',      defScheme: 'Zone Coverage', record: { w:  9, l:  3 } },
  { name: 'West Pines High',         city: 'West Pines',     state: 'GA', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w:  9, l:  3 } },
  { name: 'Thornwood Prep',          city: 'Thornwood',      state: 'IL', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  9, l:  2 } },
  { name: 'Sunset Valley High',      city: 'Sunset Valley',  state: 'AZ', offScheme: 'Air Raid',        defScheme: 'Zone Coverage', record: { w:  8, l:  3 } },
  { name: 'Northgate Academy',       city: 'Northgate',      state: 'CA', offScheme: 'West Coast',      defScheme: 'Zone Coverage', record: { w:  8, l:  3 } },
  { name: 'Hoboken Central',         city: 'Hoboken',        state: 'NJ', offScheme: 'RPO-focused',     defScheme: 'Blitz Heavy',   record: { w:  8, l:  4 } },
  { name: 'Oakmont Academy',         city: 'Oakmont',        state: 'PA', offScheme: 'Vertical Attack', defScheme: 'Man Coverage',  record: { w:  8, l:  3 } },
  { name: 'East Ridge Prep',         city: 'East Ridge',     state: 'TN', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  7, l:  3 } },
  { name: 'Franklin Prep',           city: 'Franklin',       state: 'TN', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  7, l:  3 } },
  { name: 'Cedar Falls High',        city: 'Cedar Falls',    state: 'IA', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w:  7, l:  4 } },
  { name: 'Springdale High',         city: 'Springdale',     state: 'AR', offScheme: 'Run Heavy',       defScheme: 'Hybrid',        record: { w:  7, l:  4 } },
  { name: 'Hillcrest High',          city: 'Hillcrest',      state: 'CO', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  6, l:  4 } },
  { name: 'Millbrook High',          city: 'Millbrook',      state: 'NY', offScheme: 'RPO-focused',     defScheme: 'Man Coverage',  record: { w:  6, l:  4 } },
  { name: 'Clearwater High',         city: 'Clearwater',     state: 'FL', offScheme: 'Run Heavy',       defScheme: 'Hybrid',        record: { w:  7, l:  4 } },
  { name: 'Riverview Academy',       city: 'Riverview',      state: 'MI', offScheme: 'West Coast',      defScheme: 'Man Coverage',  record: { w:  6, l:  4 } },
  { name: 'Desert Ridge High',       city: 'Desert Ridge',   state: 'AZ', offScheme: 'Air Raid',        defScheme: 'Zone Coverage', record: { w:  6, l:  5 } },
  { name: 'Maplewood High',          city: 'Maplewood',      state: 'NJ', offScheme: 'Balanced',        defScheme: 'Zone Coverage', record: { w:  5, l:  5 } },
  { name: 'Greenfield High',         city: 'Greenfield',     state: 'MA', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w:  5, l:  5 } },
  { name: 'Southern Pines High',     city: 'Southern Pines', state: 'NC', offScheme: 'RPO-focused',     defScheme: 'Hybrid',        record: { w:  4, l:  6 } },
  { name: 'Stonewall Academy',       city: 'Stonewall',      state: 'LA', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w:  5, l:  6 } },
  { name: 'Westmont High',           city: 'Westmont',       state: 'CA', offScheme: 'Air Raid',        defScheme: 'Man Coverage',  record: { w:  4, l:  6 } },
  { name: 'Harbor Lights Academy',   city: 'Harbor City',    state: 'MD', offScheme: 'West Coast',      defScheme: 'Man Coverage',  record: { w:  4, l:  7 } },
  { name: 'Creekwood Prep',          city: 'Creekwood',      state: 'TX', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  3, l:  7 } },
  { name: 'Blue Ridge High',         city: 'Blue Ridge',     state: 'VA', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w:  3, l:  8 } },
  { name: 'Silverdale High',         city: 'Silverdale',     state: 'WA', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w:  2, l:  8 } },
  { name: 'Rustic Ridge Academy',    city: 'Rustic Ridge',   state: 'WY', offScheme: 'RPO-focused',     defScheme: 'Blitz Heavy',   record: { w:  1, l:  9} },
  { name: 'Queens Prep Academy',      city: 'Queens',          state: 'NY', offScheme: 'Air Raid',        defScheme: 'Zone Coverage', record: { w: 11, l: 1 } },
  { name: 'Brooklyn Tech High',       city: 'Brooklyn',        state: 'NY', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w: 10, l: 2 } },
  { name: 'Long Island Central',      city: 'Hempstead',       state: 'NY', offScheme: 'West Coast',      defScheme: 'Man Coverage',  record: { w: 9, l: 3 } },
  { name: 'Hudson Catholic Prep',     city: 'Yonkers',         state: 'NY', offScheme: 'RPO-focused',     defScheme: 'Blitz Heavy',   record: { w: 8, l: 4 } },
  { name: 'Buffalo East High',        city: 'Buffalo',         state: 'NY', offScheme: 'Run Heavy',       defScheme: 'Hybrid',        record: { w: 7, l: 4 } },

  { name: 'Garden State Prep',        city: 'Newark',          state: 'NJ', offScheme: 'Vertical Attack', defScheme: 'Man Coverage',  record: { w: 10, l: 2 } },
  { name: 'Jersey Shore Academy',     city: 'Toms River',      state: 'NJ', offScheme: 'Balanced',        defScheme: 'Zone Coverage', record: { w: 8, l: 3 } },
  { name: 'Palisades High',           city: 'Jersey City',     state: 'NJ', offScheme: 'Air Raid',        defScheme: 'Hybrid',        record: { w: 7, l: 4 } },
  { name: 'Trenton Central Prep',     city: 'Trenton',         state: 'NJ', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w: 6, l: 5 } },

  { name: 'Lone Star Central',        city: 'Dallas',          state: 'TX', offScheme: 'Air Raid',        defScheme: 'Man Coverage',  record: { w: 12, l: 1 } },
  { name: 'Austin Westlake Prep',     city: 'Austin',          state: 'TX', offScheme: 'RPO-focused',     defScheme: 'Blitz Heavy',   record: { w: 11, l: 1 } },
  { name: 'Houston Memorial High',    city: 'Houston',         state: 'TX', offScheme: 'Balanced',        defScheme: 'Hybrid',        record: { w: 10, l: 2 } },
  { name: 'San Antonio North High',   city: 'San Antonio',     state: 'TX', offScheme: 'Run Heavy',       defScheme: 'Zone Coverage', record: { w: 8, l: 4 } },

  { name: 'South Beach Academy',      city: 'Miami',           state: 'FL', offScheme: 'Vertical Attack', defScheme: 'Man Coverage',  record: { w: 10, l: 2 } },
  { name: 'Orlando Central High',     city: 'Orlando',         state: 'FL', offScheme: 'West Coast',      defScheme: 'Hybrid',        record: { w: 8, l: 3 } },

  { name: 'Golden Coast Prep',        city: 'Los Angeles',     state: 'CA', offScheme: 'Air Raid',        defScheme: 'Zone Coverage', record: { w: 11, l: 2 } },
  { name: 'Bay Area Catholic',        city: 'San Francisco',   state: 'CA', offScheme: 'Balanced',        defScheme: 'Man Coverage',  record: { w: 9, l: 3 } },

  { name: 'Windy City Academy',       city: 'Chicago',         state: 'IL', offScheme: 'West Coast',      defScheme: 'Hybrid',        record: { w: 7, l: 4 } },
  { name: 'Motor City Prep',          city: 'Detroit',         state: 'MI', offScheme: 'Run Heavy',       defScheme: 'Blitz Heavy',   record: { w: 6, l: 5 } },
  { name: 'Steel Valley High',        city: 'Pittsburgh',      state: 'PA', offScheme: 'Balanced',        defScheme: 'Zone Coverage', record: { w: 7, l: 4 } },
];
