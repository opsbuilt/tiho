# tiho

Quiet tools. Your files stay with you.

Tiho is a free browser toolbox: 20 everyday tools for PDFs, images, text and European paperwork. Everything runs on your device. No uploads, no accounts, no ads, no tracking.

**Live:** https://tiho.opsbuilt.workers.dev

## Tools

- **PDF:** JPG to PDF, merge, compress, split, PDF to JPG, rotate, sign
- **Images:** compress, resize, HEIC to JPG, convert, crop, remove photo metadata
- **Everyday:** word counter, QR codes, passwords, percentages
- **European:** VAT calculator, IBAN check, working days with public holidays (27 EU countries)

## Languages

English, Slovene, Polish and Romanian. The translations have not been proofread yet: corrections are welcome as an issue.

## Run it on your computer

Needs [Node.js](https://nodejs.org/) 26.

```
npm install
npm run dev
```

Then open http://localhost:5173.

- `npm test` runs the automated tests.
- `npm run check` builds the site and opens every page in Microsoft Edge. It fails if any page contacts another website.

## License

The code is under the [MIT license](LICENSE). The tiho name and logo are not part of that license: please use your own if you publish a copy.

Libraries and fonts have their own licenses, see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
