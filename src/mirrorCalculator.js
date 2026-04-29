import * as THREE from 'three';

export const MirrorCalculator = {
  sunAzimuthAltitudeToDirection(azimuth, altitude) {
    const theta = Math.PI / 2 - altitude;
    
    const phi = Math.PI / 2 - azimuth;

    const x = Math.sin(theta) * Math.cos(phi);
    const y = Math.cos(theta);
    const z = Math.sin(theta) * Math.sin(phi);

    return new THREE.Vector3(x, y, z).normalize();
  },

  directionToAzimuthAltitude(direction) {
    const dir = direction.clone().normalize();
    
    const altitude = Math.asin(dir.y);
    const azimuth = Math.atan2(dir.x, dir.z);

    return { azimuth, altitude };
  },

  getTargetDirection(northOffset, eastOffset, distance = 1) {
    const x = eastOffset;
    const z = northOffset;
    
    const direction = new THREE.Vector3(x, 0, z).normalize();
    return direction.multiplyScalar(distance);
  },

  calculateMirrorRotation(sunDirection, targetDirection) {
    const incident = sunDirection.clone().normalize();
    const reflected = targetDirection.clone().normalize();

    const normal = reflected.clone().add(incident).normalize();

    const angles = this.calculateAnglesFromNormal(normal);
    
    return angles;
  },

  calculateAnglesFromNormal(normal) {
    const n = normal.clone().normalize();

    const horizontalAngle = Math.atan2(n.x, n.z);

    const projectedNormal = new THREE.Vector3(n.x, 0, n.z).normalize();
    const verticalAngle = Math.acos(n.dot(projectedNormal));

    if (n.y < 0) {
      return {
        horizontalRotation: horizontalAngle,
        verticalRotation: -verticalAngle
      };
    }

    return {
      horizontalRotation: horizontalAngle,
      verticalRotation: verticalAngle
    };
  },

  calculateMirrorAnglesForReflection(sunAzimuth, sunAltitude, targetNorthOffset = 0, targetEastOffset = 0) {
    const sunDirection = this.sunAzimuthAltitudeToDirection(sunAzimuth, sunAltitude);
    const targetDirection = this.getTargetDirection(targetNorthOffset, targetEastOffset);
    
    return this.calculateMirrorRotation(sunDirection, targetDirection);
  },

  applyMirrorAngles(mirror, horizontalRotation, verticalRotation) {
    mirror.rotation.y = horizontalRotation;
    mirror.rotation.x = verticalRotation;
  },

  getReflectedDirection(incidentDirection, normal) {
    const incident = incidentDirection.clone().normalize();
    const n = normal.clone().normalize();
    
    const dot = incident.dot(n);
    const reflected = incident.clone().sub(n.multiplyScalar(2 * dot)).negate();
    
    return reflected.normalize();
  },

  getMirrorNormal(mirror) {
    const normal = new THREE.Vector3(0, 0, 1);
    normal.applyQuaternion(mirror.quaternion);
    return normal;
  }
};
