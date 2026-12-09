export type IndiaLocationTree = Record<
  string, // State or UT
  Record<
    string, // District
    Record<
      string, // Taluka / Tehsil / Block
      string[] // Towns / Villages
    >
  >
>;

export const INDIA_LOCATIONS: IndiaLocationTree = {
  // 28 States
  'Andhra Pradesh': {
    Visakhapatnam: {
      Visakhapatnam: ['Visakhapatnam', 'Gajuwaka', 'Bheemunipatnam', 'Anakapalle'],
    },
    Guntur: {
      Guntur: ['Guntur', 'Tenali', 'Mangalagiri'],
    },
    Chittoor: {
      Tirupati: ['Tirupati', 'Chittoor', 'Chandragiri'],
    },
  },
  'Arunachal Pradesh': {
    'Papum Pare': {
      Itanagar: ['Itanagar', 'Naharlagun', 'Doimukh'],
    },
    Tawang: {
      Tawang: ['Tawang', 'Lumla', 'Jang'],
    },
  },
  Assam: {
    'Kamrup Metropolitan': {
      Dispur: ['Guwahati', 'Dispur', 'Sonapur'],
    },
    Dibrugarh: {
      Dibrugarh: ['Dibrugarh', 'Chabua', 'Naharkatiya'],
    },
  },
  Bihar: {
    Patna: {
      'Patna Sadar': ['Patna', 'Danapur', 'Phulwari Sharif'],
    },
    Gaya: {
      'Gaya Town': ['Gaya', 'Bodh Gaya', 'Sherghati'],
    },
  },
  Chhattisgarh: {
    Raipur: {
      Raipur: ['Raipur', 'Naya Raipur', 'Arang'],
    },
    Durg: {
      Durg: ['Bhilai', 'Durg', 'Patan'],
    },
  },
  Goa: {
    'North Goa': {
      Tiswadi: ['Panaji', 'Old Goa', 'Mapusa', 'Calangute'],
    },
    'South Goa': {
      Salcete: ['Margao', 'Vasco da Gama', 'Colva'],
    },
  },
  Gujarat: {
    Ahmedabad: {
      'Ahmedabad City': ['Ahmedabad', 'Navrangpura', 'Satellite', 'Maninagar'],
      Daskroi: ['Bopal', 'Aslali', 'Jetalpur'],
    },
    Surat: {
      'Surat City': ['Surat', 'Adajan', 'Vesu', 'Katargam'],
      Choryasi: ['Hazira', 'Sachin', 'Dumas'],
    },
    Vadodara: {
      Vadodara: ['Vadodara', 'Alkapuri', 'Manjalpur'],
    },
    Rajkot: {
      Rajkot: ['Rajkot', 'Gondal', 'Jetpur'],
    },
  },
  Haryana: {
    Gurugram: {
      Gurugram: ['Gurugram', 'Sohna', 'Manesar'],
    },
    Faridabad: {
      Faridabad: ['Faridabad', 'Ballabgarh'],
    },
    Panchkula: {
      Panchkula: ['Panchkula', 'Kalka', 'Pinjore'],
    },
  },
  'Himachal Pradesh': {
    Shimla: {
      Shimla: ['Shimla', 'Kufri', 'Mashobra'],
    },
    Kullu: {
      Manali: ['Manali', 'Kullu', 'Bhuntar'],
    },
    Kangra: {
      Dharamshala: ['Dharamshala', 'McLeod Ganj', 'Palampur'],
    },
  },
  Jharkhand: {
    Ranchi: {
      Ranchi: ['Ranchi', 'Kanke', 'Namkum'],
    },
    'East Singhbhum': {
      Golmuri: ['Jamshedpur', 'Adityapur', 'Ghatshila'],
    },
  },
  Karnataka: {
    'Bengaluru Urban': {
      'Bengaluru North': ['Bengaluru', 'Yelahanka', 'Hebbal', 'Malleshwaram'],
      'Bengaluru South': ['Koramangala', 'Jayanagar', 'Electronic City', 'Whitefield'],
    },
    Mysuru: {
      Mysuru: ['Mysuru', 'Vijayanagar', 'Chamundi Hill', 'Bogadi'],
      Nanjangud: ['Nanjangud', 'Tandavapura'],
    },
    Belagavi: {
      Belagavi: ['Belagavi', 'Shahapur', 'Sambre'],
      Chikkodi: ['Chikkodi', 'Nipani', 'Sadalga'],
    },
    DakshinaKannada: {
      Mangaluru: ['Mangaluru', 'Surathkal', 'Moodbidri'],
    },
  },
  Kerala: {
    Ernakulam: {
      Kanayannur: ['Kochi', 'Ernakulam', 'Edappally', 'Fort Kochi'],
    },
    Thiruvananthapuram: {
      Thiruvananthapuram: ['Thiruvananthapuram', 'Kazhakootam', 'Kovalam'],
    },
    Kozhikode: {
      Kozhikode: ['Kozhikode', 'Beypore', 'Koyilandy'],
    },
  },
  'Madhya Pradesh': {
    Indore: {
      Indore: ['Indore', 'Mhow', 'Rau'],
    },
    Bhopal: {
      Huzur: ['Bhopal', 'Bairagarh', 'Kolar'],
    },
    Jabalpur: {
      Jabalpur: ['Jabalpur', 'Sihora', 'Patan'],
    },
  },
  Maharashtra: {
    Sangli: {
      Miraj: ['Miraj', 'Sangli', 'Kupwad', 'Madhavnagar', 'Budhgaon', 'Wanlesswadi', 'Mhaishal'],
      Walwa: ['Islampur', 'Ashta', 'Kasegaon', 'Nerle', 'Bagani', 'Yelur', 'Peth'],
      Tasgaon: ['Tasgaon', 'Savlaj', 'Visapur', 'Manjarde', 'Kavathe Ekand', 'Nimani'],
      Khanapur: ['Vita', 'Khanapur', 'Gardi', 'Bhalavani', 'Karve'],
      Palus: ['Palus', 'Kirloskarwadi', 'Kundal', 'Dudhondi', 'Bhilawadi', 'Ankalkhop'],
      Shirala: ['Shirala', 'Kokrud', 'Sagaon', 'Charan', 'Mangle'],
      Jat: ['Jat', 'Umadi', 'Sankh', 'Madgyal', 'Walekhindi'],
      Atpadi: ['Atpadi', 'Dighanchi', 'Kharsundi', 'Kargani', 'Nimbavade'],
      Kadegaon: ['Kadegaon', 'Wangi', 'Tadsar', 'Chinchani', 'Kadepur'],
      'Kavathe Mahankal': ['Kavathe Mahankal', 'Dhalgaon', 'Deshing', 'Kuchi', 'Arewadi'],
    },
    Kolhapur: {
      Karvir: ['Kolhapur', 'Uchgaon', 'Gokul Shirgaon', 'Gandhinagar'],
      Hatkanangale: ['Ichalkaranji', 'Hatkanangale', 'Jaysingpur', 'Vadgaon'],
      Shirol: ['Shirol', 'Kurundwad', 'Narsobawadi', 'Dattawad'],
      Panhala: ['Panhala', 'Kodoli', 'Warana Nagar'],
      Kagal: ['Kagal', 'Murgud', 'Kapashi'],
      Gadhinglaj: ['Gadhinglaj', 'Nesari', 'Halkarni'],
    },
    Pune: {
      'Pune City': ['Pune', 'Shivajinagar', 'Kothrud', 'Hinjewadi', 'Viman Nagar', 'Baner'],
      Haveli: ['Pimpri-Chinchwad', 'Wagholi', 'Hadapsar', 'Khadakwasla'],
      Maval: ['Lonavala', 'Talegaon Dabhade', 'Vadgaon Maval'],
      Baramati: ['Baramati', 'Malegaon', 'Supa'],
    },
    Satara: {
      Satara: ['Satara', 'Nagthane', 'Limb'],
      Karad: ['Karad', 'Malkapur', 'Ogalewadi', 'Umbraj'],
      Wai: ['Wai', 'Panchgani', 'Bhuinj'],
      Mahabaleshwar: ['Mahabaleshwar', 'Tapola'],
      Phaltan: ['Phaltan', 'Sakharwadi'],
    },
    Mumbai: {
      'Mumbai City': ['South Mumbai', 'Colaba', 'Dadar', 'Worli', 'Fort'],
      'Mumbai Suburban': ['Andheri', 'Bandra', 'Powai', 'Borivali', 'Goregaon'],
    },
    Nashik: {
      Nashik: ['Nashik', 'Panchavati', 'Satpur', 'Deolali'],
      Igatpuri: ['Igatpuri', 'Ghoti'],
      Sinnar: ['Sinnar', 'Musalgaon'],
    },
    Nagpur: {
      'Nagpur Urban': ['Nagpur', 'Sitabuldi', 'Dharampeth', 'MIHAN'],
      Kamptee: ['Kamptee', 'Koradi'],
    },
    Thane: {
      Thane: ['Thane', 'Ghodbunder', 'Kalwa'],
      Kalyan: ['Kalyan', 'Dombivli', 'Titwala'],
    },
    Solapur: {
      'Solapur North': ['Solapur', 'Bale', 'Kegaon'],
      Pandharpur: ['Pandharpur', 'Karkamb', 'Wakhari'],
      Barshi: ['Barshi', 'Vairag'],
    },
  },
  Manipur: {
    'Imphal West': {
      Lamphelpat: ['Imphal', 'Lamphelpat', 'Langol'],
    },
  },
  Meghalaya: {
    'East Khasi Hills': {
      Mylliem: ['Shillong', 'Cherrapunji', 'Mawphlang'],
    },
  },
  Mizoram: {
    Aizawl: {
      Tlangnuam: ['Aizawl', 'Sairang', 'Lengpui'],
    },
  },
  Nagaland: {
    Kohima: {
      Kohima: ['Kohima', 'Jotsoma', 'Khonoma'],
    },
    Dimapur: {
      Dimapur: ['Dimapur', 'Chumukedima'],
    },
  },
  Odisha: {
    Khordha: {
      Bhubaneswar: ['Bhubaneswar', 'Khordha', 'Jatni'],
    },
    Cuttack: {
      'Cuttack Sadar': ['Cuttack', 'Choudwar'],
    },
    Puri: {
      Puri: ['Puri', 'Konark', 'Pipili'],
    },
  },
  Punjab: {
    Amritsar: {
      'Amritsar I': ['Amritsar', 'Ajnala', 'Attari'],
    },
    Ludhiana: {
      Ludhiana: ['Ludhiana', 'Khanna', 'Jagraon'],
    },
    'SAS Nagar': {
      Mohali: ['Mohali', 'Kharar', 'Zirakpur'],
    },
  },
  Rajasthan: {
    Jaipur: {
      Jaipur: ['Jaipur', 'Malviya Nagar', 'Vaishali Nagar'],
      Amer: ['Amer', 'Kukas'],
    },
    Udaipur: {
      Girwa: ['Udaipur', 'Fatehpura'],
    },
    Jodhpur: {
      Jodhpur: ['Jodhpur', 'Mandore'],
    },
  },
  Sikkim: {
    Gangtok: {
      Gangtok: ['Gangtok', 'Tadong', 'Ranipool'],
    },
  },
  'Tamil Nadu': {
    Chennai: {
      Egmore: ['Chennai', 'T. Nagar', 'Nungambakkam'],
      Guindy: ['Guindy', 'Adyar', 'Velachery'],
    },
    Coimbatore: {
      'Coimbatore North': ['Coimbatore', 'RS Puram', 'Gandhipuram'],
    },
    Madurai: {
      'Madurai South': ['Madurai', 'Thiruparankundram'],
    },
  },
  Telangana: {
    Hyderabad: {
      Khairatabad: ['Hyderabad', 'Banjara Hills', 'Jubilee Hills'],
      Serilingampally: ['HITEC City', 'Gachibowli', 'Madhapur'],
    },
    Warangal: {
      Warangal: ['Warangal', 'Hanamkonda', 'Kazipet'],
    },
  },
  Tripura: {
    'West Tripura': {
      Sadar: ['Agartala', 'Jirania', 'Mohanpur'],
    },
  },
  'Uttar Pradesh': {
    Lucknow: {
      Lucknow: ['Lucknow', 'Gomti Nagar', 'Alambagh'],
    },
    'Gautam Buddha Nagar': {
      Dadri: ['Noida', 'Greater Noida', 'Dadri'],
    },
    Varanasi: {
      Varanasi: ['Varanasi', 'Sarnath', 'Ramnagar'],
    },
    Agra: {
      Agra: ['Agra', 'Fatehpur Sikri'],
    },
  },
  Uttarakhand: {
    Dehradun: {
      Dehradun: ['Dehradun', 'Mussoorie', 'Rishikesh'],
    },
    Nainital: {
      Nainital: ['Nainital', 'Haldwani', 'Bhimtal'],
    },
  },
  'West Bengal': {
    Kolkata: {
      Kolkata: ['Kolkata', 'Salt Lake', 'Park Street', 'New Town'],
    },
    Darjeeling: {
      Siliguri: ['Siliguri', 'Darjeeling', 'Kurseong'],
    },
  },

  // 8 Union Territories
  'Andaman and Nicobar Islands': {
    'South Andaman': {
      'Port Blair': ['Sri Vijaya Puram (Port Blair)', 'Ferrargunj', 'Havelock'],
    },
  },
  Chandigarh: {
    Chandigarh: {
      Chandigarh: ['Chandigarh', 'Sector 17', 'Manimajra'],
    },
  },
  'Dadra and Nagar Haveli and Daman and Diu': {
    'Dadra and Nagar Haveli': {
      Silvassa: ['Silvassa', 'Naroli', 'Khanvel'],
    },
    Daman: {
      Daman: ['Daman', 'Moti Daman', 'Nani Daman'],
    },
  },
  Delhi: {
    'New Delhi': {
      Chanakyapuri: ['New Delhi', 'Connaught Place', 'Chanakyapuri'],
      'Vasant Vihar': ['Vasant Vihar', 'Vasant Kunj'],
    },
    'South Delhi': {
      'Hauz Khas': ['Hauz Khas', 'Saket', 'Greater Kailash'],
    },
  },
  'Jammu and Kashmir': {
    Srinagar: {
      Srinagar: ['Srinagar', 'Hazratbal', 'Lal Chowk'],
    },
    Jammu: {
      Jammu: ['Jammu', 'Katra', 'Akhnoor'],
    },
  },
  Ladakh: {
    Leh: {
      Leh: ['Leh', 'Nubra', 'Khaltse'],
    },
    Kargil: {
      Kargil: ['Kargil', 'Drass'],
    },
  },
  Lakshadweep: {
    Lakshadweep: {
      Kavaratti: ['Kavaratti', 'Agatti', 'Minicoy'],
    },
  },
  Puducherry: {
    Puducherry: {
      Puducherry: ['Puducherry', 'Auroville', 'Oulgaret'],
    },
  },
};

export function getIndianStates(): string[] {
  return Object.keys(INDIA_LOCATIONS).sort((a, b) => a.localeCompare(b));
}

export function getDistricts(state: string): string[] {
  if (!state || !INDIA_LOCATIONS[state]) return [];
  return Object.keys(INDIA_LOCATIONS[state]);
}

export function getTalukas(state: string, district: string): string[] {
  if (!state || !district || !INDIA_LOCATIONS[state]?.[district]) return [];
  return Object.keys(INDIA_LOCATIONS[state][district]);
}

export function getVillages(
  state: string,
  district: string,
  taluka: string
): string[] {
  if (
    !state ||
    !district ||
    !taluka ||
    !INDIA_LOCATIONS[state]?.[district]?.[taluka]
  ) {
    return [];
  }
  return INDIA_LOCATIONS[state][district][taluka];
}

export function normalizeIndianState(rawState: string): string {
  const lower = rawState.trim().toLowerCase();
  const states = Object.keys(INDIA_LOCATIONS);
  const exact = states.find((s) => s.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('delhi')) return 'Delhi';
  if (lower.includes('jammu')) return 'Jammu and Kashmir';
  if (lower.includes('andaman')) return 'Andaman and Nicobar Islands';
  if (lower.includes('dadra') || lower.includes('daman')) {
    return 'Dadra and Nagar Haveli and Daman and Diu';
  }
  if (lower.includes('pondicherry') || lower.includes('puducherry')) return 'Puducherry';
  if (lower.includes('orissa') || lower.includes('odisha')) return 'Odisha';
  if (lower.includes('uttaranchal') || lower.includes('uttarakhand')) return 'Uttarakhand';
  return rawState.trim();
}

export function findLocationMatchByCityName(
  cityName: string
): {
  state: string;
  district: string;
  taluka: string;
  village: string;
} | null {
  const target = cityName.trim().toLowerCase();
  if (!target) return null;

  for (const [state, districts] of Object.entries(INDIA_LOCATIONS)) {
    for (const [district, talukas] of Object.entries(districts)) {
      for (const [taluka, villages] of Object.entries(talukas)) {
        for (const village of villages) {
          if (
            village.toLowerCase() === target ||
            target.includes(village.toLowerCase()) ||
            village.toLowerCase().includes(target)
          ) {
            return { state, district, taluka, village };
          }
        }
        if (taluka.toLowerCase() === target) {
          return { state, district, taluka, village: villages[0] };
        }
      }
      if (district.toLowerCase() === target) {
        const firstTaluka = Object.keys(talukas)[0];
        return {
          state,
          district,
          taluka: firstTaluka,
          village: talukas[firstTaluka][0],
        };
      }
    }
  }
  return null;
}
