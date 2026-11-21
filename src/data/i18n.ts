import { UILanguage } from '../types/ticket';

export const UI_COPY: Record<
  UILanguage,
  {
    navStudio: string;
    navTemplates: string;
    navSaved: string;
    exportPng: string;
    exporting: string;
    saveToArchive: string;
    savedToast: string;
    copiedToast: string;
    copyImage: string;
    resetTemplate: string;
    applyCategoryPreset: string;
    catMovie: string;
    catConcert: string;
    catTheater: string;
    catFestival: string;
    tabContent: string;
    tabDateSeat: string;
    tabStyle: string;
    tabPoster: string;
    eventCategory: string;
    mainTitle: string;
    headerTag: string;
    presenter: string;
    subTag: string;
    ticketType: string;
    footerNote: string;
    issuer: string;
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
    archivalPalettes: string;
    paperColor: string;
    inkColor: string;
    accentColor: string;
    bandColor: string;
    paperGrain: string;
    edgeWear: string;
    filterSection: string;
    filterIntensity: string;
    inkSoftness: string;
    showTape: string;
    showShadow: string;
    outputRatio: string;
    ticketOnly: string;
    ratio34: string;
    ratio45: string;
    ratio11: string;
    ratio1610: string;
    posterBackdrop: string;
    ticketScale: string;
    showFrameBorder: string;
    showCaption: string;
    captionTitle: string;
    captionMeta: string;
    templatesHeading: string;
    templatesSub: string;
    filterAll: string;
    filterVertical: string;
    filterHorizontal: string;
    useTemplate: string;
    activeTemplate: string;
    savedHeading: string;
    savedSub: string;
    emptySavedTitle: string;
    emptySavedDesc: string;
    backToStudio: string;
    loadDesign: string;
    deleteDesign: string;
    downloadDesign: string;
    quickSwitchTemplate: string;
    printDesign: string;
  }
> = {
  tr: {
    navStudio: 'Stüdyo',
    navTemplates: 'Şablonlar',
    navSaved: 'Koleksiyon',
    exportPng: 'PNG İndir',
    exporting: 'Hazırlanıyor...',
    saveToArchive: 'Kaydet',
    savedToast: 'Koleksiyona kaydedildi',
    copiedToast: 'Görsel panoya kopyalandı',
    copyImage: 'Kopyala',
    resetTemplate: 'Sıfırla',
    applyCategoryPreset: 'Örnek Doldur',
    catMovie: 'Sinema',
    catConcert: 'Konser',
    catTheater: 'Tiyatro',
    catFestival: 'Festival',
    tabContent: 'İçerik',
    tabDateSeat: 'Tarih & Koltuk',
    tabStyle: 'Kağıt & Filtre',
    tabPoster: 'Poster',
    eventCategory: 'Etkinlik Türü',
    mainTitle: 'Ana Başlık (Film / Sanatçı)',
    headerTag: 'Üst Sunum Başlığı',
    presenter: 'Sunan / Organizatör',
    subTag: 'Alt Etiket / Vurgu',
    ticketType: 'Bilet Türü',
    footerNote: 'Alt Koşul / Not',
    issuer: 'Bilet Kurumu / Koçan Notu',
    dayOfWeek: 'Gün Adı',
    day: 'Gün No',
    month: 'Ay',
    year: 'Yıl',
    time: 'Saat',
    doorsNote: 'Kapı Açılış / Ek Saat',
    venueLabel: 'Salon / Sahne Etiketi',
    venueValue: 'No / Değer',
    rowLabel: 'Sıra Etiketi',
    rowValue: 'Sıra',
    seatLabel: 'Koltuk Etiketi',
    seatValue: 'Koltuk',
    price: 'Fiyat',
    serial: 'Seri Numarası',
    stampCode: 'Damga Kodu',
    archivalPalettes: 'Arşiv Kağıt Paletleri',
    paperColor: 'Kağıt Rengi',
    inkColor: 'Mürekkep',
    accentColor: 'Vurgu Rengi',
    bandColor: 'Şerit / Kutu',
    paperGrain: 'Kağıt Dokusu (Grain)',
    edgeWear: 'Yıpranma & Eskitme',
    filterSection: 'Analog & Atmosferik Filtreler',
    filterIntensity: 'Filtre Yoğunluğu',
    inkSoftness: 'Yumuşaklık & Mürekkep Dağılması',
    showTape: 'Arşiv Bandı Ekle',
    showShadow: 'Gölge Efekti',
    outputRatio: 'Poster Oranı & Modu',
    ticketOnly: 'Sadece Bilet (Şeffaf)',
    ratio34: '3:4 Dikey Poster',
    ratio45: '4:5 Sosyal Poster',
    ratio11: '1:1 Kare Poster',
    ratio1610: '16:10 Yatay Poster',
    posterBackdrop: 'Arka Fon Kağıdı',
    ticketScale: 'Bilet Boyutu',
    showFrameBorder: 'İnce Çerçeve Çizgisi',
    showCaption: 'Alt Poster Yazısı',
    captionTitle: 'Poster Alt Başlığı',
    captionMeta: 'Poster Alt Açıklama',
    templatesHeading: 'Vintage Bilet Şablonları',
    templatesSub: 'Dönem tipografisi, perfore kesimler ve dokulu kağıt stilleri arasından bir şablon seçip özelleştirin.',
    filterAll: 'Tümü',
    filterVertical: 'Dikey',
    filterHorizontal: 'Yatay',
    useTemplate: 'Şablonu Seç',
    activeTemplate: 'Seçili Şablon',
    savedHeading: 'Kayıtlı Poster Arşivi',
    savedSub: 'Özelleştirdiğiniz bilet posterlerini buradan tekrar düzenleyebilir veya yüksek çözünürlüklü indirebilirsiniz.',
    emptySavedTitle: 'Henüz kayıtlı poster yok',
    emptySavedDesc: 'Stüdyoda bir bilet tasarlayın ve arşivinizde saklamak için Kaydet butonuna tıklayın.',
    backToStudio: 'Stüdyoya Dön',
    loadDesign: 'Düzenle',
    deleteDesign: 'Sil',
    downloadDesign: 'İndir',
    quickSwitchTemplate: 'Şablonlar',
    printDesign: 'Yazdır',
  },
  en: {
    navStudio: 'Studio',
    navTemplates: 'Templates',
    navSaved: 'Collection',
    exportPng: 'Export PNG',
    exporting: 'Exporting...',
    saveToArchive: 'Save',
    savedToast: 'Saved to collection',
    copiedToast: 'Copied image to clipboard',
    copyImage: 'Copy',
    resetTemplate: 'Reset',
    applyCategoryPreset: 'Fill Sample',
    catMovie: 'Movie',
    catConcert: 'Concert',
    catTheater: 'Theater',
    catFestival: 'Festival',
    tabContent: 'Content',
    tabDateSeat: 'Date & Seat',
    tabStyle: 'Style & Filter',
    tabPoster: 'Poster',
    eventCategory: 'Event Category',
    mainTitle: 'Main Title (Film / Artist)',
    headerTag: 'Header Presentation',
    presenter: 'Presenter / Organizer',
    subTag: 'Secondary Tag',
    ticketType: 'Ticket Type',
    footerNote: 'Footer Terms',
    issuer: 'Issuer / Stub Note',
    dayOfWeek: 'Day of Week',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    time: 'Showtime',
    doorsNote: 'Doors / Secondary Time',
    venueLabel: 'Screen / Stage Label',
    venueValue: 'Value',
    rowLabel: 'Row Label',
    rowValue: 'Row',
    seatLabel: 'Seat Label',
    seatValue: 'Seat',
    price: 'Price',
    serial: 'Serial Number',
    stampCode: 'Stamp Code',
    archivalPalettes: 'Archival Paper Palettes',
    paperColor: 'Paper Stock',
    inkColor: 'Ink Color',
    accentColor: 'Accent Ink',
    bandColor: 'Band / Box',
    paperGrain: 'Paper Grain',
    edgeWear: 'Edge Wear & Distress',
    filterSection: 'Analog & Atmospheric Filters',
    filterIntensity: 'Filter Intensity',
    inkSoftness: 'Analog Softness & Ink Bleed',
    showTape: 'Add Archival Tape',
    showShadow: 'Cast Drop Shadow',
    outputRatio: 'Poster Aspect Ratio',
    ticketOnly: 'Ticket Cutout (PNG)',
    ratio34: '3:4 Vertical Poster',
    ratio45: '4:5 Portrait Poster',
    ratio11: '1:1 Square Poster',
    ratio1610: '16:10 Landscape',
    posterBackdrop: 'Mat Paper Backdrop',
    ticketScale: 'Ticket Scale',
    showFrameBorder: 'Hairline Frame Border',
    showCaption: 'Exhibition Caption',
    captionTitle: 'Caption Title',
    captionMeta: 'Caption Metadata',
    templatesHeading: 'Vintage Ticket Templates',
    templatesSub: 'Select an authentic die-cut ticket layout and customize every typographic detail.',
    filterAll: 'All',
    filterVertical: 'Vertical',
    filterHorizontal: 'Horizontal',
    useTemplate: 'Use Template',
    activeTemplate: 'Active',
    savedHeading: 'Saved Poster Archive',
    savedSub: 'Re-open your customized ticket posters in the studio or download print-ready PNGs.',
    emptySavedTitle: 'No saved posters yet',
    emptySavedDesc: 'Customize a ticket in the studio and click Save to keep it in your local archive.',
    backToStudio: 'Back to Studio',
    loadDesign: 'Open',
    deleteDesign: 'Delete',
    downloadDesign: 'Download',
    quickSwitchTemplate: 'Templates',
    printDesign: 'Print',
  },
};
