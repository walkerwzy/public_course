import SunCalc from './suncalc.js';

export const SunCalculator = {
  getSunPosition(date, lat, lng) {
    const sunPos = SunCalc.getPosition(date, lat, lng);
    return {
      azimuth: sunPos.azimuth,
      altitude: sunPos.altitude
    };
  },

  getSunTimes(date, lat, lng) {
    const times = SunCalc.getSunTimes(date, lat, lng);
    return {
      sunrise: times.sunriseStart?.value || times.solarNoon?.value,
      sunset: times.sunsetEnd?.value || times.solarNoon?.value,
      solarNoon: times.solarNoon?.value
    };
  },

  getTimeFromSunrise(date, sunrise, timeFraction) {
    const sunriseTime = sunrise.getTime();
    const sunsetTime = this.getSunTimes(date, 0, 0).sunset.getTime();
    const dayDuration = sunsetTime - sunriseTime;
    return new Date(sunriseTime + dayDuration * timeFraction);
  },

  getDayDuration(sunrise, sunset) {
    return sunset.getTime() - sunrise.getTime();
  },

  getTimeFraction(date, sunrise, sunset) {
    const currentTime = date.getTime();
    const sunriseTime = sunrise.getTime();
    const dayDuration = sunset.getTime() - sunriseTime;
    return Math.max(0, Math.min(1, (currentTime - sunriseTime) / dayDuration));
  }
};
