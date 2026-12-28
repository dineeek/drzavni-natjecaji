# Chrome Web Store listing

Copy each block into the field with the same name in the
[developer dashboard](https://chrome.google.com/webstore/devconsole).

## Status

| | |
|-|-|
| Item ID | `ecgpbbgkegbikflfbhamkdcehnkbgnhf` |
| Version 1.0.0 | submitted on December 28, 2026, waiting for review |
| After approval | Google publishes it without another click |

The store page of an item in review redirects to an address with `empty-title`
in it. Once the page opens under its real name, the extension is live.

## After the first approval

1. In `README.md`, leave only the store link in the Install section.
2. In the [v1.0.0 release](https://github.com/dineeek/drzavni-natjecaji/releases/tag/v1.0.0),
   replace the "waiting for review" sentence with the store link.
3. Update the status table above.

If Google rejects the item, the reason is in the dashboard and in the email to
the publisher. Fix it, raise the version and upload a new zip.

## Next version

1. Build and zip it as described in the README under Release.
2. In the dashboard, open the item, then Package, and upload the new zip.
3. Compare the listing with this file and replace the images that changed.
4. Submit it for review. People keep the old version until Google approves the new
   one.

A new permission needs its own explanation under Privacy practices. Chrome can
also switch the extension off until people accept a permission with a warning, so
make a new one optional, as `notifications` is.

## Store listing

- **Language:** Croatian first, then add English
- **Category:** Tools
- **Store icon:** `public/icons/icon128.png`
- **Homepage URL:** `https://github.com/dineeek/drzavni-natjecaji`
- **Support URL:** `https://github.com/dineeek/drzavni-natjecaji/issues`

The title and the summary come from the extension itself.

### Description, Croatian

```text
Natječaji za državnu službu izlaze uglavnom petkom, često više od sto odjednom, a prijava traje 15 dana. Ovo proširenje prati ih umjesto Vas.

Upišite posao, mjesto i stručnu spremu. Natječaji koji Vam odgovaraju uvijek su na vrhu, a broj na ikoni pokazuje koliko ih je. Crven je kad ima novih.

Što dobivate:
• bruto plaću u eurima uz svaki natječaj
• pretragu koja razumije riječi: „informatika” pronalazi i „Informatički savjetnik”
• spremljene natječaje, koji ostaju vidljivi i kad se natječaj zatvori ili obustavi
• obavijest o novim natječajima za Vas te podsjetnik tri dana prije roka i zadnji dan, ako to uključite
• svijetli i tamni izgled, hrvatski i engleski jezik

Podaci dolaze sa stranice selekcija.gov.hr. Prijava se i dalje podnosi ondje.

Plaća je procjena: službeni koeficijent puta službena osnovica, a za vježbenike 90 % tog iznosa. Dodatak za staž nije uračunat.

Proširenje ne prikuplja podatke o Vama i nema oglasa.

Ovo je neslužbeno proširenje. Nije povezano s ministarstvom koje vodi stranicu selekcija.gov.hr.
```

### Description, English

```text
Croatian civil service jobs come out mostly on Fridays, often more than a hundred at once, and each one takes applications for 15 days. This extension checks them for you.

Enter a job, a place and an education level. The jobs that fit are always on top, and the number on the icon shows how many there are. It is red when there are new ones.

What you get:
• gross pay in euros next to each job
• a search that understands Croatian word forms: "informatika" also finds "Informatički savjetnik"
• saved jobs, which stay visible after a job is closed or cancelled
• a notification about new jobs for you, and a reminder three days before the deadline and on the last day, if you switch them on
• light and dark theme, in Croatian and English

The data comes from selekcija.gov.hr. You still apply there.

The pay is an estimate: the official coefficient times the official base, and 90% of that for trainees. The seniority bonus is not included.

The extension collects no data about you and has no ads.

This is an unofficial extension. It has no connection to the ministry that runs selekcija.gov.hr.
```

### Images

| Field | File | Size |
|-|-|-|
| Screenshot 1 | `assets/store/1-za-vas.png` | 1280x800 |
| Screenshot 2 | `assets/store/2-placa.png` | 1280x800 |
| Screenshot 3 | `assets/store/3-rokovi.png` | 1280x800 |
| Screenshot 4 | `assets/store/4-ikona.png` | 1280x800 |
| Screenshot 5 | `assets/store/5-rijeci.png` | 1280x800 |
| Small promo tile | `assets/store/promo-small.png` | 440x280 |
| Marquee promo tile | `assets/store/promo-marquee.png` | 1400x560 |

## Privacy practices

**Single purpose**

```text
Shows open Croatian civil service jobs from selekcija.gov.hr and highlights the ones that match the job, place and education level the user sets.
```

**storage**

```text
Keeps the user's settings and saved jobs, and the last downloaded job list so that the popup opens without waiting.
```

**alarms**

```text
Runs the check for new jobs every three hours.
```

**notifications**

```text
Optional. Requested only when the user switches on notifications in the settings. Used to tell the user about new matching jobs and about deadlines of saved jobs.
```

**Host permission `https://selekcija.gov.hr/*`**

```text
Downloads the public list of open jobs and their public details. The extension reads no other site and does not change any page.
```

- **Remote code:** No, I am not using remote code
- **Data usage:** leave each data type unchecked, then confirm the three
  statements
- **Privacy policy URL:**
  `https://github.com/dineeek/drzavni-natjecaji/blob/main/PRIVACY_POLICY.md`

## Distribution

- **Payments:** Free of charge
- **Visibility:** Public
- **Distribution:** All regions
