export type AllergenId =
  | "gluten"
  | "sut"
  | "yumurta"
  | "susam"
  | "sert_kabuklu"
  | "yerfistigi"
  | "soya"
  | "balik"
  | "kabuklu_deniz"
  | "yumusakca"
  | "sulfit"
  | "hardal"
  | "kereviz"
  | "lupen";

export type Confidence = "kesin" | "muhtemel";

export type AllergenMap = Partial<Record<AllergenId, Confidence>>;

export interface AllergenHit {
  id: AllergenId;
  confidence: Confidence;
  from: string[];
}

export const ALLERGEN_LABELS: Record<AllergenId, string> = {
  gluten: "Gluten",
  sut: "Süt",
  yumurta: "Yumurta",
  susam: "Susam",
  sert_kabuklu: "Sert Kabuklu Yemiş",
  yerfistigi: "Yer Fıstığı",
  soya: "Soya",
  balik: "Balık",
  kabuklu_deniz: "Kabuklu Deniz Ürünü",
  yumusakca: "Yumuşakça",
  sulfit: "Sülfit",
  hardal: "Hardal",
  kereviz: "Kereviz",
  lupen: "Lüpen",
};

export const ALLERGEN_ORDER: AllergenId[] = [
  "gluten",
  "sut",
  "yumurta",
  "susam",
  "sert_kabuklu",
  "yerfistigi",
  "soya",
  "balik",
  "kabuklu_deniz",
  "yumusakca",
  "sulfit",
  "hardal",
  "kereviz",
  "lupen",
];

/** Uygulamada ve e-postalarda gösterilen ortak alerjen notu */
export const ALLERGEN_DISCLAIMER =
  "Uyarılar yemekhanenin reçetesinden otomatik çıkarılır, resmî gıda etiketi değildir. Hazır ürünlerin içeriğini ve çapraz bulaşmayı kapsamaz. Ciddi alerjiniz varsa yemeden önce mutlaka yemekhaneye danışın.";

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  kesin: "kesin",
  muhtemel: "içerebilir",
};

export const INGREDIENT_ALLERGENS: Record<string, AllergenMap> = {
  UN: { gluten: "kesin" },
  "EKMEK SOMUN": { gluten: "kesin" },
  "EKMEK ROLL": { gluten: "kesin" },
  MAKARNA: { gluten: "kesin" },
  "ERİŞTE MAKARNA": { gluten: "kesin", yumurta: "muhtemel" },
  "TEL ŞEHRİYE": { gluten: "kesin" },
  "ARPA ŞEHRİYE": { gluten: "kesin" },
  İRMİK: { gluten: "kesin" },
  BULGUR: { gluten: "kesin" },
  DÖĞME: { gluten: "kesin" },
  YUFKA: { gluten: "kesin" },
  MANTI: { gluten: "kesin", yumurta: "muhtemel" },
  "TAŞ KADAYIF": { gluten: "kesin" },
  "TEL KADAYIF": { gluten: "kesin" },
  "TULUMBA TATLI": { gluten: "kesin", sut: "muhtemel", yumurta: "muhtemel" },
  ŞEKERPARE: { gluten: "kesin", sut: "muhtemel", yumurta: "muhtemel" },
  "HALKA TATLI": { gluten: "kesin", yumurta: "muhtemel" },
  "LAHMACUN PİŞİRME": { gluten: "kesin" },
  "PİLİÇ PANE": { gluten: "kesin", yumurta: "muhtemel", soya: "muhtemel" },
  "BALIK PANE": {
    balik: "kesin",
    gluten: "kesin",
    yumurta: "muhtemel",
    soya: "muhtemel",
  },
  "İÇLİ KÖFTE (3 Adet)": { gluten: "kesin" },
  "CEVİZLİ BAKLAVA": {
    gluten: "kesin",
    sert_kabuklu: "kesin",
    sut: "muhtemel",
  },
  "KARTAKUŞ TATLISI": {
    gluten: "kesin",
    sert_kabuklu: "muhtemel",
    yumurta: "muhtemel",
    sut: "muhtemel",
  },
  Kemalpaşa: { gluten: "kesin", sut: "kesin", yumurta: "muhtemel" },

  NİŞASTA: { gluten: "muhtemel" },
  "KABARTMA TOZU": { gluten: "muhtemel" },
  "PARMAK PATATES DONMUŞ": { gluten: "muhtemel" },
  HELVA: { susam: "muhtemel", gluten: "muhtemel" },

  SÜT: { sut: "kesin" },
  YOĞURT: { sut: "kesin" },
  "SÜZME YOĞURT": { sut: "kesin" },
  AYRAN: { sut: "kesin" },
  TEREYAĞ: { sut: "kesin" },
  "KAŞAR PEYNİRİ": { sut: "kesin" },
  "TAM YAĞLI BEYAZ PEYNİR": { sut: "kesin" },
  "LOR PEYNİRİ": { sut: "kesin" },
  DONDURMA: { sut: "kesin", yumurta: "muhtemel", soya: "muhtemel" },
  PUDİNG: { sut: "kesin", yumurta: "muhtemel", soya: "muhtemel" },
  "BİTKİSEL MARGARİN": { soya: "muhtemel", sut: "muhtemel" },
  "PASTALIK YAĞ": { soya: "muhtemel", sut: "muhtemel" },

  YUMURTA: { yumurta: "kesin" },

  SUSAM: { susam: "kesin" },
  "CEVİZ İÇİ": { sert_kabuklu: "kesin" },
  "ÇAM FISTIĞI": { sert_kabuklu: "kesin" },
  "HİNDİSTAN CEVİZİ": { sert_kabuklu: "muhtemel" },

  "BALIK DONMUŞ": { balik: "kesin" },

  "TAVUK BULYON": { soya: "muhtemel", kereviz: "muhtemel", gluten: "muhtemel" },
  KÖRİ: { hardal: "muhtemel", kereviz: "muhtemel" },
  ÇESNİ: {
    hardal: "muhtemel",
    kereviz: "muhtemel",
    gluten: "muhtemel",
    soya: "muhtemel",
  },

  "KURU KAYISI": { sulfit: "muhtemel" },
  "KURU ÜZÜM": { sulfit: "muhtemel" },
  "KURU İNCİR": { sulfit: "muhtemel" },
  "KUŞ ÜZÜMÜ": { sulfit: "muhtemel" },
  SİRKE: { sulfit: "muhtemel" },
  ŞALGAM: { sulfit: "muhtemel" },
  "SALATALIK TURŞUSU": { sulfit: "muhtemel" },
  "KARIŞIK TURŞU": { sulfit: "muhtemel" },
  PEKMEZ: { sulfit: "muhtemel" },

  ARMUT: {},
  "AYSBERG MARUL": {},
  "AYÇİÇEK YAĞI": {},
  "BAMYA DONMUŞ": {},
  BARBUNYA: {},
  "BEZELYE DONMUŞ": {},
  BROKOLİ: {},
  "BİBER SALÇASI": {},
  "DERE OTU": {},
  "DOLMALIK BİBER": {},
  DOMATES: {},
  "DOMATES SALÇASI": {},
  ELMA: {},
  ERİK: {},
  GÜLSUYU: {},
  HAVUÇ: {},
  "ISPANAK DONMUŞ": {},
  KABAK: {},
  "KAPYA BİBER": {},
  KARABİBER: {},
  KARNABAHAR: {},
  KARPUZ: {},
  KAVUN: {},
  KAYISI: {},
  KEKİK: {},
  "KEMER PATLICAN": {},
  "KIRMIZI LAHANA": {},
  "KIRMIZI MERCİMEK": {},
  "KIRMIZI PANCAR": {},
  "KURU FASULYE": {},
  "KURU NANE": {},
  "KURU SOĞAN": {},
  "KÜLTÜR MANTARI": {},
  KİMYON: {},
  KİRAZ: {},
  LAHANA: {},
  LİMON: {},
  "LİMON TUZU": {},
  MANDALİN: {},
  MAYDANOZ: {},
  "MISIR DONUK": {},
  MUZ: {},
  NEKTARİN: {},
  NOHUT: {},
  PATATES: {},
  "PATLICAN  (TOPAK)": {},
  PIRASA: {},
  PORTAKAL: {},
  PULBİBER: {},
  PİRİNÇ: {},
  "PİRİNÇ UNU": {},
  ROKA: {},
  SALATALIK: {},
  SARIMSAK: {},
  TARÇIN: {},
  "TAZE FASULYE DONMUŞ": {},
  "TOZ BİBER": {},
  "TOZ ŞEKER": {},
  TUZ: {},
  VANİLYA: {},
  "YENİ BAHAR": {},
  YENİDÜNYA: {},
  "YEŞİL BİBER": {},
  "YEŞİL MERCİMEK": {},
  "YEŞİL NANE": {},
  ZERDAÇAL: {},
  ZEYTİNYAĞI: {},
  ÜZÜM: {},
  "ÇARLİSTON BİBER": {},
  "ÇÖREK OTU": {},
  ŞEFTALİ: {},

  "DANA ETİ": {},
  "KOYUN ETİ(KEMİKSİZ)": {},
  "HİNDİ ETİ": {},
  "BAGET TAVUK": {},
  "TÜM TAVUK ETİ": {},
  "TAVUK ETİ(DONUK)": {},
  "KEMİKSİZ DERİSİZ BUT BONFİLE": {},
  "KEMİKSİZ DERİSİZ GÖĞÜS BONFİLE": {},
  "BUT SPESİYAL": {},
  TAŞLIK: {},
  "KUYRUK YAĞI": {},
  KAKAO: {},
};

export function normalizeIngredient(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/[.\s]+$/, "")
    .trim()
    .toLocaleUpperCase("tr-TR");
}

function buildLookup(): Map<string, AllergenMap> {
  const lookup = new Map<string, AllergenMap>();
  for (const [raw, map] of Object.entries(INGREDIENT_ALLERGENS)) {
    const key = normalizeIngredient(raw);
    const existing = lookup.get(key);
    if (existing && JSON.stringify(existing) !== JSON.stringify(map)) {
      throw new Error(
        `allergens: "${key}" için çakışan sözlük girdisi (ham anahtar: "${raw}")`
      );
    }
    lookup.set(key, map);
  }
  return lookup;
}

export const INGREDIENT_ALLERGEN_LOOKUP: ReadonlyMap<string, AllergenMap> =
  buildLookup();

export function isKnownIngredient(raw: string): boolean {
  return INGREDIENT_ALLERGEN_LOOKUP.has(normalizeIngredient(raw));
}

function normalizedSet(names: string[]): ReadonlySet<string> {
  return new Set(names.map(normalizeIngredient));
}

export const MEAT_INGREDIENTS = normalizedSet([
  "DANA ETİ",
  "KOYUN ETİ(KEMİKSİZ)",
  "HİNDİ ETİ",
  "BAGET TAVUK",
  "TÜM TAVUK ETİ",
  "TAVUK ETİ(DONUK)",
  "KEMİKSİZ DERİSİZ BUT BONFİLE",
  "KEMİKSİZ DERİSİZ GÖĞÜS BONFİLE",
  "BUT SPESİYAL",
  "TAŞLIK",
  "KUYRUK YAĞI",
  "BALIK DONMUŞ",
  "BALIK PANE",
  "TAVUK BULYON",
]);

export const ANIMAL_DERIVED_INGREDIENTS = normalizedSet([
  ...MEAT_INGREDIENTS,
  "SÜT",
  "YOĞURT",
  "SÜZME YOĞURT",
  "AYRAN",
  "TEREYAĞ",
  "KAŞAR PEYNİRİ",
  "TAM YAĞLI BEYAZ PEYNİR",
  "LOR PEYNİRİ",
  "DONDURMA",
  "PUDİNG",
  "YUMURTA",
  "Kemalpaşa",
]);

export interface MealAllergenResult {
  allergens: AllergenHit[];
  unmapped: string[];
  dietFlags: { hasMeat: boolean; hasAnimalProduct: boolean };
}

export function computeMealAllergens(
  ingredientNames: string[]
): MealAllergenResult {
  const acc = new Map<AllergenId, AllergenHit>();
  const unmapped: string[] = [];
  let hasMeat = false;
  let hasAnimalProduct = false;

  for (const raw of ingredientNames) {
    const key = normalizeIngredient(raw);
    if (!key) continue;

    if (MEAT_INGREDIENTS.has(key)) hasMeat = true;
    if (ANIMAL_DERIVED_INGREDIENTS.has(key)) hasAnimalProduct = true;

    const map = INGREDIENT_ALLERGEN_LOOKUP.get(key);

    if (map === undefined) {
      if (!unmapped.includes(key)) unmapped.push(key);
      continue;
    }

    for (const [id, conf] of Object.entries(map) as [
      AllergenId,
      Confidence,
    ][]) {
      const existing = acc.get(id);
      if (!existing) {
        acc.set(id, { id, confidence: conf, from: [key] });
      } else {
        if (conf === "kesin") existing.confidence = "kesin";
        if (!existing.from.includes(key)) existing.from.push(key);
      }
    }
  }

  const allergens = [...acc.values()].sort(
    (a, b) => ALLERGEN_ORDER.indexOf(a.id) - ALLERGEN_ORDER.indexOf(b.id)
  );

  return { allergens, unmapped, dietFlags: { hasMeat, hasAnimalProduct } };
}

export type DietPreference = "none" | "vegetarian" | "vegan";

export interface DietFlags {
  hasMeat: boolean;
  hasAnimalProduct: boolean;
}

export const DIET_CONFLICT_LABELS = {
  meat: "Et içeriyor",
  animal: "Hayvansal ürün içeriyor",
} as const;

export type DietConflict = keyof typeof DIET_CONFLICT_LABELS;

export function dietConflict(
  flags: DietFlags | undefined,
  preference: DietPreference
): DietConflict | null {
  if (!flags || preference === "none") return null;
  if (flags.hasMeat) return "meat";
  if (preference === "vegan" && flags.hasAnimalProduct) return "animal";
  return null;
}

export function filterHitsForUser(
  hits: AllergenHit[],
  selected: readonly AllergenId[],
  includeProbable: boolean
): AllergenHit[] {
  if (selected.length === 0) return [];
  const wanted = new Set(selected);
  return hits.filter(
    (hit) =>
      wanted.has(hit.id) && (includeProbable || hit.confidence === "kesin")
  );
}
