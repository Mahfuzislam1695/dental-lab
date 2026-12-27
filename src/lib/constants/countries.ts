export interface CountryState {
  name: string;
  abbreviation: string;
  capital: string;
}

export interface Country {
  country: string;
  states: CountryState[];
}

export const COUNTRIES: Country[] = [
  {
    country: "USA",
    states: [
      {
        name: "Alabama",
        abbreviation: "AL",
        capital: "Montgomery",
      },
      {
        name: "Alaska",
        abbreviation: "AK",
        capital: "Juneau",
      },
      {
        name: "Arizona",
        abbreviation: "AZ",
        capital: "Phoenix",
      },
      {
        name: "Arkansas",
        abbreviation: "AR",
        capital: "Little Rock",
      },
      {
        name: "California",
        abbreviation: "CA",
        capital: "Sacramento",
      },
      {
        name: "Colorado",
        abbreviation: "CO",
        capital: "Denver",
      },
      {
        name: "Connecticut",
        abbreviation: "CT",
        capital: "Hartford",
      },
      {
        name: "Delaware",
        abbreviation: "DE",
        capital: "Dover",
      },
      {
        name: "Florida",
        abbreviation: "FL",
        capital: "Tallahassee",
      },
      {
        name: "Georgia",
        abbreviation: "GA",
        capital: "Atlanta",
      },
      {
        name: "Hawaii",
        abbreviation: "HI",
        capital: "Honolulu",
      },
      {
        name: "Idaho",
        abbreviation: "ID",
        capital: "Boise",
      },
      {
        name: "Illinois",
        abbreviation: "IL",
        capital: "Springfield",
      },
      {
        name: "Indiana",
        abbreviation: "IN",
        capital: "Indianapolis",
      },
      {
        name: "Iowa",
        abbreviation: "IA",
        capital: "Des Moines",
      },
      {
        name: "Kansas",
        abbreviation: "KS",
        capital: "Topeka",
      },
      {
        name: "Kentucky",
        abbreviation: "KY",
        capital: "Frankfort",
      },
      {
        name: "Louisiana",
        abbreviation: "LA",
        capital: "Baton Rouge",
      },
      {
        name: "Maine",
        abbreviation: "ME",
        capital: "Augusta",
      },
      {
        name: "Maryland",
        abbreviation: "MD",
        capital: "Annapolis",
      },
      {
        name: "Massachusetts",
        abbreviation: "MA",
        capital: "Boston",
      },
      {
        name: "Michigan",
        abbreviation: "MI",
        capital: "Lansing",
      },
      {
        name: "Minnesota",
        abbreviation: "MN",
        capital: "St. Paul",
      },
      {
        name: "Mississippi",
        abbreviation: "MS",
        capital: "Jackson",
      },
      {
        name: "Missouri",
        abbreviation: "MO",
        capital: "Jefferson City",
      },
      {
        name: "Montana",
        abbreviation: "MT",
        capital: "Helena",
      },
      {
        name: "Nebraska",
        abbreviation: "NE",
        capital: "Lincoln",
      },
      {
        name: "Nevada",
        abbreviation: "NV",
        capital: "Carson City",
      },
      {
        name: "New Hampshire",
        abbreviation: "NH",
        capital: "Concord",
      },
      {
        name: "New Jersey",
        abbreviation: "NJ",
        capital: "Trenton",
      },
      {
        name: "New Mexico",
        abbreviation: "NM",
        capital: "Santa Fe",
      },
      {
        name: "New York",
        abbreviation: "NY",
        capital: "Albany",
      },
      {
        name: "North Carolina",
        abbreviation: "NC",
        capital: "Raleigh",
      },
      {
        name: "North Dakota",
        abbreviation: "ND",
        capital: "Bismarck",
      },
      {
        name: "Ohio",
        abbreviation: "OH",
        capital: "Columbus",
      },
      {
        name: "Oklahoma",
        abbreviation: "OK",
        capital: "Oklahoma City",
      },
      {
        name: "Oregon",
        abbreviation: "OR",
        capital: "Salem",
      },
      {
        name: "Pennsylvania",
        abbreviation: "PA",
        capital: "Harrisburg",
      },
      {
        name: "Rhode Island",
        abbreviation: "RI",
        capital: "Providence",
      },
      {
        name: "South Carolina",
        abbreviation: "SC",
        capital: "Columbia",
      },
      {
        name: "South Dakota",
        abbreviation: "SD",
        capital: "Pierre",
      },
      {
        name: "Tennessee",
        abbreviation: "TN",
        capital: "Nashville",
      },
      {
        name: "Texas",
        abbreviation: "TX",
        capital: "Austin",
      },
      {
        name: "Utah",
        abbreviation: "UT",
        capital: "Salt Lake City",
      },
      {
        name: "Vermont",
        abbreviation: "VT",
        capital: "Montpelier",
      },
      {
        name: "Virginia",
        abbreviation: "VA",
        capital: "Richmond",
      },
      {
        name: "Washington",
        abbreviation: "WA",
        capital: "Olympia",
      },
      {
        name: "West Virginia",
        abbreviation: "WV",
        capital: "Charleston",
      },
      {
        name: "Wisconsin",
        abbreviation: "WI",
        capital: "Madison",
      },
      {
        name: "Wyoming",
        abbreviation: "WY",
        capital: "Cheyenne",
      },
    ],
  },
  {
    country: "Canada",
    states: [
      {
        name: "Alberta",
        abbreviation: "AB",
        capital: "Edmonton",
      },
      {
        name: "British Columbia",
        abbreviation: "BC",
        capital: "Victoria",
      },
      {
        name: "Manitoba",
        abbreviation: "MB",
        capital: "Winnipeg",
      },
      {
        name: "New Brunswick",
        abbreviation: "NB",
        capital: "Fredericton",
      },
      {
        name: "Newfoundland and Labrador",
        abbreviation: "NL",
        capital: "St. John's",
      },
      {
        name: "Nova Scotia",
        abbreviation: "NS",
        capital: "Halifax",
      },
      {
        name: "Ontario",
        abbreviation: "ON",
        capital: "Toronto",
      },
      {
        name: "Prince Edward Island",
        abbreviation: "PE",
        capital: "Charlottetown",
      },
      {
        name: "Quebec",
        abbreviation: "QC",
        capital: "Quebec City",
      },
      {
        name: "Saskatchewan",
        abbreviation: "SK",
        capital: "Regina",
      },
      {
        name: "Northwest Territories",
        abbreviation: "NT",
        capital: "Yellowknife",
      },
      {
        name: "Nunavut",
        abbreviation: "NU",
        capital: "Iqaluit",
      },
      {
        name: "Yukon",
        abbreviation: "YT",
        capital: "Whitehorse",
      },
    ],
  },
  {
    country: "India",
    states: [
      {
        name: "Andhra Pradesh",
        abbreviation: "AP",
        capital: "Amaravati",
      },
      {
        name: "Arunachal Pradesh",
        abbreviation: "AR",
        capital: "Itanagar",
      },
      {
        name: "Assam",
        abbreviation: "AS",
        capital: "Dispur",
      },
      {
        name: "Bihar",
        abbreviation: "BR",
        capital: "Patna",
      },
      {
        name: "Chhattisgarh",
        abbreviation: "CG",
        capital: "Raipur",
      },
      {
        name: "Goa",
        abbreviation: "GA",
        capital: "Panaji",
      },
      {
        name: "Gujarat",
        abbreviation: "GJ",
        capital: "Gandhinagar",
      },
      {
        name: "Haryana",
        abbreviation: "HR",
        capital: "Chandigarh",
      },
      {
        name: "Himachal Pradesh",
        abbreviation: "HP",
        capital: "Shimla",
      },
      {
        name: "Jharkhand",
        abbreviation: "JH",
        capital: "Ranchi",
      },
      {
        name: "Karnataka",
        abbreviation: "KA",
        capital: "Bengaluru",
      },
      {
        name: "Kerala",
        abbreviation: "KL",
        capital: "Thiruvananthapuram",
      },
      {
        name: "Madhya Pradesh",
        abbreviation: "MP",
        capital: "Bhopal",
      },
      {
        name: "Maharashtra",
        abbreviation: "MH",
        capital: "Mumbai",
      },
      {
        name: "Manipur",
        abbreviation: "MN",
        capital: "Imphal",
      },
      {
        name: "Meghalaya",
        abbreviation: "ML",
        capital: "Shillong",
      },
      {
        name: "Mizoram",
        abbreviation: "MZ",
        capital: "Aizawl",
      },
      {
        name: "Nagaland",
        abbreviation: "NL",
        capital: "Kohima",
      },
      {
        name: "Odisha",
        abbreviation: "OD",
        capital: "Bhubaneswar",
      },
      {
        name: "Punjab",
        abbreviation: "PB",
        capital: "Chandigarh",
      },
      {
        name: "Rajasthan",
        abbreviation: "RJ",
        capital: "Jaipur",
      },
      {
        name: "Sikkim",
        abbreviation: "SK",
        capital: "Gangtok",
      },
      {
        name: "Tamil Nadu",
        abbreviation: "TN",
        capital: "Chennai",
      },
      {
        name: "Telangana",
        abbreviation: "TG",
        capital: "Hyderabad",
      },
      {
        name: "Tripura",
        abbreviation: "TR",
        capital: "Agartala",
      },
      {
        name: "Uttar Pradesh",
        abbreviation: "UP",
        capital: "Lucknow",
      },
      {
        name: "Uttarakhand",
        abbreviation: "UK",
        capital: "Dehradun",
      },
      {
        name: "West Bengal",
        abbreviation: "WB",
        capital: "Kolkata",
      },
    ],
  },
];
