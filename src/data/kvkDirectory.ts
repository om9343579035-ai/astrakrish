export interface KvkEntry {
  id: string;
  state: string;
  district: string;
  name: string;
  address: string;
  helpline: string;
  lat: number;
  lon: number;
  specialty: string;
}

export const KVK_STATES = [
  'All States',
  'Madhya Pradesh',
  'Chhattisgarh',
  'Bihar',
  'Uttar Pradesh',
  'Punjab',
  'Haryana',
  'Maharashtra',
  'Rajasthan',
  'Gujarat',
  'Tamil Nadu',
  'West Bengal',
] as const;

export const KVK_DIRECTORY: KvkEntry[] = [
  // Madhya Pradesh
  {
    id: 'mp-bhopal',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    name: 'KVK Bhopal (CIAE Campus)',
    address: 'Nabi Bagh, Berasia Road, Bhopal, MP 462038',
    helpline: '1800-180-1551',
    lat: 23.3106,
    lon: 77.4055,
    specialty: 'Farm mechanization, soybean-wheat & horticulture',
  },
  {
    id: 'mp-sehore',
    state: 'Madhya Pradesh',
    district: 'Sehore',
    name: 'KVK Sehore (RAK College of Agriculture)',
    address: 'Sevenia, Indore Road, Sehore, MP 466001',
    helpline: '1800-180-1551',
    lat: 23.2041,
    lon: 77.0819,
    specialty: 'Sharbati wheat, soybean, gram & IPM',
  },
  {
    id: 'mp-narmadapuram',
    state: 'Madhya Pradesh',
    district: 'Narmadapuram',
    name: 'KVK Powarkheda (Narmadapuram)',
    address: 'Powarkheda, Narmadapuram (Hoshangabad), MP 461110',
    helpline: '1800-180-1551',
    lat: 22.7014,
    lon: 77.7436,
    specialty: 'Tawa command irrigation, wheat, paddy & pulses',
  },
  // Chhattisgarh
  {
    id: 'cg-raipur',
    state: 'Chhattisgarh',
    district: 'Raipur',
    name: 'KVK Raipur (IGKV)',
    address: 'Krishak Nagar, Labhandi, Raipur, CG 492012',
    helpline: '1800-180-1551',
    lat: 21.2367,
    lon: 81.7037,
    specialty: 'Paddy seed systems, SRI & vegetable clusters',
  },
  {
    id: 'cg-bilaspur',
    state: 'Chhattisgarh',
    district: 'Bilaspur',
    name: 'KVK Bilaspur (IGKV)',
    address: 'Sarkanda, Bilaspur, CG 495001',
    helpline: '1800-180-1551',
    lat: 22.0942,
    lon: 82.1645,
    specialty: 'Rice-wheat/pulses, soil testing & mushroom',
  },
  // Bihar
  {
    id: 'br-patna',
    state: 'Bihar',
    district: 'Patna',
    name: 'KVK Patna (Barh / Sabour)',
    address: 'Agwanpur, Barh, Patna, Bihar 803213',
    helpline: '1800-180-1551',
    lat: 25.4754,
    lon: 85.7109,
    specialty: 'Rice-wheat-maize & rabi vegetable crops',
  },
  {
    id: 'br-sitamarhi',
    state: 'Bihar',
    district: 'Sitamarhi',
    name: 'KVK Sitamarhi',
    address: 'Balha Madhusudan, Pupri Road, Sitamarhi, Bihar 843320',
    helpline: '1800-180-1551',
    lat: 26.5887,
    lon: 85.4979,
    specialty: 'Flood-resilient paddy, litchi & sugarcane',
  },
  // Uttar Pradesh
  {
    id: 'up-lucknow',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    name: 'KVK Lucknow (IISR Campus)',
    address: 'Rae Bareli Road, Dilkusha, Lucknow, UP 226002',
    helpline: '1800-180-1551',
    lat: 26.7824,
    lon: 80.9857,
    specialty: 'Sugarcane, mango orchards & rabi pulses',
  },
  {
    id: 'up-varanasi',
    state: 'Uttar Pradesh',
    district: 'Varanasi',
    name: 'KVK Varanasi (IIVR)',
    address: 'Kallipur, Mirzamurad, Varanasi, UP 221307',
    helpline: '1800-180-1551',
    lat: 25.2588,
    lon: 82.8669,
    specialty: 'Vegetables, protected cultivation & IPM',
  },
  // Punjab
  {
    id: 'pb-ludhiana',
    state: 'Punjab',
    district: 'Ludhiana',
    name: 'KVK Ludhiana (Samrala / PAU)',
    address: 'PAU Campus / Samrala, Ludhiana, Punjab 141114',
    helpline: '1800-180-1551',
    lat: 30.8388,
    lon: 76.1912,
    specialty: 'Happy Seeder residue management, wheat-rice & dairy',
  },
  {
    id: 'pb-amritsar',
    state: 'Punjab',
    district: 'Amritsar',
    name: 'KVK Amritsar (Nag Kalan)',
    address: 'Nag Kalan, Majitha Road, Amritsar, Punjab 143601',
    helpline: '1800-180-1551',
    lat: 31.7376,
    lon: 74.9189,
    specialty: 'Basmati rice, zero-till wheat & parali alternatives',
  },
  // Haryana
  {
    id: 'hr-karnal',
    state: 'Haryana',
    district: 'Karnal',
    name: 'KVK Karnal (ICAR-NDRI)',
    address: 'Sector 12 / NDRI Campus, Karnal, Haryana 132001',
    helpline: '1800-180-1551',
    lat: 29.6994,
    lon: 76.9822,
    specialty: 'Direct-seeded rice, wheat rust monitoring & dairy',
  },
  {
    id: 'hr-hisar',
    state: 'Haryana',
    district: 'Hisar',
    name: 'KVK Hisar (CCSHAU)',
    address: 'Sadulpur / CCSHAU Campus, Hisar, Haryana 125004',
    helpline: '1800-180-1551',
    lat: 29.1526,
    lon: 75.7061,
    specialty: 'Cotton, mustard, bajra & arid water conservation',
  },
  // Maharashtra
  {
    id: 'mh-nashik',
    state: 'Maharashtra',
    district: 'Nashik',
    name: 'KVK Nashik (YCMOU / Malegaon)',
    address: 'Dnyangangotri, Govardhan, Nashik, MH 422222',
    helpline: '1800-180-1551',
    lat: 20.0229,
    lon: 73.7024,
    specialty: 'Onion, grapes, pomegranate & drip fertigation',
  },
  {
    id: 'mh-nagpur',
    state: 'Maharashtra',
    district: 'Nagpur',
    name: 'KVK Nagpur (CICR)',
    address: 'Shankar Nagar / Panjri, Wardha Road, Nagpur, MH 440010',
    helpline: '1800-180-1551',
    lat: 21.0369,
    lon: 79.0558,
    specialty: 'Cotton IPM, Nagpur orange & soybean',
  },
  // Rajasthan
  {
    id: 'rj-jaipur',
    state: 'Rajasthan',
    district: 'Jaipur',
    name: 'KVK Jaipur (Chomu)',
    address: 'Chomu, Jaipur District, Rajasthan 303702',
    helpline: '1800-180-1551',
    lat: 27.1636,
    lon: 75.7204,
    specialty: 'Mustard, pearl millet (bajra) & sprinkler irrigation',
  },
  {
    id: 'rj-kota',
    state: 'Rajasthan',
    district: 'Kota',
    name: 'KVK Kota (Borkhera)',
    address: 'Borkhera, Baran Road, Kota, Rajasthan 324001',
    helpline: '1800-180-1551',
    lat: 25.1904,
    lon: 75.8768,
    specialty: 'Soybean, garlic, coriander & wheat command area',
  },
  // Gujarat
  {
    id: 'gj-anand',
    state: 'Gujarat',
    district: 'Anand',
    name: 'KVK Anand (Arnej / AAU)',
    address: 'AAU Campus, Anand, Gujarat 388110',
    helpline: '1800-180-1551',
    lat: 22.5364,
    lon: 72.9711,
    specialty: 'Dairy, banana, tobacco diversification & micro-irrigation',
  },
  {
    id: 'gj-rajkot',
    state: 'Gujarat',
    district: 'Rajkot',
    name: 'KVK Rajkot (Targhadia)',
    address: 'Targhadia, Rajkot, Gujarat 360003',
    helpline: '1800-180-1551',
    lat: 22.3468,
    lon: 70.8588,
    specialty: 'Groundnut, cotton & dryland soil moisture',
  },
  // Tamil Nadu
  {
    id: 'tn-coimbatore',
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    name: 'KVK Coimbatore (Pongalur / TNAU)',
    address: 'Pongalur, Coimbatore / Tiruppur, TN 641667',
    helpline: '1800-180-1551',
    lat: 10.9765,
    lon: 77.3672,
    specialty: 'Coconut, turmeric, cotton & precision drip systems',
  },
  {
    id: 'tn-thanjavur',
    state: 'Tamil Nadu',
    district: 'Thanjavur',
    name: 'KVK Thanjavur (Needamangalam)',
    address: 'Needamangalam, Thanjavur Delta, TN 614404',
    helpline: '1800-180-1551',
    lat: 10.7745,
    lon: 79.4198,
    specialty: 'Delta paddy, black gram & water-saving SRI',
  },
  // West Bengal
  {
    id: 'wb-nadia',
    state: 'West Bengal',
    district: 'Nadia',
    name: 'KVK Nadia (Gayeshpur / BCKV)',
    address: 'Gayeshpur, Kalyani, Nadia, WB 741234',
    helpline: '1800-180-1551',
    lat: 22.9639,
    lon: 88.4946,
    specialty: 'Potato late blight advisory, paddy & jute',
  },
  {
    id: 'wb-bardhaman',
    state: 'West Bengal',
    district: 'Purba Bardhaman',
    name: 'KVK Purba Bardhaman (Budbud)',
    address: 'Budbud, Purba Bardhaman, WB 713403',
    helpline: '1800-180-1551',
    lat: 23.4046,
    lon: 87.5421,
    specialty: 'Aman/Boro paddy, mustard & vegetable IPM',
  },
];

export function buildKvkMapsUrl(
  kvk: KvkEntry,
  originLat?: number,
  originLon?: number
): string {
  const dest = `${kvk.lat},${kvk.lon}`;
  if (typeof originLat === 'number' && typeof originLon === 'number') {
    return `https://www.google.com/maps/dir/?api=1&origin=${originLat.toFixed(4)},${originLon.toFixed(4)}&destination=${encodeURIComponent(dest)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${kvk.name}, ${kvk.district}, ${kvk.state}`)}`;
}
