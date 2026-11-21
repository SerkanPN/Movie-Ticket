export type TicketTemplateId =
  | 'golden-classic-77'
  | 'crimson-premiere-24'
  | 'ochre-stub-14'
  | 'rust-tape-93'
  | 'kraft-manila-08'
  | 'magenta-cut-08'
  | 'olive-chamfer-79'
  | 'rose-voucher-24'
  | 'cobalt-frame-80'
  | 'kraft-notch-99'
  | 'travel-lisbon-11'
  | 'travel-mexico-07'
  | 'travel-lax-24'
  | 'travel-bangkok-21'
  | 'travel-amsterdam-23'
  | 'travel-melbourne-16'
  | 'travel-stockholm-24'
  | 'travel-tokyo-08'
  | 'travel-jfk-16'
  | 'travel-london-04'
  | 'travel-singapore-24'
  | 'travel-hawaii-23';

export type EventCategory = 'movie' | 'concert' | 'theater' | 'festival' | 'travel';

export type TemplateGroup = 'ticket' | 'travel';

export type TicketOrientation = 'vertical' | 'horizontal';

export type PosterAspectRatio = 'ticket-only' | '3:4' | '4:5' | '1:1' | '16:10';

export interface TicketPalette {
  id: string;
  name: string;
  paper: string;
  ink: string;
  accent: string;
  band: string;
}

export interface TicketFields {
  category: EventCategory;
  title: string;
  presenter: string;
  headerTag: string;
  subTag: string;
  ticketType: string;
  dayOfWeek: string;
  day: string;
  month: string;
  year: string;
  time: string;
  doorsNote: string;
  venueLabel: string;
  venueValue: string;
  rowLabel: string;
  rowValue: string;
  seatLabel: string;
  seatValue: string;
  price: string;
  serial: string;
  stampCode: string;
  footerNote: string;
  issuer: string;
}

export type TicketFilterId =
  | 'none'
  | 'retro'
  | 'vintage'
  | 'bw'
  | 'sepia'
  | 'atmospheric'
  | 'lomo';

export interface TicketStyle {
  paperColor: string;
  inkColor: string;
  accentColor: string;
  bandColor: string;
  grainIntensity: number; // 0 to 100
  wearIntensity: number; // 0 to 100
  filter: TicketFilterId;
  filterIntensity: number; // 0 to 100
  softness: number; // 0 to 100
  showTape: boolean;
  showShadow: boolean;
}

export interface PosterSettings {
  aspectRatio: PosterAspectRatio;
  backdropColor: string;
  showFrameBorder: boolean;
  showCaption: boolean;
  captionTitle: string;
  captionMeta: string;
  ticketScale: number; // 60 to 100
}

export interface TicketDocument {
  templateId: TicketTemplateId;
  fields: TicketFields;
  style: TicketStyle;
  poster: PosterSettings;
}

export interface TemplateDefinition {
  id: TicketTemplateId;
  group: TemplateGroup;
  name: string;
  era: string;
  orientation: TicketOrientation;
  width: number;
  height: number;
  description: string;
  defaultPalette: TicketPalette;
  defaultFields: TicketFields;
  defaultShowTape?: boolean;
}

export interface SavedDesign {
  id: string;
  createdAt: number;
  name: string;
  document: TicketDocument;
}
