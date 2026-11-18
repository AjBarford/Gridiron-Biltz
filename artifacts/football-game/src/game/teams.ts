import type { NFLTeam } from './types';

// 2026 Simulation Roster — key players per team. Default name pool fills the rest.
// NOTE: `name` is the NICKNAME only (no city). Display code uses `${team.city} ${team.name}`.
export const TEAMS: NFLTeam[] = [
  // AFC East
  { name: 'Guardians', tier:'Pro',      city: 'Buffalo',       abbr: 'BUF', primary: '#00338D', secondary: '#C60C30', textColor: '#ffffff',
    roster: {
      QB: [{ num:17, name:'Nathan Brooks',   style:'Cannon Arm' }],
      RB: [{ num: 0, name:'Marcus Coleman' }],
      WR: [{ num:19, name:'Marcus Shakir' }, { num:2, name:'Devin Moore' }],
    } },
  { name: 'Wave',   tier:'Pro',      city: 'Miami',         abbr: 'MIA', primary: '#008E97', secondary: '#FC4C02', textColor: '#ffffff',
    roster: { QB:[{num:7,name:'M. Willis',style:'Scrambler'}], RB:[{num:2,name:'D. Achane'}], WR:[{num:4,name:'Tutu Caldwell.'},{num:11,name:'Malik Washington'}] } },
  { name: 'Patriots', tier:'Pro',  city: 'New England',   abbr: 'NEP', primary: '#002244', secondary: '#C60C30', textColor: '#ffffff',
    roster: { QB:[{num:10,name:'D. Maye'}], RB:[{num:38,name:'R. Stevenson'}] } },
  { name: 'Strikers',   tier:'Pro',   city: 'New York',      abbr: 'NYJ', primary: '#125740', secondary: '#ffffff', textColor: '#ffffff',
    roster: {
      QB:[{num:7,name:'Gino Smith',style:'Scrambler'}],
      RB:[{num:32,name:'B. Hall'}],
      WR:[{num:5,name:'Garret Wilson'}],
      LB:[{num:56,name:'D. Davis'}],
      S: [{num:29, name:'Minkah Fitzpatrick',style:'Tank'}],
    } },
  // AFC North
  { name: 'Razorwings',  tier:'Pro',   city: 'Baltimore',     abbr: 'BAL', primary: '#241773', secondary: '#9E7C0C', textColor: '#ffffff',
    roster: {
      QB:[{num:8,name:'Logan Jones',style:'Scrambler'}], RB:[{num:22,name:'D. Henry',style:'Tank'}],
      WR:[{num:11,name:'Zay Flowers'}], TE:[{num:88,name:'Mark Andrews'}],
      DL:[{num:99,name:'J. Jones',style:'Tank'}]
  } },
  { name: 'Bengals',  tier:'Pro',  city: 'Cincinnati',    abbr: 'CIN', primary: '#FB4F14', secondary: '#000000', textColor: '#ffffff',
    roster: {
      QB:[{num:9,name:'Joe Burrow',style:'Cannon Arm'}],
      RB:[{num:26,name:'Chase Brown'}],
      WR:[{num:1,name:'J. Chase'},{num:85,name:'T. Higgins'}],
      DL:[{num:97,name:'Dexter Lawrence',style:'Tank'}],
    } },
  { name: 'Browns',  tier:'Pro',   city: 'Cleveland',     abbr: 'CLE', primary: '#311D00', secondary: '#FF3C00', textColor: '#ffffff',
    roster: { QB:[{num:2, name:'Sterling Sanders'},{num:4,name:'Devon West'}], WR:[{num:3,name:'Jaylen Jaxon'}], DL:[{num:8,name:'Jaxon Vane'}] } },
  { name: 'Ironhawks', tier:'Pro',   city: 'Pittsburgh',    abbr: 'PIT', primary: '#FFB612', secondary: '#101820', textColor: '#000000',
    roster: {
      QB:[{num:8,name:'Aaron Rivers',age:42}],
      WR:[{num:14,name:'D. Metcalf',style:'Tank'},{num:19,name:'C. Austin'}],
      LB:[{num:90,name:'T. Watt',style:'Tank'}],
    } },
  // AFC South
  { name: 'Texans',   tier:'Pro',    city: 'Houston',       abbr: 'HOU', primary: '#03202F', secondary: '#A71930', textColor: '#ffffff',
    roster: { QB:[{num:7,name:'C. Stroud',style:'Cannon Arm'}], RB:[{num:25,name:'J. Mixon'},{num:26,name:'D. Montgomery',style:'Tank'}], WR:[{num:3,name:'N. Collins'}] } },
  { name: 'Colts',   tier:'Pro',  city: 'Indianapolis',  abbr: 'IND', primary: '#002C5F', secondary: '#A2AAAD', textColor: '#ffffff',
    roster: {
      QB:[{num:8,name:'D. Jones'}],
      RB:[{num:28,name:'J. Taylor'}],
      CB:[{num:1,name:'S. Gardner',style:'Tank'}],
    } },
  { name: 'Jaguars', tier:'Pro', city: 'Jacksonville',  abbr: 'JAX', primary: '#006778', secondary: '#D7A22A', textColor: '#ffffff',
    roster: { QB:[{num:16,name:'T. Lawrence',style:'Cannon Arm'}], WR:[{num:5,name:'B. Thomas Jr.'}] } },
  { name: 'Titans',  tier:'Pro',   city: 'Tennessee',     abbr: 'TEN', primary: '#0C2340', secondary: '#4B92DB', textColor: '#ffffff',
    roster: { QB:[{num:1,name:'C. Ward',style:'Scrambler'}], WR:[{num:7,name:"W. Robinson"},{num:8,name:'C. Tate'},{num:11,name:'C. Ridley'}] } },
  // AFC West
  { name: 'Broncos', tier:'Pro',  city: 'Denver',     abbr: 'DEN', primary: '#FB4F14', secondary: '#002244', textColor: '#ffffff',
    roster: { QB:[{num:10,name:'B. Nix'}], RB:[{num:35,name:'J. McLaughlin'}], WR:[{num:17,name:'J. Waddle'},{num:14,name:'C. Sutton'}] } },
  { name: 'Monarchs', tier:'Pro',  city: 'Kansas City',   abbr: 'KCM', primary: '#E31837', secondary: '#FFB81C', textColor: '#ffffff',
    roster: {
      QB:[{num:15,name:'P. Malone',style:'Scrambler'}],
      RB:[{num:9, name:'K. Walker III'}],
      WR:[{num:1, name:'X. Worthy'}],
      TE:[{num:87,name:'T. Kelce'}],
    } },
  { name: 'Raiders',   tier:'Pro',  city: 'Las Vegas',     abbr: 'LVR', primary: '#000000', secondary: '#A5ACAF', textColor: '#ffffff',
    roster: { QB:[{num:15,name:'F. Mendoza'},{num:8,name:'K. Cousins'}], TE:[{num:85,name:'B. Bowers'}], DL:[{num:98,name:'M. Crosby',style:'Tank'}] } },
  { name: 'Strikers',  tier:'Pro',  city: 'Los Angeles',   abbr: 'LAS', primary: '#002A5E', secondary: '#FFC20E', textColor: '#ffffff',
    roster: { QB:[{num:10,name:'Jonah Hilliard',style:'Cannon Arm'}], RB:[{num:30,name:'N. Harris'}] } },
  // NFC East
  { name: 'Longhorns',    tier:'Pro',    city: 'Dallas',        abbr: 'DAL', primary: '#003594', secondary: '#869397', textColor: '#ffffff',
    roster: { QB:[{num:4,name:'Dane Presley'}], WR:[{num:88,name:'Christian Lane'}], LB:[{num:14,name:'Grant Pickens',style:'Tank'}] } },
  { name: 'Empire',   tier:'Pro',   city: 'New York',      abbr: 'NYE', primary: '#0B2265', secondary: '#A71930', textColor: '#ffffff',
    roster: {
      QB:[{num:6,name:'Jason Dart',style:'Scrambler'}],
      RB:[{num:44,name:'Gage Henderson',style:'Tank'},{num:26,name:'T. Tracy'}],
      WR:[{num:1,name:'Marcus Chase'},{num:13,name:'D. Mooney'}],
      LT:[{num:78,name:'A. Thomas',style:'Tank'}],
    } },
  { name: 'Eagles', tier:'Pro', city: 'Philadelphia',  abbr: 'PHI', primary: '#004C54', secondary: '#A5ACAF', textColor: '#ffffff',
    roster: { QB:[{num:1,name:'J. Hurts',style:'Scrambler'}], RB:[{num:26,name:'S. Barkley'}], WR:[{num:18,name:'A.J. Brown'}] } },
  { name: 'Commanders', tier:'Pro',   city: 'Washington',    abbr: 'WAS', primary: '#5A1414', secondary: '#FFB612', textColor: '#ffffff',
    roster: { QB:[{num:5,name:'J. Daniels',style:'Scrambler'}], WR:[{num:17,name:'T. McLaurin'}] } },
  // NFC North
  { name: 'Bears',   tier:'Pro',    city: 'Chicago',       abbr: 'CHI', primary: '#0B162A', secondary: '#C83803', textColor: '#ffffff',
    roster: { QB:[{num:18,name:'C. Williams'}], WR:[{num:15,name:'R. Odonze'}] } },
  { name: 'Lions',   tier:'Pro',    city: 'Detroit',       abbr: 'DET', primary: '#0076B6', secondary: '#B0B7BC', textColor: '#ffffff',
    roster: { QB:[{num:16,name:'J. Goff'}], RB:[{num:0,name:'J. Gibbs'},{num:35,name:'C. Reynolds',style:'Tank'}] } },
  { name: 'Packers',  tier:'Pro',   city: 'Green Bay',     abbr: 'GBP', primary: '#203731', secondary: '#FFB612', textColor: '#ffffff',
    roster: {
      QB:[{num:10,name:'J. Love',style:'Cannon Arm'}],
      WR:[{num:22,name:'M. Golden'}],
      DL:[{num:1, name:'M. Parsons',style:'Tank'}],
      LB:[{num:11,name:'A. Carter'}],
    } },
  { name: 'Vikings',  tier:'Pro',   city: 'Minnesota',     abbr: 'MIN', primary: '#4F2683', secondary: '#FFC62F', textColor: '#ffffff',
    roster: { QB:[{num:1,name:'K. Murray',style:'Scrambler'}], WR:[{num:18,name:'J. Jefferson'}] } },
  // NFC South
  { name: 'Firebirds',    tier:'Pro',   city: 'Atlanta',       abbr: 'ATL', primary: '#A71930', secondary: '#000000', textColor: '#ffffff',
    roster: { QB:[{num:1,name:'T. Tagovailoa'}], RB:[{num:7,name:'B. Robinson'}], WR:[{num:11,name:'D. London'}] } },
  { name: 'Panthers',   tier:'Pro',   city: 'Carolina',      abbr: 'CAP', primary: '#0085CA', secondary: '#101820', textColor: '#ffffff',
    roster: { QB:[{num:9,name:'B. Young'}], RB:[{num:20,name:'C. Hubbard'}] } },
  { name: 'Saints', tier:'Pro',  city: 'New Orleans',   abbr: 'NOS', primary: '#9F8958', secondary: '#101820', textColor: '#000000',
    roster: { QB:[{num:6,name:'T. Shough'}], RB:[{num:1,name:'T. Etienne'},{num:41,name:'A. Kamara'}], WR:[{num:13,name:'C. Olave'}] } },
  { name: 'Buccaneers',  tier:'Pro',   city: 'Tampa Bay',     abbr: 'TAM', primary: '#D50A0A', secondary: '#34302B', textColor: '#ffffff',
    roster: { QB:[{num:14,name:'B. Mayfield'}], RB:[{num:7,name:'B. White'}], WR:[{num:4,name:'C. Godwin'}] } },
  // NFC West
  { name: 'Cardinals',  tier:'Pro',     city: 'Arizona',       abbr: 'ARC', primary: '#97233F', secondary: '#FFB612', textColor: '#ffffff',
    roster: {
      QB:[{num:1,name:'C. Beck',style:'Scrambler'}],
      RB:[{num:4,name:'J. Love',style:'Scrambler'}],
      WR:[{num:11,name:'M. Harrison Jr.'},{num:14, name:'Michael Wilson'}],
    } },
  { name: 'Rams', tier:'Pro',  city: 'Los Angeles',   abbr: 'LAR', primary: '#003594', secondary: '#FFA300', textColor: '#ffffff',
    roster: {
      QB:[{num:9,name:'M. Stafford',style:'Cannon Arm'}],
      RB:[{num:23,name:'K. Williams'}],
      WR:[{num:17,name:'D. Adams',style:'Tank'},{num:12,name:'P. Nacua'}],
      DL:[{num:95,name:'M. Garrett',style:'Tank'}],
      CB:[{num:22,name:'T. McDuffie',style:'Tank'}],
    } },
  { name: '49ers', tier:'Pro', city: 'San Francisco', abbr: 'SF4', primary: '#AA0000', secondary: '#B3995D', textColor: '#ffffff',
    roster: {
      QB:[{num:13,name:'B. Purdy'}],
      RB:[{num:23,name:'C. McCaffrey'}],
      WR:[{num:13,name:'M. Evans',style:'Tank'},{num:5,name:'C. Kirk'}],
    } },
  { name: 'Emeralds',  tier:'Pro',    city: 'Seattle',       abbr: 'SEA', primary: '#002244', secondary: '#69BE28', textColor: '#ffffff',
    roster: {
      QB:[{num:14,name:'Sam Flash',style:'Cannon Arm'}],
      RB:[{num:7,name:'Zach Chariot'}],
      WR:[{num:11,name:'Jax Enson'},{num:10,name:'Coop Clutch',style:'Tank'}],
    } },
];
