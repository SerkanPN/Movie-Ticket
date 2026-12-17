export type TicketTemplateId =
  // Movie Tickets (20)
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
  | 'movie-noir-52'
  | 'movie-drivein-64'
  | 'movie-imax-99'
  | 'movie-indie-71'
  | 'movie-matinee-38'
  | 'movie-silent-27'
  | 'movie-scifi-82'
  | 'movie-festival-95'
  | 'movie-palace-35'
  | 'movie-midnight-88'
  // Concert Tickets (20)
  | 'concert-arena-79'
  | 'concert-jazz-59'
  | 'concert-vinyl-73'
  | 'concert-punk-81'
  | 'concert-symphony-66'
  | 'concert-backstage-94'
  | 'concert-folk-68'
  | 'concert-disco-77'
  | 'concert-opera-29'
  | 'concert-metal-86'
  | 'concert-soul-71'
  | 'concert-electronic-98'
  | 'concert-reggae-76'
  | 'concert-blues-62'
  | 'concert-indie-04'
  | 'concert-acoustic-12'
  | 'concert-amphitheater-89'
  | 'concert-rooftop-23'
  | 'concert-tour-91'
  | 'concert-encore-74'
  // Travel Luggage Tags (20)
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
  | 'travel-hawaii-23'
  | 'travel-paris-19'
  | 'travel-reykjavik-22'
  | 'travel-kyoto-14'
  | 'travel-cairo-09'
  | 'travel-zurich-18'
  | 'travel-rio-25'
  | 'travel-istanbul-12'
  | 'travel-marrakech-17'
  // Flight Tickets & Boarding Passes (20)
  | 'flight-panam-68'
  | 'flight-concorde-76'
  | 'flight-firstclass-84'
  | 'flight-airmail-54'
  | 'flight-alpine-72'
  | 'flight-tokyo-89'
  | 'flight-seaplane-61'
  | 'flight-redeye-93'
  | 'flight-imperial-58'
  | 'flight-polar-65'
  | 'flight-hopper-74'
  | 'flight-charter-81'
  | 'flight-transatlantic-63'
  | 'flight-riviera-79'
  | 'flight-nordic-91'
  | 'flight-express-87'
  | 'flight-courier-55'
  | 'flight-coastal-70'
  | 'flight-skyline-96'
  | 'flight-horizon-24'
  // Special Events (20)
  | 'special-babyshower-cloud'
  | 'special-babyshower-linen'
  | 'special-gender-reveal'
  | 'special-bridal-lace'
  | 'special-bridal-tea'
  | 'special-bachelorette-disco'
  | 'special-bachelorette-palm'
  | 'special-bachelor-bourbon'
  | 'special-bachelor-vegas'
  | 'special-wedding-heirloom'
  | 'special-engagement-deco'
  | 'special-anniversary-jubilee'
  | 'special-birthday-confetti'
  | 'special-birthday-velvet'
  | 'special-graduation-honors'
  | 'special-nye-midnight'
  | 'special-housewarming-key'
  | 'special-brunch-botanical'
  | 'special-farewell-voyage'
  | 'special-retirement-gold';

export type EventCategory =
  | 'movie'
  | 'concert'
  | 'flight'
  | 'travel'
  | 'special'
  | 'theater'
  | 'festival';

export type TemplateGroup = 'movie' | 'concert' | 'flight' | 'travel' | 'special';

export type TicketOrientation = 'vertical' | 'horizontal';

export type PosterAspectRatio = 'ticket-only' | '3:4' | '4:5' | '1:1' | '16:10';

export type RichShapeKind =
  | 'serrated-side'
  | 'serrated-corner-notch'
  | 'serrated-four-notch'
  | 'corner-notch'
  | 'four-notch'
  | 'stub-cut'
  | 'chamfer'
  | 'scallop-corner'
  | 'arch-top'
  | 'luggage-tag'
  | 'boarding-stub'
  | 'stepped-deco'
  | 'ribbon-notch'
  | 'clean-card';

export type RichLayoutKind =
  | 'cinema-inverted-kraft'
  | 'cinema-four-notch-slab'
  | 'cinema-palace-guilloche'
  | 'cinema-victorian-showcase'
  | 'cinema-marquee'
  | 'cinema-dual-stub'
  | 'cinema-editorial'
  | 'concert-fair-star'
  | 'concert-metro-chamfer'
  | 'concert-rock-grid'
  | 'concert-backstage-laminate'
  | 'concert-backstage'
  | 'concert-vinyl-stub'
  | 'concert-festival-pass'
  | 'concert-jazz-deco'
  | 'flight-boarding-main'
  | 'flight-airmail-retro'
  | 'flight-jet-manifest'
  | 'special-invitation-frame'
  | 'special-party-pass'
  | 'special-minimal-foil'
  | 'travel-baggage-classic';

export type RichMotifKind =
  | 'film-reel'
  | 'clapper'
  | 'projector'
  | 'curtain-arch'
  | 'vinyl-disc'
  | 'soundwave'
  | 'mic-stand'
  | 'guitar-pick'
  | 'spotlight'
  | 'jet-plane'
  | 'wings-crest'
  | 'compass-rose'
  | 'airmail-stripes'
  | 'globe-grid'
  | 'baby-carriage'
  | 'confetti-stars'
  | 'diamond-ring'
  | 'champagne-coupes'
  | 'floral-wreath'
  | 'disco-ball'
  | 'playing-cards'
  | 'grad-cap'
  | 'key-crest'
  | 'wax-seal'
  | 'luggage-eyelet'
  | 'barcode-badge'
  | 'none';

export type RichFontMood = 'archivo' | 'oswald' | 'serif' | 'typewriter' | 'script';

export interface RichDesignSpec {
  shape: RichShapeKind;
  layout: RichLayoutKind;
  motif: RichMotifKind;
  fontMood: RichFontMood;
  borderStyle: 'double' | 'hairline' | 'dashed' | 'deco-corners' | 'stripes' | 'band-header' | 'clean';
  hasPerfStub?: boolean;
  hasBarcode?: boolean;
  hasStamp?: boolean;
  hasEyelet?: boolean;
}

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
  orientation?: TicketOrientation;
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
  designSpec?: RichDesignSpec;
}

export type MultiPosterLayout = 'exact-8-slots' | 'retro-cinema-8';

export interface MultiPosterSlot {
  id: string;
  slotNumber: number; // 1 to 8
  orientation: 'horizontal' | 'vertical';
  isAssigned: boolean;
  templateId?: TicketTemplateId;
  fields?: TicketFields;
  style?: TicketStyle;
}

export type MultiPosterCaptionStyle = 'none' | 'bottom-labels' | 'bottom-title' | 'top-header';
export type MultiPosterFrameStyle = 'minimal-mat' | 'victorian-banner' | 'gallery-border';

export interface MultiPosterSettings {
  layout: MultiPosterLayout;
  aspectRatio: PosterAspectRatio;
  backdropColor: string;
  frameStyle: MultiPosterFrameStyle;
  showFrameBorder: boolean;
  showSlotNumbers: boolean;
  captionStyle?: MultiPosterCaptionStyle;
  bannerTopTitle?: string;
  bannerMessage?: string;
  bannerSubtext?: string;
  bottomName?: string;
  bottomSubtext?: string;
  headerTitle?: string;
  headerSubtitle?: string;
  footerNote?: string;
  filter: TicketFilterId;
  filterIntensity: number;
  softness: number;
  ticketScale: number;
  spacing: number;
}

export interface MultiPosterDocument {
  id: string;
  title: string;
  settings: MultiPosterSettings;
  slots: MultiPosterSlot[];
}

export interface SavedDesign {
  id: string;
  createdAt: number;
  name: string;
  type?: 'single' | 'multi';
  document: TicketDocument;
  multiDocument?: MultiPosterDocument;
}
