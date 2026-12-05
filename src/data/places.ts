export interface Place {
  city: string
  region: string
  zone: string
  lastFrost: string
  firstFrost: string
}

export interface ZonePreset {
  zone: string
  lastFrost: string
  firstFrost: string
}

/** Typical averages for planning. Not a forecast for a particular yard. */
export const ZONES: ZonePreset[] = [
  { zone: '3', lastFrost: '06-01', firstFrost: '09-01' },
  { zone: '4', lastFrost: '05-15', firstFrost: '09-20' },
  { zone: '5', lastFrost: '05-01', firstFrost: '10-01' },
  { zone: '6', lastFrost: '04-15', firstFrost: '10-15' },
  { zone: '7', lastFrost: '04-01', firstFrost: '10-30' },
  { zone: '8', lastFrost: '03-15', firstFrost: '11-15' },
  { zone: '9', lastFrost: '02-15', firstFrost: '12-01' },
  { zone: '10', lastFrost: '01-31', firstFrost: '12-15' },
  { zone: '11', lastFrost: '01-15', firstFrost: '12-31' },
]

export const PLACES: Place[] = [
  { city: 'Anchorage', region: 'AK', zone: '4', lastFrost: '05-10', firstFrost: '09-20' },
  { city: 'Atlanta', region: 'GA', zone: '8', lastFrost: '04-01', firstFrost: '11-10' },
  { city: 'Austin', region: 'TX', zone: '8', lastFrost: '03-05', firstFrost: '11-20' },
  { city: 'Billings', region: 'MT', zone: '4', lastFrost: '05-15', firstFrost: '09-25' },
  { city: 'Birmingham', region: 'AL', zone: '8', lastFrost: '04-01', firstFrost: '11-05' },
  { city: 'Boise', region: 'ID', zone: '6', lastFrost: '05-10', firstFrost: '10-05' },
  { city: 'Boston', region: 'MA', zone: '6', lastFrost: '04-15', firstFrost: '10-25' },
  { city: 'Bozeman', region: 'MT', zone: '4', lastFrost: '06-01', firstFrost: '09-15' },
  { city: 'Charlotte', region: 'NC', zone: '8', lastFrost: '04-05', firstFrost: '11-05' },
  { city: 'Chicago', region: 'IL', zone: '6', lastFrost: '04-20', firstFrost: '10-20' },
  { city: 'Columbus', region: 'OH', zone: '6', lastFrost: '04-25', firstFrost: '10-15' },
  { city: 'Dallas', region: 'TX', zone: '8', lastFrost: '03-20', firstFrost: '11-15' },
  { city: 'Denver', region: 'CO', zone: '5', lastFrost: '05-05', firstFrost: '10-05' },
  { city: 'Des Moines', region: 'IA', zone: '5', lastFrost: '04-30', firstFrost: '10-10' },
  { city: 'Detroit', region: 'MI', zone: '6', lastFrost: '05-01', firstFrost: '10-15' },
  { city: 'Fargo', region: 'ND', zone: '4', lastFrost: '05-20', firstFrost: '09-20' },
  { city: 'Honolulu', region: 'HI', zone: '11', lastFrost: '01-15', firstFrost: '12-31' },
  { city: 'Houston', region: 'TX', zone: '9', lastFrost: '03-01', firstFrost: '12-01' },
  { city: 'Indianapolis', region: 'IN', zone: '6', lastFrost: '04-20', firstFrost: '10-15' },
  { city: 'Jacksonville', region: 'FL', zone: '9', lastFrost: '03-01', firstFrost: '12-01' },
  { city: 'Kansas City', region: 'MO', zone: '6', lastFrost: '04-15', firstFrost: '10-20' },
  { city: 'Los Angeles', region: 'CA', zone: '10', lastFrost: '01-15', firstFrost: '12-15' },
  { city: 'Louisville', region: 'KY', zone: '7', lastFrost: '04-15', firstFrost: '10-25' },
  { city: 'Madison', region: 'WI', zone: '5', lastFrost: '05-10', firstFrost: '10-05' },
  { city: 'Miami', region: 'FL', zone: '11', lastFrost: '01-15', firstFrost: '12-31' },
  { city: 'Minneapolis', region: 'MN', zone: '4', lastFrost: '05-15', firstFrost: '09-30' },
  { city: 'Nashville', region: 'TN', zone: '7', lastFrost: '04-10', firstFrost: '10-30' },
  { city: 'New Orleans', region: 'LA', zone: '9', lastFrost: '02-15', firstFrost: '12-15' },
  { city: 'New York', region: 'NY', zone: '7', lastFrost: '04-10', firstFrost: '11-05' },
  { city: 'Oklahoma City', region: 'OK', zone: '7', lastFrost: '04-05', firstFrost: '11-01' },
  { city: 'Philadelphia', region: 'PA', zone: '7', lastFrost: '04-10', firstFrost: '11-01' },
  { city: 'Phoenix', region: 'AZ', zone: '9', lastFrost: '01-15', firstFrost: '12-15' },
  { city: 'Pittsburgh', region: 'PA', zone: '6', lastFrost: '05-01', firstFrost: '10-15' },
  { city: 'Portland', region: 'ME', zone: '5', lastFrost: '05-15', firstFrost: '09-30' },
  { city: 'Portland', region: 'OR', zone: '8', lastFrost: '04-03', firstFrost: '11-01' },
  { city: 'Raleigh', region: 'NC', zone: '7', lastFrost: '04-10', firstFrost: '10-30' },
  { city: 'Richmond', region: 'VA', zone: '7', lastFrost: '04-10', firstFrost: '10-30' },
  { city: 'Sacramento', region: 'CA', zone: '9', lastFrost: '02-15', firstFrost: '12-01' },
  { city: 'Salt Lake City', region: 'UT', zone: '7', lastFrost: '05-01', firstFrost: '10-10' },
  { city: 'San Diego', region: 'CA', zone: '10', lastFrost: '01-15', firstFrost: '12-15' },
  { city: 'San Francisco', region: 'CA', zone: '10', lastFrost: '01-20', firstFrost: '12-20' },
  { city: 'Seattle', region: 'WA', zone: '8', lastFrost: '03-24', firstFrost: '11-15' },
  { city: 'Spokane', region: 'WA', zone: '6', lastFrost: '05-05', firstFrost: '10-05' },
  { city: 'St. Louis', region: 'MO', zone: '6', lastFrost: '04-10', firstFrost: '10-25' },
  { city: 'Tampa', region: 'FL', zone: '9', lastFrost: '02-01', firstFrost: '12-15' },
  { city: 'Washington', region: 'DC', zone: '7', lastFrost: '04-10', firstFrost: '10-30' },
]
