export interface BhulekhPortal {
  state: string;
  portalName: string;
  bhulekhUrl: string;
  bhuNakshaUrl: string;
  recordTerm: string;
}

export const BHULEKH_PORTALS: BhulekhPortal[] = [
  {
    state: 'Chhattisgarh',
    portalName: 'CG Bhuiyan',
    bhulekhUrl: 'https://bhuiyan.cg.nic.in',
    bhuNakshaUrl: 'https://bhunaksha.cg.nic.in',
    recordTerm: 'B1 / P-II / Khasra',
  },
  {
    state: 'Madhya Pradesh',
    portalName: 'MP Bhulekh',
    bhulekhUrl: 'https://mpbhulekh.gov.in',
    bhuNakshaUrl: 'https://mpbhulekh.gov.in',
    recordTerm: 'Khasra / B1 / Khatauni',
  },
  {
    state: 'Uttar Pradesh',
    portalName: 'UP Bhulekh',
    bhulekhUrl: 'https://upbhulekh.gov.in',
    bhuNakshaUrl: 'https://upbhunaksha.gov.in',
    recordTerm: 'Khatauni / Gata / Khasra',
  },
  {
    state: 'Bihar',
    portalName: 'Bihar Bhumi',
    bhulekhUrl: 'https://biharbhumi.bihar.gov.in',
    bhuNakshaUrl: 'https://bhunaksha.bihar.gov.in',
    recordTerm: 'Jamabandi / Khesra',
  },
  {
    state: 'Rajasthan',
    portalName: 'Apna Khata Rajasthan',
    bhulekhUrl: 'https://apnakhata.rajasthan.gov.in',
    bhuNakshaUrl: 'https://bhunaksha.rajasthan.gov.in',
    recordTerm: 'Jamabandi / Khasra',
  },
  {
    state: 'Maharashtra',
    portalName: 'Mahabhumi 7/12',
    bhulekhUrl: 'https://bhulekh.mahabhumi.gov.in',
    bhuNakshaUrl: 'https://mahabhunakasha.mahabhumi.gov.in',
    recordTerm: '7/12 Utara / 8A',
  },
  {
    state: 'Gujarat',
    portalName: 'AnyROR Gujarat (7/12)',
    bhulekhUrl: 'https://anyror.gujarat.gov.in',
    bhuNakshaUrl: 'https://anyror.gujarat.gov.in',
    recordTerm: 'VF-7 / VF-12 Survey No.',
  },
  {
    state: 'Punjab',
    portalName: 'Jamabandi Punjab',
    bhulekhUrl: 'https://jamabandi.punjab.gov.in',
    bhuNakshaUrl: 'https://jamabandi.punjab.gov.in',
    recordTerm: 'Jamabandi / Khasra',
  },
  {
    state: 'Haryana',
    portalName: 'Jamabandi Haryana',
    bhulekhUrl: 'https://jamabandi.nic.in',
    bhuNakshaUrl: 'https://jamabandi.nic.in',
    recordTerm: 'Jamabandi / Killa No.',
  },
  {
    state: 'Jharkhand',
    portalName: 'Jharbhoomi',
    bhulekhUrl: 'https://jharbhoomi.jharkhand.gov.in',
    bhuNakshaUrl: 'https://jharbhunaksha.jharkhand.gov.in',
    recordTerm: 'Register-II / Plot No.',
  },
  {
    state: 'Odisha',
    portalName: 'Bhulekh Odisha',
    bhulekhUrl: 'https://bhulekh.ori.nic.in',
    bhuNakshaUrl: 'https://bhunakshaodisha.nic.in',
    recordTerm: 'RoR / Khata / Plot No.',
  },
];

export const NATIONAL_BHULEKH_FALLBACK: BhulekhPortal = {
  state: 'All India',
  portalName: 'DILRMP National Land Records Portal',
  bhulekhUrl: 'https://dilrmp.gov.in',
  bhuNakshaUrl: 'https://bhunaksha.nic.in',
  recordTerm: 'Khasra / Survey / B1',
};

export function findBhulekhPortal(stateName?: string, sublabel?: string): BhulekhPortal {
  const haystack = `${stateName ?? ''} ${sublabel ?? ''}`.toLowerCase();
  if (!haystack.trim()) return NATIONAL_BHULEKH_FALLBACK;
  return (
    BHULEKH_PORTALS.find((portal) => haystack.includes(portal.state.toLowerCase())) ??
    NATIONAL_BHULEKH_FALLBACK
  );
}
