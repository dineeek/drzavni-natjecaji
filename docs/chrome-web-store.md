# Chrome Web Store listing

Copy each block into the field with the same name in the
[developer dashboard](https://chrome.google.com/webstore/devconsole).

## Status

| | |
|-|-|
| Item ID | `ecgpbbgkegbikflfbhamkdcehnkbgnhf` |
| Version 1.0.0 | submitted on December 28, 2026, live since December 29, 2026 |
| Version 1.1.0 | ready to upload, not submitted yet |
| After approval | Google publishes it without another click |

The store page of an item in review redirects to an address with `empty-title`
in it. Once the page opens under its real name, the extension is live.

If Google rejects the item, the reason is in the dashboard and in the email to
the publisher. Fix it, raise the version and upload a new zip.

## Next version

1. Build and zip it as described in the README under Release.
2. In the dashboard, open the item, then Package, and upload the new zip.
3. Compare the listing with this file and replace the images that changed.
4. Submit it for review. People keep the old version until Google approves the new
   one.

For 1.1.0:

- Replace both descriptions, all screenshots except number 4, and the marquee
  tile. Screenshot 5 has a new file.
- Replace the single purpose and the texts for `storage`, `alarms`,
  `notifications` and the host permission.
- The title now says more than the name. The store reads it from the package.
- Set the homepage URL and the official URL to `https://dineeek.dev`, as on HEP bez
  struje. The store page of 1.0.0 shows no website.
- There is no new permission, so Chrome updates people without asking them.

A new permission needs its own explanation under Privacy practices. Chrome can
also switch the extension off until people accept a permission with a warning, so
make a new one optional, as `notifications` is.

## Store listing

- **Language:** Croatian first, then add English
- **Category:** Tools
- **Store icon:** `public/icons/icon128.png`
- **Homepage URL:** `https://dineeek.dev`, from 1.1.0 on
- **Support URL:** `https://github.com/dineeek/drzavni-natjecaji/issues`

The title and the summary come from the extension itself.

### Description, Croatian

```text
Natječaji za državnu službu izlaze uglavnom petkom, često više od sto odjednom, a prijava traje 15 dana. Ovo ih proširenje prati umjesto Vas.

Odaberite stručnu spremu, struku i mjesto. Natječaji koji Vam odgovaraju uvijek su na vrhu, a broj na ikoni pokazuje koliko ih je. Crven je kad ima novih.

Što dobivate:
• natječaje za Vašu struku: „Pravo” pronalazi i radno mjesto koje se zove samo „Viši savjetnik”
• bruto plaću u eurima i odjel uz svaki natječaj
• pretragu kojoj ne treba točan oblik riječi: „informatika” pronalazi i „Informatički savjetnik”
• spremljene natječaje, uz koje i nakon roka vidite službenu fazu natječaja: testiranje, intervjui, rješenje ili obustava
• obavijesti, ako ih uključite: novi natječaji za Vas, a za spremljene podsjetnik tri dana prije roka, dan prije i zadnji dan te početak testiranja i intervjua, rješenje ili obustava. Stižu dok je Chrome otvoren.
• interne oglase, ako ih uključite, za službenike zaposlene na neodređeno u državnoj službi, javnim službama, gradovima, općinama i županijama
• svijetli i tamni izgled, hrvatski i engleski jezik

Podaci dolaze sa stranice selekcija.gov.hr. Prijava se i dalje podnosi ondje, a poziv na testiranje stiže u Vaš korisnički pretinac u sustavu e-Građani. Proširenje ne vidi Vašu prijavu.

Prikazuju se natječaji ministarstava, sudova, državnih odvjetništava, Porezne uprave, Državnog inspektorata i drugih državnih tijela. Škole, bolnice, gradovi i općine svoje natječaje objavljuju drugdje, pa ih ovdje nema.

Plaća je procjena: službeni koeficijent puta službena osnovica, a za vježbenike 90 % tog iznosa. Dodatak za staž nije uračunat.

Proširenje ne prikuplja podatke o Vama i nema oglasa.

Ovo je neslužbeno proširenje. Nije povezano s ministarstvom koje vodi stranicu selekcija.gov.hr.
```

### Description, English

```text
Croatian civil service jobs come out mostly on Fridays, often more than a hundred at once, and each one takes applications for 15 days. This extension checks them for you.

Choose an education level, a field of study and a place. The jobs that fit are always on top, and the number on the icon shows how many there are. It is red when there are new ones.

What you get:
• jobs for your field of study: "Pravo" (law) also finds a job whose title says only "Viši savjetnik" (senior adviser)
• gross pay in euros and the department next to each job
• a search that doesn't need the exact word form: "informatika" (IT) also finds "Informatički savjetnik" (IT adviser)
• saved jobs that show the official stage of the competition after the deadline: testing, interviews, a decision or a cancellation
• notifications, if you switch them on: new jobs for you, and for saved jobs a reminder three days before the deadline, the day before and on the last day, the start of testing and interviews, a decision or a cancellation. They arrive while Chrome is open.
• internal vacancies, if you switch them on, for permanent officials of the state and public services, cities, municipalities and counties
• light and dark theme, in Croatian and English

The data comes from selekcija.gov.hr. You still apply there, and the invitation to testing arrives in your mailbox on e-Građani, the state's online portal. The extension does not see your application.

The list covers ministries, courts, state attorney's offices, the Tax Administration, the State Inspectorate and other state bodies. Schools, hospitals, cities and municipalities publish their jobs elsewhere, so they are not here.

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
| Screenshot 5 | `assets/store/5-struka.png` | 1280x800 |
| Small promo tile | `assets/store/promo-small.png` | 440x280 |
| Marquee promo tile | `assets/store/promo-marquee.png` | 1400x560 |

## Privacy practices

**Single purpose**

```text
Shows open Croatian civil service jobs from selekcija.gov.hr and highlights the ones that match the education level, field of study, place and keyword the user sets.
```

**storage**

```text
Keeps the user's settings and saved jobs, the official stage of the saved jobs, and the last downloaded job list so that the popup opens without waiting.
```

**alarms**

```text
Runs the check for new jobs every three hours, and once a day the check for the official stage of saved jobs.
```

**notifications**

```text
Optional. Requested only when the user switches on notifications in the settings. Used to tell the user about new matching jobs, and about deadlines, testing, interviews, decisions and cancellations of saved jobs.
```

**Host permission `https://selekcija.gov.hr/*`**

```text
Downloads the public list of jobs, their stage and their public details. The extension reads no other site and does not change any page.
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
