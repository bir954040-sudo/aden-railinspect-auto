export interface ToleranceStandard {
  parameter: string;
  standard: string;
  irpwmRef: string;
  checkNote: string;
}

export const IRPWM_TOLERANCES: ToleranceStandard[] = [
  { parameter: 'BG Straight Track Gauge', standard: '1676 mm (-3 mm to +6 mm)', irpwmRef: 'IRPWM Ch. III', checkNote: 'Check at 3-4 spots/km & all welds/points' },
  { parameter: 'LWR / 160 kmph Ballast Shoulder', standard: '500 mm wide × 150 mm heap', irpwmRef: 'IRPWM Ch. VI', checkNote: 'Outer edge of curve & LWR (straight: 350 mm)' },
  { parameter: 'P&C Switch Toe Housing', standard: '0 mm (5 mm feeler test fails)', irpwmRef: 'IRPWM Para 237', checkNote: 'Zero gap between tongue & stock rail' },
  { parameter: 'P&C Check Rail Clearance', standard: '41 mm to 45 mm', irpwmRef: 'IRPWM Para 237', checkNote: 'Adjust liner immediately if outside limit' },
  { parameter: 'CMS Crossing Vertical Wear', standard: 'Max 10 mm (recond. at 8 mm)', irpwmRef: 'IRPWM Ch. II', checkNote: 'Check nose & wing rail wear' },
  { parameter: 'LC Gate Check Rail Clearance', standard: '51 mm to 57 mm', irpwmRef: 'IRPWM Ch. IX', checkNote: 'Clear mud/gravel; W/L board at 600 m' },
  { parameter: 'Bridge Guard Rail Clearance', standard: '250 mm ± 50 mm', irpwmRef: 'IRBM / IRPWM', checkNote: 'Check hook bolts, channel sleepers, waterway' },
  { parameter: 'P.Way Material Stacking (SOD)', standard: 'Min 1905 mm from inner rail', irpwmRef: 'BG SOD', checkNote: 'Stack rails/sleepers clear of running track' },
  { parameter: 'OMS-2000 Peak Threshold', standard: '> 0.15g / > 0.20g (130-160 kmph)', irpwmRef: 'TMS / OMS', checkNote: 'Note exact OHE mast for vertical/lateral peak' },
  { parameter: 'Trolley Permit & Crew', standard: 'T/1518 + min 4-5 Trolleymen', irpwmRef: 'IRPWM Para 113', checkNote: '2 Red/2 Green flags, 10 detonators, banner flag' },
  { parameter: 'Gang Site Protection', standard: 'Banner flag + detonators 600/1200 m', irpwmRef: 'G&SR Ch. XV', checkNote: 'Flagman posted with valid competency' },
  { parameter: 'Night Footplate Window', standard: '00:00 – 04:00 hrs (best practice)', irpwmRef: 'IRPWM Para 111', checkNote: 'Note issued <24 hrs; compliance in 07 days' },
];

export const FOOTPLATE_CAB_CHECKLIST = [
  { id: 'torch', label: 'Tricolor Torch / Hand Signal Lamp', cat: 'Crew Safety' },
  { id: 'detonators', label: '10 Detonators (valid date & tin box)', cat: 'Crew Safety' },
  { id: 'flags', label: 'Red & Green Hand Flags available', cat: 'Crew Safety' },
  { id: 'headlight', label: 'Twin-Beam Headlight (250-300 m focus)', cat: 'Loco Cab' },
  { id: 'flasher', label: 'Flasher, Marker, Cab & Corridor Lights', cat: 'Loco Cab' },
  { id: 'wiper', label: 'Wiper working properly', cat: 'Loco Cab' },
  { id: 'fire', label: '04 Fire Extinguishers (valid refilling date)', cat: 'Loco Cab' },
  { id: 'wedges', label: '04 Wooden Wedges (retro-reflective)', cat: 'Loco Cab' },
  { id: 'spm', label: 'Speedometer / SPM working', cat: 'Loco Cab' },
  { id: 'brakefeel', label: 'Brake Feel Test at 40 → 5-10 kmph', cat: 'Driving' },
  { id: 'callout', label: 'LP/ALP Signal & T/409 Call-out', cat: 'Driving' },
  { id: 'whistle', label: 'Whistling at W/L, curves & stations', cat: 'Driving' },
  { id: 'vhf', label: 'VHF proper use & Mobile in bag (silent)', cat: 'Discipline' },
  { id: 'sm_panel', label: 'SM/Panel Room NVT, 60 Detonators & VTO OK', cat: 'Station Surprise' },
  { id: 'relay', label: 'Relay Room Opening Register & Fire Alarm OK', cat: 'Station Surprise' },
];

export const ROB_FOB_CORRIDOR = [
  { id: 'ROB-01', type: 'ROB', km: '1527.60', name: 'Maa Anandmayee Marg / Okhla ROB', section: 'OKA-TKD' },
  { id: 'ROB-02', type: 'ROB', km: '1523.90', name: 'Mehrauli-Badarpur (MB Road) ROB', section: 'TKD Yard' },
  { id: 'ROB-03', type: 'ROB', km: '1517.80', name: 'NHPC / Badkhal Chowk ROB', section: 'FDB North' },
  { id: 'ROB-04', type: 'ROB', km: '1515.40', name: 'Old Faridabad Railway Road ROB', section: 'FDB South' },
  { id: 'ROB-05', type: 'ROB', km: '1511.80', name: 'Neelam-Bata Chowk ROB', section: 'FDN North' },
  { id: 'ROB-06', type: 'ROB', km: '1507.40', name: 'Mujesar / Sohna Road ROB (Ballabgarh)', section: 'BVH North' },
  { id: 'ROB-07', type: 'ROB', km: '1491.50', name: 'KGP Expressway ROB', section: 'AST-PWL' },
  { id: 'FOB-01', type: 'FOB', km: '1528.50', name: 'Okhla Station FOB (All Platforms)', section: 'OKA' },
  { id: 'FOB-02', type: 'FOB', km: '1523.40', name: 'Tuglakabad Main Station & Yard FOB', section: 'TKD' },
  { id: 'FOB-03', type: 'FOB', km: '1516.10', name: 'Faridabad North & South FOB (2 Nos)', section: 'FDB' },
  { id: 'FOB-04', type: 'FOB', km: '1511.10', name: 'Faridabad New Town FOB', section: 'FDN' },
  { id: 'FOB-05', type: 'FOB', km: '1506.50', name: 'Ballabgarh Station & Metro Link FOB', section: 'BVH' },
  { id: 'FOB-06', type: 'FOB', km: '1496.90', name: 'Asaoti Station FOB', section: 'AST' },
  { id: 'FOB-07', type: 'FOB', km: '1484.50', name: 'Palwal Station Main FOB', section: 'PWL' },
];
