// National public holidays of the 27 EU countries (days off by law, whole country).
// Own data, written from each country's holiday law. Not included: regional holidays
// (Germany, Spain, Austria...), one-off bridge days decreed each year, company days off.
//
// CHECKED: 2026-12-22 for 2027, against the European Medicines Agency's list of member-state holidays
// (EMA/167500/2026), Spain's BOE-A-2026-21254 and Hungary's Act LXXII of 2026. Re-check every January (new laws).
// Known temporary rules: Slovakia 8 May and 15 September are not days off in 2026 only.
//
// Rule format: [when, name, options]
//   when: 'MM-DD' fixed date
//         { easter: n }     n days after Western Easter Sunday (Good Friday = -2)
//         { orthodox: n }   n days after Orthodox Easter Sunday
//         { nth: [month, weekday, n] }       n-th weekday of a month (n = -1: last). weekday 0 = Sunday
//         { onOrAfter: [month, day, weekday] } first weekday on or after a date (Midsummer...)
//         { custom: 'name' }  special rules in holiday-rules.js
//   options: from / to (years, inclusive), except: [years], partial: true (official, but not a day off
//            for everyone), substitute: true (if it falls on a weekend, the next working day is off)

export const CHECKED = '2026-12-22';

const EASTER = (n) => ({ easter: n });
const ORTHODOX = (n) => ({ orthodox: n });

export const HOLIDAYS = {
  AT: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(1), 'Easter Monday'], ['05-01', 'National Holiday'],
    [EASTER(39), 'Ascension Day'], [EASTER(50), 'Whit Monday'], [EASTER(60), 'Corpus Christi'], ['08-15', 'Assumption Day'],
    ['10-26', 'National Day'], ['11-01', "All Saints' Day"], ['12-08', 'Immaculate Conception'], ['12-25', 'Christmas Day'],
    ['12-26', "St Stephen's Day"],
  ],
  BE: [
    ['01-01', "New Year's Day"], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'], [EASTER(39), 'Ascension Day'],
    [EASTER(50), 'Whit Monday'], ['07-21', 'National Day'], ['08-15', 'Assumption Day'], ['11-01', "All Saints' Day"],
    ['11-11', 'Armistice Day'], ['12-25', 'Christmas Day'],
  ],
  BG: [
    ['01-01', "New Year's Day", { substitute: true }], ['03-03', 'Liberation Day', { substitute: true }],
    [ORTHODOX(-2), 'Good Friday'], [ORTHODOX(-1), 'Holy Saturday'], [ORTHODOX(0), 'Easter Sunday'], [ORTHODOX(1), 'Easter Monday'],
    ['05-01', 'Labour Day', { substitute: true }], ['05-06', "St George's Day", { substitute: true }],
    ['05-24', 'Education and Culture Day', { substitute: true }], ['09-06', 'Unification Day', { substitute: true }],
    ['09-22', 'Independence Day', { substitute: true }], ['12-24', 'Christmas Eve', { substitute: true }],
    ['12-25', 'Christmas Day', { substitute: true }], ['12-26', 'Christmas (second day)', { substitute: true }],
  ],
  HR: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(0), 'Easter Sunday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'Labour Day'], ['05-30', 'Statehood Day'], [EASTER(60), 'Corpus Christi'], ['06-22', 'Anti-Fascist Struggle Day'],
    ['08-05', 'Victory and Homeland Thanksgiving Day'], ['08-15', 'Assumption Day'], ['11-01', "All Saints' Day"],
    ['11-18', 'Remembrance Day'], ['12-25', 'Christmas Day'], ['12-26', "St Stephen's Day"],
  ],
  CY: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [ORTHODOX(-48), 'Green Monday'], ['03-25', 'Greek Independence Day'],
    ['04-01', 'Cyprus National Day'], ['05-01', 'Labour Day'], [ORTHODOX(-2), 'Good Friday'], [ORTHODOX(1), 'Easter Monday'],
    [ORTHODOX(2), 'Easter Tuesday', { partial: true }], [ORTHODOX(50), 'Whit Monday (Kataklysmos)'], ['08-15', 'Assumption Day'],
    ['10-01', 'Independence Day'], ['10-28', 'Ochi Day'], ['12-24', 'Christmas Eve', { partial: true }], ['12-25', 'Christmas Day'],
    ['12-26', 'Boxing Day'],
  ],
  CZ: [
    ['01-01', "New Year's Day"], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'],
    ['05-08', 'Liberation Day'], ['07-05', 'Saints Cyril and Methodius Day'], ['07-06', 'Jan Hus Day'], ['09-28', 'Statehood Day'],
    ['10-28', 'Independent Czechoslovak State Day'], ['11-17', 'Struggle for Freedom and Democracy Day'], ['12-24', 'Christmas Eve'],
    ['12-25', 'Christmas Day'], ['12-26', "St Stephen's Day"],
  ],
  DK: [
    ['01-01', "New Year's Day"], [EASTER(-3), 'Maundy Thursday'], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'],
    [{ easter: 26 }, 'General Prayer Day', { to: 2023 }], [EASTER(39), 'Ascension Day'], [EASTER(50), 'Whit Monday'],
    ['06-05', 'Constitution Day', { partial: true }], ['12-24', 'Christmas Eve', { partial: true }], ['12-25', 'Christmas Day'],
    ['12-26', 'Second Day of Christmas'], ['12-31', "New Year's Eve", { partial: true }],
  ],
  EE: [
    ['01-01', "New Year's Day"], ['02-24', 'Independence Day'], [EASTER(-2), 'Good Friday'], [EASTER(0), 'Easter Sunday'],
    ['05-01', 'Spring Day'], [EASTER(49), 'Pentecost'], ['06-23', 'Victory Day'], ['06-24', 'Midsummer Day'],
    ['08-20', 'Restoration of Independence Day'], ['12-24', 'Christmas Eve'], ['12-25', 'Christmas Day'], ['12-26', 'Boxing Day'],
  ],
  FI: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'May Day'], [EASTER(39), 'Ascension Day'], [{ onOrAfter: [6, 19, 5] }, 'Midsummer Eve'],
    [{ onOrAfter: [6, 20, 6] }, 'Midsummer Day'], [{ onOrAfter: [10, 31, 6] }, "All Saints' Day"], ['12-06', 'Independence Day'],
    ['12-24', 'Christmas Eve'], ['12-25', 'Christmas Day'], ['12-26', "St Stephen's Day"],
  ],
  FR: [
    ['01-01', "New Year's Day"], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'], ['05-08', 'Victory in Europe Day'],
    [EASTER(39), 'Ascension Day'], [EASTER(50), 'Whit Monday', { partial: true }], ['07-14', 'Bastille Day'],
    ['08-15', 'Assumption Day'], ['11-01', "All Saints' Day"], ['11-11', 'Armistice Day'], ['12-25', 'Christmas Day'],
  ],
  DE: [
    ['01-01', "New Year's Day"], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'],
    [EASTER(39), 'Ascension Day'], [EASTER(50), 'Whit Monday'], ['10-03', 'German Unity Day'], ['12-25', 'Christmas Day'],
    ['12-26', 'Second Day of Christmas'],
  ],
  GR: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [ORTHODOX(-48), 'Clean Monday'], ['03-25', 'Independence Day'],
    [ORTHODOX(-2), 'Good Friday'], [ORTHODOX(1), 'Easter Monday'], ['05-01', 'Labour Day'], [ORTHODOX(50), 'Whit Monday'],
    ['08-15', 'Assumption Day'], ['10-28', 'Ochi Day'], ['12-25', 'Christmas Day'], ['12-26', 'Synaxis of the Mother of God'],
  ],
  HU: [
    ['01-01', "New Year's Day"], ['03-15', 'National Day'], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'Labour Day'], [EASTER(50), 'Whit Monday'], ['08-20', "St Stephen's Day"], ['10-23', 'National Day'],
    ['11-01', "All Saints' Day"], ['12-24', 'Christmas Eve', { from: 2026 }], ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'],
  ],
  IE: [
    ['01-01', "New Year's Day"], [{ custom: 'stBrigid' }, "St Brigid's Day", { from: 2023 }], ['03-17', "St Patrick's Day"],
    [EASTER(1), 'Easter Monday'], [{ nth: [5, 1, 1] }, 'May Bank Holiday'], [{ nth: [6, 1, 1] }, 'June Bank Holiday'],
    [{ nth: [8, 1, 1] }, 'August Bank Holiday'], [{ nth: [10, 1, -1] }, 'October Bank Holiday'], ['12-25', 'Christmas Day'],
    ['12-26', "St Stephen's Day"],
  ],
  IT: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(1), 'Easter Monday'], ['04-25', 'Liberation Day'],
    ['05-01', 'Labour Day'], ['06-02', 'Republic Day'], ['08-15', 'Assumption Day'], ['10-04', 'St Francis of Assisi', { from: 2026 }],
    ['11-01', "All Saints' Day"], ['12-08', 'Immaculate Conception'], ['12-25', 'Christmas Day'], ['12-26', "St Stephen's Day"],
  ],
  LV: [
    ['01-01', "New Year's Day"], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'],
    ['05-04', 'Restoration of Independence Day', { substitute: true }], ['06-23', 'Midsummer Eve (Līgo)'],
    ['06-24', 'Midsummer Day (Jāņi)'], ['11-18', 'Proclamation Day', { substitute: true }], ['12-24', 'Christmas Eve'],
    ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'], ['12-31', "New Year's Eve"],
  ],
  LT: [
    ['01-01', "New Year's Day"], ['02-16', 'Restoration of the State Day'], ['03-11', 'Restoration of Independence Day'],
    [EASTER(0), 'Easter Sunday'], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'], ['06-24', 'Midsummer Day'],
    ['07-06', 'Statehood Day'], ['08-15', 'Assumption Day'], ['11-01', "All Saints' Day"], ['11-02', "All Souls' Day"],
    ['12-24', 'Christmas Eve'], ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'],
  ],
  LU: [
    ['01-01', "New Year's Day"], [EASTER(1), 'Easter Monday'], ['05-01', 'Labour Day'], ['05-09', 'Europe Day', { from: 2019 }],
    [EASTER(39), 'Ascension Day'], [EASTER(50), 'Whit Monday'], ['06-23', 'National Day'], ['08-15', 'Assumption Day'],
    ['11-01', "All Saints' Day"], ['12-25', 'Christmas Day'], ['12-26', "St Stephen's Day"],
  ],
  MT: [
    ['01-01', "New Year's Day"], ['02-10', "St Paul's Shipwreck"], ['03-19', "St Joseph's Day"], ['03-31', 'Freedom Day'],
    [EASTER(-2), 'Good Friday'], ['05-01', "Workers' Day"], ['06-07', 'Sette Giugno'], ['06-29', 'St Peter and St Paul'],
    ['08-15', 'Assumption Day'], ['09-08', 'Victory Day'], ['09-21', 'Independence Day'], ['12-08', 'Immaculate Conception'],
    ['12-13', 'Republic Day'], ['12-25', 'Christmas Day'],
  ],
  NL: [
    ['01-01', "New Year's Day"], [EASTER(-2), 'Good Friday', { partial: true }], [EASTER(1), 'Easter Monday'],
    [{ custom: 'kingsDay' }, "King's Day"], ['05-05', 'Liberation Day', { partial: true }], [EASTER(39), 'Ascension Day'],
    [EASTER(50), 'Whit Monday'], ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'],
  ],
  PL: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(0), 'Easter Sunday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'Labour Day'], ['05-03', 'Constitution Day'], [EASTER(49), 'Pentecost'], [EASTER(60), 'Corpus Christi'],
    ['08-15', 'Assumption Day'], ['11-01', "All Saints' Day"], ['11-11', 'Independence Day'],
    ['12-24', 'Christmas Eve', { from: 2025 }], ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'],
  ],
  PT: [
    ['01-01', "New Year's Day"], [EASTER(-2), 'Good Friday'], [EASTER(0), 'Easter Sunday'], ['04-25', 'Freedom Day'],
    ['05-01', 'Labour Day'], [EASTER(60), 'Corpus Christi'], ['06-10', 'Portugal Day'], ['08-15', 'Assumption Day'],
    ['10-05', 'Republic Day'], ['11-01', "All Saints' Day"], ['12-01', 'Restoration of Independence'],
    ['12-08', 'Immaculate Conception'], ['12-25', 'Christmas Day'],
  ],
  RO: [
    ['01-01', "New Year's Day"], ['01-02', "New Year's Day (second day)"], ['01-06', 'Epiphany', { from: 2024 }],
    ['01-07', 'St John the Baptist', { from: 2024 }], ['01-24', 'Union Day'], [ORTHODOX(-2), 'Good Friday'],
    [ORTHODOX(0), 'Easter Sunday'], [ORTHODOX(1), 'Easter Monday'], ['05-01', 'Labour Day'], ['06-01', "Children's Day"],
    [ORTHODOX(49), 'Pentecost'], [ORTHODOX(50), 'Whit Monday'], ['08-15', 'Assumption Day'], ['11-30', "St Andrew's Day"],
    ['12-01', 'National Day'], ['12-25', 'Christmas Day'], ['12-26', 'Second Day of Christmas'],
  ],
  SK: [
    ['01-01', 'Republic Day'], ['01-06', 'Epiphany'], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'Labour Day'], ['05-08', 'Victory over Fascism Day', { except: [2026] }], ['07-05', 'Saints Cyril and Methodius Day'],
    ['08-29', 'Slovak National Uprising Day'], ['09-01', 'Constitution Day', { to: 2023 }],
    ['09-15', 'Our Lady of Sorrows', { except: [2026] }], ['11-01', "All Saints' Day"],
    ['11-17', 'Struggle for Freedom and Democracy Day', { to: 2024 }], ['12-24', 'Christmas Eve'], ['12-25', 'Christmas Day'],
    ['12-26', "St Stephen's Day"],
  ],
  SI: [
    ['01-01', "New Year's Day"], ['01-02', "New Year's Day (second day)"], ['02-08', 'Prešeren Day'], [EASTER(0), 'Easter Sunday'],
    [EASTER(1), 'Easter Monday'], ['04-27', 'Day of Uprising Against Occupation'], ['05-01', 'Labour Day'],
    ['05-02', 'Labour Day (second day)'], [EASTER(49), 'Pentecost'], ['06-25', 'Statehood Day'], ['08-15', 'Assumption Day'],
    ['10-31', 'Reformation Day'], ['11-01', 'Remembrance Day'], ['12-25', 'Christmas Day'],
    ['12-26', 'Independence and Unity Day'],
  ],
  ES: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(-2), 'Good Friday'], ['05-01', 'Labour Day'],
    ['08-15', 'Assumption Day'], ['10-12', 'National Day'], ['11-01', "All Saints' Day"], ['12-06', 'Constitution Day'],
    ['12-08', 'Immaculate Conception'], ['12-25', 'Christmas Day'],
  ],
  SE: [
    ['01-01', "New Year's Day"], ['01-06', 'Epiphany'], [EASTER(-2), 'Good Friday'], [EASTER(1), 'Easter Monday'],
    ['05-01', 'May Day'], [EASTER(39), 'Ascension Day'], ['06-06', 'National Day'], [{ onOrAfter: [6, 19, 5] }, 'Midsummer Eve'],
    [{ onOrAfter: [6, 20, 6] }, 'Midsummer Day'], [{ onOrAfter: [10, 31, 6] }, "All Saints' Day"], ['12-24', 'Christmas Eve'],
    ['12-25', 'Christmas Day'], ['12-26', 'Boxing Day'], ['12-31', "New Year's Eve"],
  ],
};
