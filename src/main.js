import { SolarReflectionScene } from './scene.js';
import { SunCalculator } from './sunCalculator.js';
import { MirrorCalculator } from './mirrorCalculator.js';

class SolarReflectionApp {
  constructor() {
    this.currentDate = new Date();
    this.latitude = 39.9042;
    this.longitude = 116.4074;
    this.targetNorthOffset = 20;
    this.targetEastOffset = 0;
    this.timeFraction = 0.5;
    this.isPlaying = false;
    this.playbackSpeed = 0.0005;
    
    this.sunrise = null;
    this.sunset = null;
    
    this.init();
  }

  async init() {
    this.setupElements();
    this.setupEventListeners();
    await this.requestLocation();
    this.updateSunTimes();
    this.createScene();
    this.updateAll();
  }

  setupElements() {
    this.sceneContainer = document.getElementById('scene-container');
    this.timelineSlider = document.getElementById('timeline-slider');
    this.currentTimeDisplay = document.getElementById('current-time');
    this.sunriseTime = document.getElementById('sunrise-time');
    this.sunsetTime = document.getElementById('sunset-time');
    
    this.playBtn = document.getElementById('play-btn');
    this.rewindBtn = document.getElementById('rewind-btn');
    this.forwardBtn = document.getElementById('forward-btn');
    this.speedSelect = document.getElementById('speed-select');

    this.dateInput = document.getElementById('date-input');
    this.latitudeInput = document.getElementById('latitude-input');
    this.longitudeInput = document.getElementById('longitude-input');
    this.targetNorthInput = document.getElementById('target-north-input');
    this.targetEastInput = document.getElementById('target-east-input');

    this.azimuthDisplay = document.getElementById('azimuth-display');
    this.altitudeDisplay = document.getElementById('altitude-display');
    this.horizontalRotationDisplay = document.getElementById('horizontal-rotation-display');
    this.verticalRotationDisplay = document.getElementById('vertical-rotation-display');
    this.angleOffsetDisplay = document.getElementById('angle-offset-display');

    const today = new Date();
    this.dateInput.value = today.toISOString().split('T')[0];
    this.latitudeInput.value = this.latitude.toFixed(4);
    this.longitudeInput.value = this.longitude.toFixed(4);
    this.targetNorthInput.value = this.targetNorthOffset.toFixed(1);
    this.targetEastInput.value = this.targetEastOffset.toFixed(1);
  }

  setupEventListeners() {
    this.timelineSlider.addEventListener('input', (e) => {
      this.timeFraction = parseFloat(e.target.value);
      this.updateAll();
    });

    this.playBtn.addEventListener('click', () => this.togglePlayback());
    this.rewindBtn.addEventListener('click', () => this.adjustTime(-0.01));
    this.forwardBtn.addEventListener('click', () => this.adjustTime(0.01));
    this.speedSelect.addEventListener('change', (e) => {
      this.playbackSpeed = parseFloat(e.target.value);
    });

    this.dateInput.addEventListener('change', () => this.onDateChange());
    this.latitudeInput.addEventListener('change', () => this.onLocationChange());
    this.longitudeInput.addEventListener('change', () => this.onLocationChange());
    this.targetNorthInput.addEventListener('change', () => this.onTargetChange());
    this.targetEastInput.addEventListener('change', () => this.onTargetChange());
  }

  async requestLocation() {
    if (navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          });
        });
        
        this.latitude = position.coords.latitude;
        this.longitude = position.coords.longitude;
        this.latitudeInput.value = this.latitude.toFixed(4);
        this.longitudeInput.value = this.longitude.toFixed(4);
        
        console.log('获取到位置:', this.latitude, this.longitude);
      } catch (error) {
        console.log('无法获取位置，使用默认值:', error.message);
      }
    }
  }

  createScene() {
    this.scene = new SolarReflectionScene(this.sceneContainer);
  }

  updateSunTimes() {
    const times = SunCalculator.getSunTimes(this.currentDate, this.latitude, this.longitude);
    this.sunrise = times.sunrise;
    this.sunset = times.sunset;
    
    this.sunriseTime.textContent = this.formatTime(this.sunrise);
    this.sunsetTime.textContent = this.formatTime(this.sunset);
  }

  getCurrentTime() {
    if (!this.sunrise || !this.sunset) return this.currentDate;
    
    const dayDuration = this.sunset.getTime() - this.sunrise.getTime();
    return new Date(this.sunrise.getTime() + dayDuration * this.timeFraction);
  }

  updateAll() {
    const currentTime = this.getCurrentTime();
    this.currentTimeDisplay.textContent = this.formatTime(currentTime);

    const sunPos = SunCalculator.getSunPosition(currentTime, this.latitude, this.longitude);
    const azimuthDeg = this.radiansToDegrees(sunPos.azimuth);
    const altitudeDeg = this.radiansToDegrees(sunPos.altitude);
    
    this.azimuthDisplay.textContent = `${azimuthDeg.toFixed(2)}°`;
    this.altitudeDisplay.textContent = `${altitudeDeg.toFixed(2)}°`;

    const mirrorAngles = MirrorCalculator.calculateMirrorAnglesForReflection(
      sunPos.azimuth,
      sunPos.altitude,
      this.targetNorthOffset,
      this.targetEastOffset
    );

    const horizontalDeg = this.radiansToDegrees(mirrorAngles.horizontalRotation);
    const verticalDeg = this.radiansToDegrees(mirrorAngles.verticalRotation);
    
    this.horizontalRotationDisplay.textContent = `${horizontalDeg.toFixed(2)}°`;
    this.verticalRotationDisplay.textContent = `${verticalDeg.toFixed(2)}°`;

    const targetDirection = MirrorCalculator.getTargetDirection(this.targetNorthOffset, this.targetEastOffset);
    const targetAzimuthAlt = MirrorCalculator.directionToAzimuthAltitude(targetDirection);
    const angleOffset = this.radiansToDegrees(targetAzimuthAlt.azimuth);
    this.angleOffsetDisplay.textContent = `${angleOffset.toFixed(2)}°`;

    if (this.scene) {
      this.scene.updateScene(
        sunPos.azimuth,
        sunPos.altitude,
        mirrorAngles.horizontalRotation,
        mirrorAngles.verticalRotation,
        this.scene.housePosition
      );
    }
  }

  onDateChange() {
    const dateStr = this.dateInput.value;
    if (dateStr) {
      this.currentDate = new Date(dateStr);
      this.updateSunTimes();
      this.updateAll();
    }
  }

  onLocationChange() {
    const lat = parseFloat(this.latitudeInput.value);
    const lng = parseFloat(this.longitudeInput.value);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      this.latitude = lat;
      this.longitude = lng;
      this.updateSunTimes();
      this.updateAll();
    }
  }

  onTargetChange() {
    const northOffset = parseFloat(this.targetNorthInput.value);
    const eastOffset = parseFloat(this.targetEastInput.value);
    
    if (!isNaN(northOffset) && !isNaN(eastOffset)) {
      this.targetNorthOffset = northOffset;
      this.targetEastOffset = eastOffset;
      this.updateAll();
    }
  }

  togglePlayback() {
    this.isPlaying = !this.isPlaying;
    this.playBtn.textContent = this.isPlaying ? '暂停' : '播放';
    
    if (this.isPlaying) {
      this.animate();
    }
  }

  animate() {
    if (!this.isPlaying) return;
    
    this.timeFraction += this.playbackSpeed;
    if (this.timeFraction > 1) {
      this.timeFraction = 0;
    }
    
    this.timelineSlider.value = this.timeFraction;
    this.updateAll();
    
    requestAnimationFrame(() => this.animate());
  }

  adjustTime(delta) {
    this.timeFraction = Math.max(0, Math.min(1, this.timeFraction + delta));
    this.timelineSlider.value = this.timeFraction;
    this.updateAll();
  }

  formatTime(date) {
    if (!date) return '--:--';
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  radiansToDegrees(radians) {
    return radians * (180 / Math.PI);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SolarReflectionApp();
});
