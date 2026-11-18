/**
 * Shared fictional identity pools.
 *
 * These are intentionally broad, non-celebrity names and places. Keeping the
 * pools in one module prevents generic players, coaches, and draft prospects
 * from each developing a small, repetitive naming universe.
 */
export const SHARED_FIRST_NAMES = [
  'Aaliyah', 'Aarav', 'Abel', 'Adrian', 'Aisha', 'Alana', 'Alejandro', 'Amara',
  'Amari', 'Amaya', 'Andre', 'Anika', 'Antonio', 'Arjun', 'Armani', 'Avery',
  'Bennett', 'Bianca', 'Brandon', 'Braylen', 'Brielle', 'Cameron', 'Camila',
  'Carlos', 'Carter', 'Celeste', 'Chance', 'Chase', 'Chris', 'Clara',
  'Dahlia', 'Dante', 'Darius', 'DeAndre', 'Devin', 'Diego', 'Dion', 'Elena',
  'Elias', 'Elijah', 'Emery', 'Emilio', 'Esme', 'Ethan', 'Fatima', 'Felix',
  'Gabriel', 'Gia', 'Gideon', 'Grace', 'Hakeem', 'Hana', 'Harper', 'Hassan',
  'Imani', 'Isaiah', 'Isla', 'Jabari', 'Jada', 'Jalen', 'Jamal', 'Jasmine',
  'Javier', 'Jayce', 'Jayla', 'Jeremiah', 'Jocelyn', 'Jonah', 'Jordan',
  'Josue', 'Jovan', 'Kai', 'Kamal', 'Kara', 'Karim', 'Keira', 'Kendall',
  'Khalil', 'Kiara', 'Kofi', 'Laila', 'Landon', 'Layla', 'Leila', 'Lennox',
  'Leo', 'Leona', 'Liam', 'Liliana', 'Logan', 'Luis', 'Mackenzie', 'Malachi',
  'Malik', 'Marcel', 'Marcus', 'Maria', 'Marisol', 'Mateo', 'Maya', 'Micah',
  'Miguel', 'Mila', 'Mohamed', 'Naomi', 'Nasir', 'Nia', 'Nico', 'Nikhil',
  'Noah', 'Noemi', 'Omar', 'Parker', 'Priya', 'Quincy', 'Rafael', 'Raina',
  'Reese', 'Reggie', 'Riley', 'Rohan', 'Roman', 'Rowan', 'Sabrina', 'Samir',
  'Santiago', 'Sasha', 'Selena', 'Serena', 'Shay', 'Sienna', 'Simone', 'Sofia',
  'Soren', 'Talia', 'Tariq', 'Tatum', 'Teagan', 'Thiago', 'Tiana', 'Travis',
  'Tyler', 'Valentina', 'Victor', 'Wesley', 'Xavier', 'Yara', 'Zane', 'Zaria',
] as const;

export const SHARED_LAST_NAMES = [
  'Adeyemi', 'Alvarez', 'Anderson', 'Archer', 'Ashford', 'Bautista', 'Bell',
  'Bennett', 'Bishop', 'Boyer', 'Brooks', 'Brown', 'Calderon', 'Caldwell',
  'Campbell', 'Carson', 'Castillo', 'Chambers', 'Chandler', 'Chavez', 'Chen',
  'Coleman', 'Collins', 'Cortez', 'Crawford', 'Cruz', 'Dalton', 'Davis',
  'Delgado', 'Diaz', 'Ellis', 'Espinoza', 'Evans', 'Fischer', 'Flores',
  'Ford', 'Foster', 'Freeman', 'Fuentes', 'Garcia', 'Gibson', 'Gomez',
  'Grant', 'Green', 'Griffin', 'Guerrero', 'Hampton', 'Harris', 'Hart',
  'Hayes', 'Henderson', 'Herrera', 'Hicks', 'Hoffman', 'Holloway', 'Holmes',
  'Howard', 'Ibarra', 'Jackson', 'James', 'Jefferson', 'Jenkins', 'Johnson',
  'Jones', 'Kaur', 'Kendrick', 'Kim', 'King', 'Knight', 'Kowalski', 'Lane',
  'Larson', 'Lawson', 'Lee', 'Lewis', 'Lin', 'Lowe', 'Maldonado', 'Malik',
  'Marshall', 'Martinez', 'Mason', 'Matsuda', 'Maxwell', 'McCall', 'McCoy',
  'McDaniel', 'Mendoza', 'Mercado', 'Miller', 'Mitchell', 'Montoya', 'Moore',
  'Morgan', 'Morris', 'Morrison', 'Moss', 'Navarro', 'Nelson', 'Nguyen',
  'Nolan', 'Nunez', 'Ochoa', 'Okafor', 'Oliver', 'Owens', 'Parker', 'Patel',
  'Payne', 'Pena', 'Perry', 'Peterson', 'Pham', 'Porter', 'Price', 'Quinn',
  'Reed', 'Reeves', 'Reyes', 'Rhodes', 'Rivera', 'Robinson', 'Rogers', 'Ross',
  'Ruiz', 'Russell', 'Sampson', 'Sanders', 'Santos', 'Sawyer', 'Scott',
  'Shah', 'Shelton', 'Singh', 'Sloan', 'Smith', 'Soto', 'Spencer', 'Steele',
  'Stewart', 'Stone', 'Sullivan', 'Tanaka', 'Taylor', 'Thomas', 'Thompson',
  'Torres', 'Tran', 'Turner', 'Valdez', 'Vargas', 'Vasquez', 'Vaughn',
  'Walker', 'Wallace', 'Walsh', 'Washington', 'Watson', 'Weaver', 'Webb',
  'Wells', 'West', 'Williams', 'Wilson', 'Wong', 'Wright', 'Young', 'Zamora',
] as const;

export const SHARED_HOMETOWNS = [
  'Albuquerque, NM', 'Anchorage, AK', 'Atlanta, GA', 'Austin, TX', 'Bakersfield, CA',
  'Baltimore, MD', 'Baton Rouge, LA', 'Birmingham, AL', 'Boise, ID', 'Boston, MA',
  'Bridgeport, CT', 'Buffalo, NY', 'Charlotte, NC', 'Chicago, IL', 'Cincinnati, OH',
  'Cleveland, OH', 'Columbus, OH', 'Dallas, TX', 'Dayton, OH', 'Denver, CO',
  'Des Moines, IA', 'Detroit, MI', 'El Paso, TX', 'Eugene, OR', 'Fresno, CA',
  'Honolulu, HI', 'Houston, TX', 'Indianapolis, IN', 'Jackson, MS', 'Jacksonville, FL',
  'Kansas City, MO', 'Knoxville, TN', 'Las Vegas, NV', 'Lexington, KY', 'Little Rock, AR',
  'Los Angeles, CA', 'Louisville, KY', 'Madison, WI', 'Memphis, TN', 'Mesa, AZ',
  'Miami, FL', 'Milwaukee, WI', 'Minneapolis, MN', 'Mobile, AL', 'Nashville, TN',
  'New Orleans, LA', 'Newark, NJ', 'New York, NY', 'Norfolk, VA', 'Oakland, CA',
  'Oklahoma City, OK', 'Omaha, NE', 'Orlando, FL', 'Philadelphia, PA', 'Phoenix, AZ',
  'Pittsburgh, PA', 'Portland, ME', 'Portland, OR', 'Providence, RI', 'Raleigh, NC',
  'Richmond, VA', 'Reno, NV', 'Riverside, CA', 'Rochester, NY', 'Sacramento, CA',
  'Salt Lake City, UT', 'San Antonio, TX', 'San Diego, CA', 'San Jose, CA',
  'San Juan, PR', 'San Mateo, CA', 'San Francisco, CA', 'Savannah, GA',
  'Seattle, WA', 'Spokane, WA', 'St. Louis, MO', 'St. Paul, MN', 'Syracuse, NY',
  'Tacoma, WA', 'Tallahassee, FL', 'Tampa, FL', 'Toledo, OH', 'Toronto, ON',
  'Tucson, AZ', 'Tulsa, OK', 'Virginia Beach, VA', 'Waco, TX', 'Washington, DC',
  'Wichita, KS', 'Wilmington, DE', 'Winnipeg, MB', 'Yakima, WA', 'Youngstown, OH',
] as const;