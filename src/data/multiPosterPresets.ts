import {
  MultiPosterDocument,
  MultiPosterSlot,
  TicketFields,
  TicketTemplateId,
} from '../types/ticket';
import { getTemplateById } from './templates';

export interface SlotGeometry {
  slotNumber: number; // 1 to 8
  orientation: 'horizontal' | 'vertical';
  name: string;
  description: string;
  normX: number;
  normY: number;
  normW: number;
  normH: number;
}

// EXACT 8-SLOT GEOMETRY MATCHING THE USER'S ATTACHED REFERENCE IMAGE
export const EXACT_8_SLOT_GEOMETRY: SlotGeometry[] = [
  {
    slotNumber: 1,
    orientation: 'horizontal',
    name: 'Slot 1: Top-Left Horizontal',
    description: 'Horizontal movie ticket (e.g. Green double-notched stub)',
    normX: 0.046,
    normY: 0.040,
    normW: 0.434,
    normH: 0.154,
  },
  {
    slotNumber: 2,
    orientation: 'horizontal',
    name: 'Slot 2: Top-Right Horizontal',
    description: 'Horizontal movie pass (e.g. Pink / Terracotta admission)',
    normX: 0.520,
    normY: 0.040,
    normW: 0.434,
    normH: 0.180,
  },
  {
    slotNumber: 3,
    orientation: 'horizontal',
    name: 'Slot 3: Second-Row-Left Horizontal',
    description: 'Horizontal event ticket (e.g. Light blue perforated stub)',
    normX: 0.046,
    normY: 0.224,
    normW: 0.434,
    normH: 0.156,
  },
  {
    slotNumber: 4,
    orientation: 'vertical',
    name: 'Slot 4: Right-Column Tall Vertical',
    description: 'Tall vertical cinema pass (e.g. Peach / Salmon box office)',
    normX: 0.676,
    normY: 0.252,
    normW: 0.278,
    normH: 0.392,
  },
  {
    slotNumber: 5,
    orientation: 'vertical',
    name: 'Slot 5: Third-Row-Left Vertical',
    description: 'Vertical ticket (e.g. Slate grey admission ticket)',
    normX: 0.046,
    normY: 0.410,
    normW: 0.278,
    normH: 0.332,
  },
  {
    slotNumber: 6,
    orientation: 'vertical',
    name: 'Slot 6: Third-Row-Center Vertical',
    description: 'Vertical ticket (e.g. Mauve chamfered standard seat)',
    normX: 0.358,
    normY: 0.410,
    normW: 0.278,
    normH: 0.332,
  },
  {
    slotNumber: 7,
    orientation: 'horizontal',
    name: 'Slot 7: Bottom-Left Wide Horizontal',
    description: 'Wide horizontal pass with left stub (e.g. Cyan movie entertainment)',
    normX: 0.046,
    normY: 0.772,
    normW: 0.590,
    normH: 0.180,
  },
  {
    slotNumber: 8,
    orientation: 'vertical',
    name: 'Slot 8: Bottom-Right Vertical',
    description: 'Vertical admission pass (e.g. Olive / tan feature screening)',
    normX: 0.676,
    normY: 0.676,
    normW: 0.278,
    normH: 0.276,
  },
];

export function getSlotGeometry(slotNumber: number): SlotGeometry {
  return (
    EXACT_8_SLOT_GEOMETRY.find((g) => g.slotNumber === slotNumber) ||
    EXACT_8_SLOT_GEOMETRY[0]
  );
}

// Create an empty unassigned slot (placeholder)
export function createEmptySlot(slotNumber: number): MultiPosterSlot {
  const geom = getSlotGeometry(slotNumber);
  return {
    id: `slot-${slotNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slotNumber,
    orientation: geom.orientation,
    isAssigned: false,
  };
}

// Create a populated slot with a specific template and optional fields/colors
export function createPopulatedSlot(
  slotNumber: number,
  templateId: TicketTemplateId,
  fieldOverrides?: Partial<TicketFields>,
  paletteOverrides?: { paper?: string; ink?: string; accent?: string; band?: string }
): MultiPosterSlot {
  const geom = getSlotGeometry(slotNumber);
  const tpl = getTemplateById(templateId);

  return {
    id: `slot-${slotNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slotNumber,
    orientation: geom.orientation,
    isAssigned: true,
    templateId,
    fields: {
      ...tpl.defaultFields,
      ...fieldOverrides,
    },
    style: {
      paperColor: paletteOverrides?.paper || tpl.defaultPalette.paper,
      inkColor: paletteOverrides?.ink || tpl.defaultPalette.ink,
      accentColor: paletteOverrides?.accent || tpl.defaultPalette.accent,
      bandColor: paletteOverrides?.band || tpl.defaultPalette.band,
      grainIntensity: 55,
      wearIntensity: 35,
      filter: 'none',
      filterIntensity: 75,
      softness: 14,
      showTape: Boolean(tpl.defaultShowTape),
      showShadow: true,
    },
  };
}

// Default document: 8 empty placeholder slots numbered 1 to 8, ready for the user to pick tickets
export function createEmpty8SlotDocument(): MultiPosterDocument {
  return {
    id: 'custom-8-slot-poster',
    title: 'Custom 8-Ticket Poster',
    settings: {
      layout: 'exact-8-slots',
      aspectRatio: '3:4',
      backdropColor: '#ECE8DF',
      frameStyle: 'minimal-mat',
      showFrameBorder: false,
      showSlotNumbers: true,
      filter: 'none',
      filterIntensity: 70,
      softness: 14,
      ticketScale: 98,
      spacing: 16,
    },
    slots: EXACT_8_SLOT_GEOMETRY.map((g) => createEmptySlot(g.slotNumber)),
  };
}

// Curated document matching the exact 8 tickets from reference image 1792762085681_09f71bfc.jpg
export function createSample8SlotDocument(): MultiPosterDocument {
  return {
    id: 'reference-cinema-8',
    title: 'Vintage Cinema Collage (8 Tickets)',
    settings: {
      layout: 'exact-8-slots',
      aspectRatio: '3:4',
      backdropColor: '#ECE8DF',
      frameStyle: 'minimal-mat',
      showFrameBorder: false,
      showSlotNumbers: false,
      filter: 'none',
      filterIntensity: 70,
      softness: 14,
      ticketScale: 98,
      spacing: 16,
    },
    slots: [
      // Slot 1: Top-Left Horizontal (Sage Green)
      createPopulatedSlot(
        1,
        'crimson-premiere-24',
        {
          title: 'FILM TITLE HERE',
          presenter: 'A MOTION PICTURE PRESENTATION',
          dayOfWeek: 'Friday',
          day: '15',
          month: 'OCTOBER',
          year: '1999',
          time: '8:00 PM',
          venueValue: 'SCREEN 01',
          seatValue: '20',
          price: '2.00',
          serial: '665380',
        },
        { paper: '#B0C9AA', ink: '#202E1E', accent: '#384E34', band: '#CFDEC9' }
      ),
      // Slot 2: Top-Right Horizontal (Dusty Rose / Pink)
      createPopulatedSlot(
        2,
        'crimson-premiere-24',
        {
          title: 'FILM TITLE HERE',
          presenter: 'A MOTION PICTURE PRESENTATION',
          dayOfWeek: 'Wednesday',
          day: '25',
          month: 'NOVEMBER',
          year: '2024',
          time: '7:30 PM',
          venueValue: 'MAIN HALL',
          seatValue: '15',
          price: '2.00',
          serial: '08651',
        },
        { paper: '#CFA39E', ink: '#381E21', accent: '#5E2C32', band: '#E5C4BF' }
      ),
      // Slot 3: Second-Row-Left Horizontal (Light Blue Perforated)
      createPopulatedSlot(
        3,
        'rust-tape-93',
        {
          title: 'FILM TITLE HERE',
          presenter: 'MOVIE ENTERTAINMENT',
          dayOfWeek: 'Friday',
          day: '27',
          month: 'MAY',
          year: '1977',
          time: '8:00 PM',
          venueValue: 'SCREEN 05',
          seatValue: 'D-54',
          price: '10.00',
          serial: '00967',
        },
        { paper: '#ADC0D6', ink: '#192A3A', accent: '#2B4863', band: '#D2DFED' }
      ),
      // Slot 4: Right-Column Tall Vertical (Peach / Salmon Box Office)
      createPopulatedSlot(
        4,
        'cobalt-frame-80',
        {
          title: 'FILM TITLE HERE',
          presenter: 'BOX OFFICE CO.',
          dayOfWeek: 'FRIDAY EVE',
          day: '08',
          month: 'JULY',
          year: '2006',
          time: '4:00 PM',
          venueValue: 'MAIN THEATRE',
          seatValue: '10',
          price: '$4.00',
          serial: '2612759',
        },
        { paper: '#D89E7A', ink: '#3D1C0F', accent: '#6E2E16', band: '#EDBFA4' }
      ),
      // Slot 5: Third-Row-Left Vertical (Slate Grey Admission Ticket)
      createPopulatedSlot(
        5,
        'golden-classic-77',
        {
          title: 'FILM TITLE HERE',
          presenter: 'A FEATURE SCREENING',
          dayOfWeek: 'SUNDAY',
          day: '15',
          month: 'MAY',
          year: '1977',
          time: '7:00 PM',
          venueValue: 'SCR 4',
          rowValue: '26',
          seatValue: '11',
          price: '7.00',
          serial: '7517',
        },
        { paper: '#ADB0B2', ink: '#222527', accent: '#3F4448', band: '#C8CBCE' }
      ),
      // Slot 6: Third-Row-Center Vertical (Mauve Chamfered Standard Seat)
      createPopulatedSlot(
        6,
        'olive-chamfer-79',
        {
          title: 'FILM TITLE HERE',
          presenter: 'STANDARD SEAT 2.00',
          dayOfWeek: 'FRI',
          day: '25',
          month: 'MAY',
          year: '1977',
          time: '8:00 PM',
          venueValue: '4',
          rowValue: 'J',
          seatValue: '13',
          price: '2.00',
          serial: '4J13',
        },
        { paper: '#BE99A9', ink: '#2E1925', accent: '#50293F', band: '#D8BDCA' }
      ),
      // Slot 7: Bottom-Left Wide Horizontal (Cyan Movie Stub with Perforated Left Strip)
      createPopulatedSlot(
        7,
        'rust-tape-93',
        {
          title: 'FILM TITLE HERE',
          presenter: 'A MOTION PICTURE PRESENTATION',
          dayOfWeek: 'FRIDAY',
          day: '18',
          month: 'OCT',
          year: '1996',
          time: '8:00 PM',
          venueValue: 'BOX OFFICE',
          seatValue: '25',
          price: '2.50',
          serial: '804031',
        },
        { paper: '#9EC2CA', ink: '#122E35', accent: '#214D57', band: '#C2DCE2' }
      ),
      // Slot 8: Bottom-Right Vertical (Tan / Light Kraft Feature Screening)
      createPopulatedSlot(
        8,
        'kraft-manila-08',
        {
          title: 'FILM TITLE HERE',
          presenter: 'A FEATURE SCREENING',
          dayOfWeek: 'FRIDAY',
          day: '14',
          month: 'NOV',
          year: '1998',
          time: '9:00 PM',
          venueValue: 'SINGLE TICKET',
          seatValue: 'GEN. ADM.',
          price: '2.50',
          serial: '52410',
        },
        { paper: '#C9BE9E', ink: '#2F2A1C', accent: '#4E452F', band: '#DFD8C2' }
      ),
    ],
  };
}

// Curated Victorian Golden Era Cinema poster showcasing all new Movie & Concert reference designs
export function createGoldenEra8SlotDocument(): MultiPosterDocument {
  return {
    id: 'golden-era-cinema-8',
    title: 'Golden Era Cinema Collage (Victorian)',
    settings: {
      layout: 'exact-8-slots',
      aspectRatio: '3:4',
      backdropColor: '#ECE4D2',
      frameStyle: 'victorian-banner',
      showFrameBorder: true,
      showSlotNumbers: false,
      bannerTopTitle: 'THE',
      bannerMessage: 'THE GOLDEN ERA OF CINEMA',
      bannerSubtext: 'A CELEBRATION OF MOVIE MAGIC • 1975–1985',
      bottomName: 'CLASSIC TICKET COLLECTION',
      bottomSubtext: 'A NOSTALGIC TRIBUTE TO THE SILVER SCREEN',
      filter: 'vintage',
      filterIntensity: 55,
      softness: 16,
      ticketScale: 98,
      spacing: 16,
    },
    slots: [
      createPopulatedSlot(1, 'movie-indie-71'),
      createPopulatedSlot(2, 'movie-matinee-38'),
      createPopulatedSlot(3, 'concert-folk-68'),
      createPopulatedSlot(4, 'movie-silent-27'),
      createPopulatedSlot(5, 'movie-midnight-88'),
      createPopulatedSlot(6, 'concert-jazz-59'),
      createPopulatedSlot(7, 'movie-noir-52'),
      createPopulatedSlot(8, 'concert-backstage-94'),
    ],
  };
}

// Curated collection for quick selection
export const CURATED_MULTI_POSTERS: MultiPosterDocument[] = [
  createEmpty8SlotDocument(),
  createGoldenEra8SlotDocument(),
  createSample8SlotDocument(),
];

