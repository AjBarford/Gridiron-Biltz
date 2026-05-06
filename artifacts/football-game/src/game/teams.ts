import type { NFLTeam } from './types';

export const TEAMS: NFLTeam[] = [
  // AFC East
  { name: 'Buffalo B',       city: 'Buffalo',       abbr: 'BUF', primary: '#00338D', secondary: '#C60C30', textColor: '#ffffff' },
  { name: 'Miami D',         city: 'Miami',         abbr: 'MIA', primary: '#008E97', secondary: '#FC4C02', textColor: '#ffffff' },
  { name: 'New England P',   city: 'New England',   abbr: 'NEP', primary: '#002244', secondary: '#C60C30', textColor: '#ffffff' },
  { name: 'New York J',      city: 'New York',      abbr: 'NYJ', primary: '#125740', secondary: '#ffffff', textColor: '#ffffff' },
  // AFC North
  { name: 'Baltimore R',     city: 'Baltimore',     abbr: 'BAL', primary: '#241773', secondary: '#9E7C0C', textColor: '#ffffff' },
  { name: 'Cincinnati B',    city: 'Cincinnati',    abbr: 'CIN', primary: '#FB4F14', secondary: '#000000', textColor: '#ffffff' },
  { name: 'Cleveland B',     city: 'Cleveland',     abbr: 'CLE', primary: '#311D00', secondary: '#FF3C00', textColor: '#ffffff' },
  { name: 'Pittsburgh S',    city: 'Pittsburgh',    abbr: 'PIT', primary: '#FFB612', secondary: '#101820', textColor: '#000000' },
  // AFC South
  { name: 'Houston T',       city: 'Houston',       abbr: 'HOU', primary: '#03202F', secondary: '#A71930', textColor: '#ffffff' },
  { name: 'Indianapolis C',  city: 'Indianapolis',  abbr: 'IND', primary: '#002C5F', secondary: '#A2AAAD', textColor: '#ffffff' },
  { name: 'Jacksonville J',  city: 'Jacksonville',  abbr: 'JAX', primary: '#006778', secondary: '#D7A22A', textColor: '#ffffff' },
  { name: 'Tennessee T',     city: 'Tennessee',     abbr: 'TEN', primary: '#0C2340', secondary: '#4B92DB', textColor: '#ffffff' },
  // AFC West
  { name: 'Denver B',        city: 'Denver',        abbr: 'DEN', primary: '#FB4F14', secondary: '#002244', textColor: '#ffffff' },
  { name: 'Kansas City C',   city: 'Kansas City',   abbr: 'KCC', primary: '#E31837', secondary: '#FFB81C', textColor: '#ffffff' },
  { name: 'Las Vegas R',     city: 'Las Vegas',     abbr: 'LVR', primary: '#000000', secondary: '#A5ACAF', textColor: '#ffffff' },
  { name: 'Los Angeles C',   city: 'Los Angeles',   abbr: 'LAC', primary: '#002A5E', secondary: '#FFC20E', textColor: '#ffffff' },
  // NFC East
  { name: 'Dallas C',        city: 'Dallas',        abbr: 'DAL', primary: '#003594', secondary: '#869397', textColor: '#ffffff' },
  { name: 'New York G',      city: 'New York',      abbr: 'NYG', primary: '#0B2265', secondary: '#A71930', textColor: '#ffffff' },
  { name: 'Philadelphia E',  city: 'Philadelphia',  abbr: 'PHI', primary: '#004C54', secondary: '#A5ACAF', textColor: '#ffffff' },
  { name: 'Washington C',    city: 'Washington',    abbr: 'WAS', primary: '#5A1414', secondary: '#FFB612', textColor: '#ffffff' },
  // NFC North
  { name: 'Chicago B',       city: 'Chicago',       abbr: 'CHI', primary: '#0B162A', secondary: '#C83803', textColor: '#ffffff' },
  { name: 'Detroit L',       city: 'Detroit',       abbr: 'DET', primary: '#0076B6', secondary: '#B0B7BC', textColor: '#ffffff' },
  { name: 'Green Bay P',     city: 'Green Bay',     abbr: 'GBP', primary: '#203731', secondary: '#FFB612', textColor: '#ffffff' },
  { name: 'Minnesota V',     city: 'Minnesota',     abbr: 'MIN', primary: '#4F2683', secondary: '#FFC62F', textColor: '#ffffff' },
  // NFC South
  { name: 'Atlanta F',       city: 'Atlanta',       abbr: 'ATL', primary: '#A71930', secondary: '#000000', textColor: '#ffffff' },
  { name: 'Carolina P',      city: 'Carolina',      abbr: 'CAP', primary: '#0085CA', secondary: '#101820', textColor: '#ffffff' },
  { name: 'New Orleans S',   city: 'New Orleans',   abbr: 'NOS', primary: '#9F8958', secondary: '#101820', textColor: '#000000' },
  { name: 'Tampa Bay B',     city: 'Tampa Bay',     abbr: 'TAM', primary: '#D50A0A', secondary: '#34302B', textColor: '#ffffff' },
  // NFC West
  { name: 'Arizona C',       city: 'Arizona',       abbr: 'ARC', primary: '#97233F', secondary: '#FFB612', textColor: '#ffffff' },
  { name: 'Los Angeles R',   city: 'Los Angeles',   abbr: 'LAR', primary: '#003594', secondary: '#FFA300', textColor: '#ffffff' },
  { name: 'San Francisco 4', city: 'San Francisco', abbr: 'SF4', primary: '#AA0000', secondary: '#B3995D', textColor: '#ffffff' },
  { name: 'Seattle S',       city: 'Seattle',       abbr: 'SEA', primary: '#002244', secondary: '#69BE28', textColor: '#ffffff' },
];
