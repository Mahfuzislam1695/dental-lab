/** Restoration type → brand/material choices. */
export const RESTORATION_BRANDS: Record<string, string[]> = {
  "All ceramic": [
    "IPS e.max",
    "ZceramFC+",
    "Amber (480 MPA)",
    "Emax (430 MPA)",
    "eZet Zirconia (1100MPA)",
    "eZet Solid Zirconia (1300MPA)",
    "ZHTesthetic",
    "DigiTemps Nanoceramic",
    "Zceram",
    "Zir-Zceram",
    "BruxZir",
    "IZir-BruxZir",
    "ZIRCONIA LAYERED",
    "FULL CONTOUR ZIRCONIA",
    "EMAX®",
    "Others/Comments/Notes (textbox)",
  ],
  "Porcelain/zirconia fused to metal": [
    "Yellow 72%",
    "White precious",
    "Semi precious",
    "Sintered Cr/Co meta",
    "Others- Textboxl",
    "Metal Zirconia",
    "Metal Zirconia Porcelain layered",
    "Others/Comments/Notes (textbox)",
  ],
  "All metal": [
    "75% yellow gold",
    "58% gold color",
    "40%",
    "2% bronze color",
    "Sintered Cr/Co metal silver color",
    "Titanium",
    "HIGH NOBLE(YELLOW)",
    "HIGH NOBLE(WHITE)",
    "SEMI-PRECIOUS",
    "NON-PRECIOUS",
    "TYPE III",
    "TYPE IV",
    "Others/Comments/Notes (textbox)",
  ],
  "Other material type": [
    "Post and Core",
    "DigiTemps PMMA",
    "Noblecap",
    "DigiTemps Telio CAD",
    "Others/Comments/Notes (textbox)",
    "PMMA",
    "STUDY WAX-UP",
  ],
};

export const RESTORATION_TYPES = Object.keys(RESTORATION_BRANDS);

/** Occlusion group → contact choices. */
export const OCCLUSION_CONTACTS: Record<string, string[]> = {
  "Centric contact": ["FOIL RELIEF(# of Foils (number input))", "POSITIVE CONTACT", "CUSP FOSSA"],
  "Lateral excursion": ["CUSPID GUIDANCE", "GROUP FUNCTION"],
  "If space needed": [
    "TRIM OPPOSING AND IDENTIFY",
    "REDUCTION COPING*",
    "METAL area(BUCCAL CUSP)",
    "METAL area(LINGUAL CUSP)",
    "METAL area(ISLAND)",
  ],
};

export const OCCLUSION_TYPES = Object.keys(OCCLUSION_CONTACTS);
