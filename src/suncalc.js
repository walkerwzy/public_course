// @ts-check
'use strict';
/*
 (c) 2011-2015, Vladimir Agafonkin
 SunCalc is a JavaScript library for calculating sun/moon position and light phases.
 https://github.com/mourner/suncalc

 Reworked and enhanced by Robert Gester
 Additional Copyright (c) 2022 Robert Gester
 https://github.com/hypnos3/suncalc3
*/

// shortcuts for easier to read formulas
const sin = Math.sin;
const cos = Math.cos;
const tan = Math.tan;
const asin = Math.asin;
const atan = Math.atan2;
const acos = Math.acos;
const rad = Math.PI / 180;
const degr = 180 / Math.PI;

// date/time constants and conversions
const dayMs = 86400000; // 1000 * 60 * 60 * 24;
const J1970 = 2440587.5;
const J2000 = 2451545;

/**
 * convert date from Julian calendar
 * @param {number} j    -    day number in Julian calendar to convert
 * @return {number} result date as timestamp
 */
function fromJulianDay(j) {
    return (j - J1970) * dayMs;
}

/**
 * get number of days for a dateValue since 2000
 * @param {number} dateValue date as timestamp to get days
 * @return {number} count of days
 */
function toDays(dateValue) {
    return dateValue / dayMs + J1970 - J2000;
}

// general calculations for position

const e = rad * 23.4397; // obliquity of the Earth

/**
 * get right ascension
 * @param {number} l
 * @param {number} b
 * @returns {number}
 */
function rightAscension(l, b) {
    return atan(sin(l) * cos(e) - tan(b) * sin(e), cos(l));
}

/**
 * get declination
 * @param {number} l
 * @param {number} b
 * @returns {number}
 */
function declination(l, b) {
    return asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l));
}

/**
 * get azimuth
 * @param {number} H - siderealTime
 * @param {number} phi - PI constant
 * @param {number} dec - The declination of the sun
 * @returns {number} azimuth in rad
 */
function azimuthCalc(H, phi, dec) {
    return atan(sin(H), cos(H) * sin(phi) - tan(dec) * cos(phi)) + Math.PI;
}

/**
 * get altitude
 * @param {number} H - siderealTime
 * @param {number} phi - PI constant
 * @param {number} dec - The declination of the sun
 * @returns {number}
 */
function altitudeCalc(H, phi, dec) {
    return asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(H));
}

/**
 * side real time
 * @param {number} d
 * @param {number} lw
 * @returns {number}
 */
function siderealTime(d, lw) {
    return rad * (280.16 + 360.9856235 * d) - lw;
}

/**
 * get astro refraction
 * @param {number} h
 * @returns {number}
 */
function astroRefraction(h) {
    if (h < 0) {
    // the following formula works for positive altitudes only.
        h = 0;
    } // if h = -0.08901179 a div/0 would occur.

    // formula 16.4 of "Astronomical Algorithms" 2nd edition by Jean Meeus (Willmann-Bell, Richmond) 1998.
    // 1.02 / tan(h + 10.26 / (h + 5.10)) h in degrees, result in arc minutes -> converted to rad:
    return 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179));
}

// general sun calculations
/**
 * get solar mean anomaly
 * @param {number} d
 * @returns {number}
 */
function solarMeanAnomaly(d) {
    return rad * (357.5291 + 0.98560028 * d);
}

/**
 * ecliptic longitude
 * @param {number} M
 * @returns {number}
 */
function eclipticLongitude(M) {
    const C = rad * (1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M));
    // equation of center
    const P = rad * 102.9372; // perihelion of the Earth
    return M + C + P + Math.PI;
}

/**
 * sun coordinates
 * @param {number} d days in Julian calendar
 * @returns {Object}
 */
function sunCoords(d) {
    const M = solarMeanAnomaly(d);
    const L = eclipticLongitude(M);

    return {
        dec: declination(L, 0),
        ra: rightAscension(L, 0)
    };
}

/**
 * calculates sun position for a given date and latitude/longitude
 * @param {number|Date} dateValue Date object or timestamp for calculating sun-position
 * @param {number} lat latitude for calculating sun-position
 * @param {number} lng longitude for calculating sun-position
 * @return {Object} result object of sun-position
 */
export function getPosition(dateValue, lat, lng) {
    if (isNaN(lat)) {
        throw new Error('latitude missing');
    }
    if (isNaN(lng)) {
        throw new Error('longitude missing');
    }
    if (dateValue instanceof Date) {
        dateValue = dateValue.valueOf();
    }
    const lw = rad * -lng;
    const phi = rad * lat;
    const d = toDays(dateValue);
    const c = sunCoords(d);
    const H = siderealTime(d, lw) - c.ra;
    const azimuth = azimuthCalc(H, phi, c.dec);
    const altitude = altitudeCalc(H, phi, c.dec);

    return {
        azimuth,
        altitude,
        zenith: (90 * Math.PI) / 180 - altitude,
        azimuthDegrees: degr * azimuth,
        altitudeDegrees: degr * altitude,
        zenithDegrees: 90 - degr * altitude,
        declination: c.dec
    };
}

/** sun times configuration
 * @type {Array.<Object>}
 */
export const times = [
    { angle: 6, riseName: 'goldenHourDawnEnd', setName: 'goldenHourDuskStart' },
    { angle: -0.3, riseName: 'sunriseEnd', setName: 'sunsetStart' },
    { angle: -0.833, riseName: 'sunriseStart', setName: 'sunsetEnd' },
    { angle: -1, riseName: 'goldenHourDawnStart', setName: 'goldenHourDuskEnd' },
    { angle: -4, riseName: 'blueHourDawnEnd', setName: 'blueHourDuskStart' },
    { angle: -6, riseName: 'civilDawn', setName: 'civilDusk' },
    { angle: -8, riseName: 'blueHourDawnStart', setName: 'blueHourDuskEnd' },
    { angle: -12, riseName: 'nauticalDawn', setName: 'nauticalDusk' },
    { angle: -15, riseName: 'amateurDawn', setName: 'amateurDusk' },
    { angle: -18, riseName: 'astronomicalDawn', setName: 'astronomicalDusk' }
];

const sunTimes = times;

/**
 * calculates sun times for a given date and latitude/longitude
 * @param {number|Date} dateValue Date object or timestamp for calculating sun-times
 * @param {number} lat latitude for calculating sun-times
 * @param {number} lng longitude for calculating sun-times
 * @return {Object} result object of sunTime
 */
export function getSunTimes(dateValue, lat, lng) {
    if (isNaN(lat)) {
        throw new Error('latitude missing');
    }
    if (isNaN(lng)) {
        throw new Error('longitude missing');
    }
    const t = new Date(dateValue);
    t.setHours(12, 0, 0, 0);

    const lw = rad * -lng;
    const phi = rad * lat;
    const dh = (-2.076 * Math.sqrt(0)) / 60;
    const d = toDays(t.valueOf());

    const n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
    const ds = 0.0009 + (0 + lw) / (2 * Math.PI) + n;
    const M = solarMeanAnomaly(ds);
    const L = eclipticLongitude(M);
    const dec = declination(L, 0);

    const Jnoon = 2451545 + ds + 0.0053 * sin(M) - 0.0069 * sin(2 * L);
    const noonVal = fromJulianDay(Jnoon);
    const nadirVal = fromJulianDay(Jnoon + 0.5);

    const result = {
        solarNoon: {
            value: new Date(noonVal),
            ts: noonVal,
            name: 'solarNoon',
            julian: Jnoon,
            valid: !isNaN(Jnoon),
            pos: sunTimes.length
        },
        nadir: {
            value: new Date(nadirVal),
            ts: nadirVal,
            name: 'nadir',
            julian: Jnoon + 0.5,
            valid: !isNaN(Jnoon),
            pos: sunTimes.length * 2 + 1
        }
    };

    for (let i = 0, len = sunTimes.length; i < len; i += 1) {
        const time = sunTimes[i];
        const sa = time.angle;
        const h0 = (sa + dh) * rad;

        let w = acos((sin(h0) - sin(phi) * sin(dec)) / (cos(phi) * cos(dec)));
        let a = 0.0009 + (w + lw) / (2 * Math.PI) + n;
        let Jset = 2451545 + a + 0.0053 * sin(M) - 0.0069 * sin(2 * L);
        
        if (isNaN(Jset)) {
            Jset = Jnoon + 0.5;
        }

        const Jrise = Jnoon - (Jset - Jnoon);
        const v1 = fromJulianDay(Jset);
        const v2 = fromJulianDay(Jrise);

        result[time.setName] = {
            value: new Date(v1),
            ts: v1,
            name: time.setName,
            elevation: sa,
            julian: Jset,
            valid: !isNaN(Jset),
            pos: len + i + 1
        };
        result[time.riseName] = {
            value: new Date(v2),
            ts: v2,
            name: time.riseName,
            elevation: sa,
            julian: Jrise,
            valid: !isNaN(Jset),
            pos: len - i - 1
        };
    }

    return result;
}

export default {
    getPosition,
    getSunTimes,
    times
};
