# arab-places

Reads the names of Arab cities and governorates the way people type them, in Arabic or in Latin letters, and gives back one spelling with the governorate and the country. No dependency, for the browser and Node.

```
القاهره                             Cairo, Cairo, Egypt
kahira                              Cairo, Cairo, Egypt
ma3adi                              Maadi, Cairo, Egypt
12 شارع التحرير الدقي الجيزة        Dokki, Giza, Egypt
jedda                               Jeddah, Makkah, Saudi Arabia
طرابلس                              Tripoli, Libya, and offers Tripoli, Lebanon
```

Try it on a whole column, or download the lists as Excel files: https://arabybot.com/tools/arab-cities

## Use

```js
const { Places } = require('./src/arab-places.js');
const places = new Places(require('./data/arab-places.json'));

const r = places.read('ma3adi');        // a name or a whole address line
r.how;                                  // "same", "near" (a slip of a letter or two) or "none"
r.place.en;                             // "Maadi"
r.place.ar;                             // "المعادي"
r.place.governorate;                    // "EG-C", an ISO 3166-2 code
places.governorates['EG-C'].en;         // "Cairo"
r.others;                               // other places the same text could mean

places.read('طرابلس', 'LB').place.en;   // only Lebanon: "Tripoli"
places.of('EG', 'EG-GZ');               // the towns of one governorate
```

In a page, load `src/arab-places.js` with a script tag and use `ArabPlaces.Places`.

## What is in the data

`data/arab-places.json` (97 KB over the wire): 22 countries, 354 governorates, regions and wilayas, 2,561 towns and the best-known districts of Cairo, Giza, Alexandria and Kuwait. Every place has an Arabic and an English name, many have a French one, and towns have their coordinates and GeoNames number.

- Governorates carry their ISO 3166-2 codes. Algeria's wilayas 59 to 69 are numbered in the order of the law published in its official gazette on 5 April 2026.
- The population figures only decide which of two places of the same name comes first. They are of different years and are not meant to be published.
- A country is a filter, not a guess: pass it when you know where your customers are.

## Sources and licence

The code is under the MIT licence. Names and coordinates come from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with names of governorates from Wikidata (CC0), and were corrected and completed by hand. Keep the credit to GeoNames when you publish the data.

## Tests

`node test/run.js` reads the spellings in `test/spellings.txt` and checks that every place finds itself in both scripts.

Made by [ArabyBot](https://arabybot.com/), the WhatsApp Business platform for Arabic shops.
