import { posterUrl } from './artwork';
// Count from RAMS 0.3.2-rams-v2, public/components.json.
// Original poster order and descriptions from RAMS Theme Preview.
export const editionContent = {
  "componentFamilies": 151,
  "variants": 268,
  "posters": [
    {
      "src": posterUrl('brand-poster-03.svg'),
      "alt": "PabloZarate brand poster with structured typographic identity.",
      "width": 595.28,
      "height": 841.89
    },
    {
      "src": posterUrl('earthday-tierraviva-04.svg'),
      "alt": "Tierra viva — Earth Day poster, variant 04. PabloZarate.com.",
      "width": 841.89,
      "height": 1190.55
    },
    {
      "src": posterUrl('brand-poster-01.svg'),
      "alt": "PabloZarate brand poster, Buenos Aires, New York, Dublin, Belfast, London.",
      "width": 595.28,
      "height": 841.89
    },
    {
      "src": posterUrl('brand-poster-05.svg'),
      "alt": "PabloZarate brand poster with compact identity composition.",
      "width": 595.28,
      "height": 841.89
    },
    {
      "src": posterUrl('earthday-tierraviva-01.svg'),
      "alt": "Tierra viva — Earth Day poster, variant 01. PabloZarate.com.",
      "width": 841.89,
      "height": 1190.55
    },
    {
      "src": posterUrl('brand-poster-02.svg'),
      "alt": "PabloZarate brand poster with geometric field and city signature.",
      "width": 595.28,
      "height": 841.89
    },
    {
      "src": posterUrl('brand-poster-04.svg'),
      "alt": "PabloZarate brand poster with editorial text field and orange accent.",
      "width": 595.28,
      "height": 841.89
    }
  ]
} as const;
