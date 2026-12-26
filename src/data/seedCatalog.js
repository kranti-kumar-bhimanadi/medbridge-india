export const HOSPITALS_SEED = [
  {
    id: 'apollo-chennai',
    name: 'Apollo Hospitals, Greams Road',
    city: 'Chennai',
    state: 'Tamil Nadu',
    accreditation: 'JCI & NABH Accredited',
    rating: 4.9,
    reviewCount: 1840,
    specialties: ['Cardiac', 'Transplant', 'Oncology', 'Orthopedics'],
    airportCode: 'MAA',
    airportDistanceKm: 18,
    internationalDeskPhone: '+91-44-2829-0200',
    languagesSupported: ['English', 'Arabic', 'French', 'Russian', 'Swahili', 'Bengali'],
    summary:
      'Flagship quaternary-care hospital with dedicated International Patient Lounge, visa assistance letters, and 24/7 multilingual care coordinators.'
  },
  {
    id: 'medanta-gurugram',
    name: 'Medanta — The Medicity',
    city: 'Gurugram (Delhi NCR)',
    state: 'Haryana',
    accreditation: 'JCI & NABH Accredited',
    rating: 4.8,
    reviewCount: 2150,
    specialties: ['Cardiac', 'Neurosurgery', 'Oncology', 'Transplant'],
    airportCode: 'DEL',
    airportDistanceKm: 19,
    internationalDeskPhone: '+91-124-414-1414',
    languagesSupported: ['English', 'Arabic', 'Russian', 'Uzbek', 'French', 'Spanish'],
    summary:
      '43-acre multi-super-specialty medical institute 25 minutes from Indira Gandhi International Airport with robotic surgery suites and air-ambulance coordination.'
  },
  {
    id: 'kokilaben-mumbai',
    name: 'Kokilaben Dhirubhai Ambani Hospital',
    city: 'Mumbai',
    state: 'Maharashtra',
    accreditation: 'JCI, NABH & CAP Accredited',
    rating: 4.9,
    reviewCount: 1620,
    specialties: ['Oncology', 'Neurosurgery', 'Orthopedics', 'Fertility & IVF'],
    airportCode: 'BOM',
    airportDistanceKm: 9,
    internationalDeskPhone: '+91-22-4269-6969',
    languagesSupported: ['English', 'Arabic', 'Swahili', 'French', 'German'],
    summary:
      'Full-time specialist system in West Mumbai with intra-operative MRI, dedicated international recovery suites, and rapid airport transfer access.'
  },
  {
    id: 'manipal-bengaluru',
    name: 'Manipal Hospital, Old Airport Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    accreditation: 'NABH & ISO Certified',
    rating: 4.8,
    reviewCount: 1410,
    specialties: ['Orthopedics', 'Fertility & IVF', 'Dental & Cosmetic', 'Cardiac'],
    airportCode: 'BLR',
    airportDistanceKm: 39,
    internationalDeskPhone: '+91-80-2502-4444',
    languagesSupported: ['English', 'Arabic', 'Somali', 'French', 'Malay'],
    summary:
      'Leading South Indian tertiary center in temperate Bengaluru, ideal for orthopedic rehabilitation, IVF cycles, and minimally invasive spine care.'
  },
  {
    id: 'fortis-memorial-delhi',
    name: 'Fortis Memorial Research Institute',
    city: 'Gurugram (Delhi NCR)',
    state: 'Haryana',
    accreditation: 'JCI & NABH Accredited',
    rating: 4.7,
    reviewCount: 1290,
    specialties: ['Oncology', 'Neurosurgery', 'Dental & Cosmetic', 'Transplant'],
    airportCode: 'DEL',
    airportDistanceKm: 17,
    internationalDeskPhone: '+91-124-492-1021',
    languagesSupported: ['English', 'Arabic', 'Russian', 'Dari', 'French'],
    summary:
      'Center of excellence for bone marrow transplants, neuro-oncology, and cosmetic reconstruction with private international concierge floors.'
  }
];

export const TREATMENTS_SEED = [
  {
    id: 'cabg-apollo-chennai',
    hospitalId: 'apollo-chennai',
    hospitalName: 'Apollo Hospitals, Greams Road',
    city: 'Chennai',
    category: 'Cardiac',
    name: 'Coronary Artery Bypass Grafting (CABG)',
    description:
      'Beating-heart off-pump bypass surgery including ICU stay, cardiac rehab, pre-op angiogram review, and post-discharge fit-to-fly clearance.',
    indiaCostUsd: 6500,
    usCostUsd: 115000,
    ukCostUsd: 38000,
    stayDaysHospital: 6,
    recoveryDaysHotel: 10,
    successRate: '98.6%',
    doctorName: 'Dr. M. R. Girinath',
    doctorTitle: 'Chief Cardiothoracic Surgeon'
  },
  {
    id: 'tavr-medanta-delhi',
    hospitalId: 'medanta-gurugram',
    hospitalName: 'Medanta — The Medicity',
    city: 'Gurugram (Delhi NCR)',
    category: 'Cardiac',
    name: 'Minimally Invasive Valve Replacement (TAVR)',
    description:
      'Catheter-based aortic valve replacement without open-chest sternotomy, enabling rapid mobilization and shorter recovery.',
    indiaCostUsd: 18500,
    usCostUsd: 145000,
    ukCostUsd: 52000,
    stayDaysHospital: 4,
    recoveryDaysHotel: 7,
    successRate: '98.2%',
    doctorName: 'Dr. Naresh Trehan',
    doctorTitle: 'Chairman, Heart Institute'
  },
  {
    id: 'tkr-manipal-blr',
    hospitalId: 'manipal-bengaluru',
    hospitalName: 'Manipal Hospital, Old Airport Road',
    city: 'Bengaluru',
    category: 'Orthopedics',
    name: 'Robotic Bilateral Knee Replacement',
    description:
      'Mako robotic-arm assisted total knee arthroplasty for both knees with 10 sessions of guided physiotherapy.',
    indiaCostUsd: 7800,
    usCostUsd: 68000,
    ukCostUsd: 29500,
    stayDaysHospital: 5,
    recoveryDaysHotel: 12,
    successRate: '99.1%',
    doctorName: 'Dr. Vidyadhara S.',
    doctorTitle: 'Head of Robotic Orthopedics'
  },
  {
    id: 'spine-kokilaben-bom',
    hospitalId: 'kokilaben-mumbai',
    hospitalName: 'Kokilaben Dhirubhai Ambani Hospital',
    city: 'Mumbai',
    category: 'Neurosurgery',
    name: 'Endoscopic Lumbar Spine Decompression',
    description:
      'Keyhole micro-discectomy and spinal decompression using intra-operative neuro-navigation for same-week walking.',
    indiaCostUsd: 5400,
    usCostUsd: 58000,
    ukCostUsd: 24000,
    stayDaysHospital: 3,
    recoveryDaysHotel: 8,
    successRate: '97.8%',
    doctorName: 'Dr. Abhaya Kumar',
    doctorTitle: 'Director, Neurosurgery & Spine'
  },
  {
    id: 'cyberknife-kokilaben-bom',
    hospitalId: 'kokilaben-mumbai',
    hospitalName: 'Kokilaben Dhirubhai Ambani Hospital',
    city: 'Mumbai',
    category: 'Oncology',
    name: 'Precision Robotic Tumor Surgery & IMRT',
    description:
      'Multidisciplinary tumor board review, da Vinci robotic resection, and targeted radiation therapy planning.',
    indiaCostUsd: 9200,
    usCostUsd: 89000,
    ukCostUsd: 36000,
    stayDaysHospital: 5,
    recoveryDaysHotel: 14,
    successRate: '95.4%',
    doctorName: 'Dr. Rajesh Mistry',
    doctorTitle: 'Director, Surgical Oncology'
  },
  {
    id: 'liver-transplant-medanta',
    hospitalId: 'medanta-gurugram',
    hospitalName: 'Medanta — The Medicity',
    city: 'Gurugram (Delhi NCR)',
    category: 'Transplant',
    name: 'Living Donor Liver Transplant Package',
    description:
      'Complete donor-recipient evaluation, legal authorization support, dual-team surgery, and 21-day intensive post-transplant monitoring.',
    indiaCostUsd: 28500,
    usCostUsd: 575000,
    ukCostUsd: 165000,
    stayDaysHospital: 16,
    recoveryDaysHotel: 21,
    successRate: '95.0%',
    doctorName: 'Dr. Arvinder Singh Soin',
    doctorTitle: 'Chairman, Liver Transplantation'
  },
  {
    id: 'ivf-manipal-blr',
    hospitalId: 'manipal-bengaluru',
    hospitalName: 'Manipal Hospital, Old Airport Road',
    city: 'Bengaluru',
    category: 'Fertility & IVF',
    name: 'Complete IVF + ICSI Cycle with PGT-A',
    description:
      'Ovarian stimulation monitoring, egg retrieval, ICSI fertilization, genetic screening, and embryo transfer.',
    indiaCostUsd: 3400,
    usCostUsd: 24000,
    ukCostUsd: 11500,
    stayDaysHospital: 1,
    recoveryDaysHotel: 14,
    successRate: '68.0%',
    doctorName: 'Dr. Bina Vasan',
    doctorTitle: 'Senior Consultant, Reproductive Medicine'
  },
  {
    id: 'dental-implants-fortis',
    hospitalId: 'fortis-memorial-delhi',
    hospitalName: 'Fortis Memorial Research Institute',
    city: 'Gurugram (Delhi NCR)',
    category: 'Dental & Cosmetic',
    name: 'Full-Mouth All-on-4 Zirconia Implants',
    description:
      '3D CBCT scan, Swiss Straumann titanium implants, and custom CAD/CAM zirconia arch restoration in two short visits.',
    indiaCostUsd: 4900,
    usCostUsd: 34000,
    ukCostUsd: 19500,
    stayDaysHospital: 1,
    recoveryDaysHotel: 7,
    successRate: '99.0%',
    doctorName: 'Dr. Ritika Malhotra',
    doctorTitle: 'Lead Prosthodontist & Implantologist'
  }
];
