import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MirrorCalculator } from './mirrorCalculator.js';

export class SolarReflectionScene {
  constructor(container) {
    this.container = container;
    this.mirrorPosition = new THREE.Vector3(-10, 1, 0);
    this.housePosition = new THREE.Vector3(0, 1, 20);
    this.rayLength = 50;
    
    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    this.camera = new THREE.PerspectiveCamera(
      60,
      this.container.clientWidth / this.container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 50, 0);
    this.camera.up.set(0, 0, 1);
    this.camera.lookAt(0, 0, 5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;

    this.createLights();
    this.createGround();
    this.createDirectionalIndicators();
    this.createMirror();
    this.createHouse();
    this.createSun();
    this.createLightRays();

    this.animate();
    window.addEventListener('resize', () => this.onWindowResize());
  }

  createLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambientLight);
  }

  createGround() {
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x228B22,
      roughness: 0.8,
      metalness: 0.2
    });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  createDirectionalIndicators() {
    const arrowSize = 3;
    
    const northArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0.1, 0),
      arrowSize,
      0xff0000
    );
    this.scene.add(northArrow);

    const eastArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.1, 0),
      arrowSize,
      0x0000ff
    );
    this.scene.add(eastArrow);

    const northText = this.createTextLabel('北 (N)', new THREE.Vector3(0, 0.5, arrowSize + 1), 0xff0000);
    const eastText = this.createTextLabel('东 (E)', new THREE.Vector3(arrowSize + 1, 0.5, 0), 0x0000ff);
    this.scene.add(northText);
    this.scene.add(eastText);
  }

  createTextLabel(text, position, color) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 128;
    canvas.height = 32;
    
    context.fillStyle = '#ffffff';
    context.font = 'Bold 16px Arial';
    context.textAlign = 'center';
    context.fillText(text, 64, 24);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ 
      map: texture,
      color: color
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.scale.set(4, 1, 1);
    
    return sprite;
  }

  createMirror() {
    this.mirrorGroup = new THREE.Group();
    this.mirrorGroup.position.copy(this.mirrorPosition);
    this.scene.add(this.mirrorGroup);

    this.mirrorVerticalGroup = new THREE.Group();
    this.mirrorGroup.add(this.mirrorVerticalGroup);

    const mirrorGeometry = new THREE.BoxGeometry(3, 2, 0.1);
    const mirrorMaterial = new THREE.MeshStandardMaterial({
      color: 0xa0a0ff,
      roughness: 0.05,
      metalness: 0.9,
      transparent: true,
      opacity: 0.8
    });
    this.mirror = new THREE.Mesh(mirrorGeometry, mirrorMaterial);
    this.mirror.position.set(0, 0, 0);
    this.mirror.castShadow = true;
    this.mirror.receiveShadow = true;
    this.mirrorVerticalGroup.add(this.mirror);

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.5,
      metalness: 0.5
    });
    
    const frameThickness = 0.15;
    const frameWidth = 3.2;
    const frameHeight = 2.2;

    const topFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameWidth, frameThickness, frameThickness),
      frameMaterial
    );
    topFrame.position.set(0, frameHeight / 2, 0);
    this.mirrorVerticalGroup.add(topFrame);

    const bottomFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameWidth, frameThickness, frameThickness),
      frameMaterial
    );
    bottomFrame.position.set(0, -frameHeight / 2, 0);
    this.mirrorVerticalGroup.add(bottomFrame);

    const leftFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameThickness, frameHeight, frameThickness),
      frameMaterial
    );
    leftFrame.position.set(-frameWidth / 2, 0, 0);
    this.mirrorVerticalGroup.add(leftFrame);

    const rightFrame = new THREE.Mesh(
      new THREE.BoxGeometry(frameThickness, frameHeight, frameThickness),
      frameMaterial
    );
    rightFrame.position.set(frameWidth / 2, 0, 0);
    this.mirrorVerticalGroup.add(rightFrame);

    this.createNormalArrow();
  }

  createNormalArrow() {
    const normalLength = 2.5;
    const arrowHeadLength = 0.3;
    
    const dashSize = 0.15;
    const gapSize = 0.1;
    
    const linePoints = [];
    const totalLength = normalLength - arrowHeadLength;
    let currentPos = 0;
    let isDash = true;
    
    while (currentPos < totalLength) {
      if (isDash) {
        linePoints.push(new THREE.Vector3(0, 0, currentPos));
        const endDash = Math.min(currentPos + dashSize, totalLength);
        linePoints.push(new THREE.Vector3(0, 0, endDash));
        currentPos = endDash;
      } else {
        currentPos += gapSize;
      }
      isDash = !isDash;
    }

    const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xff6600,
      linewidth: 2
    });
    this.mirrorNormalLine = new THREE.LineSegments(lineGeometry, lineMaterial);
    this.mirrorVerticalGroup.add(this.mirrorNormalLine);

    const arrowHeadGeometry = new THREE.ConeGeometry(0.1, arrowHeadLength, 8);
    const arrowHeadMaterial = new THREE.MeshBasicMaterial({
      color: 0xff6600
    });
    this.mirrorNormalArrow = new THREE.Mesh(arrowHeadGeometry, arrowHeadMaterial);
    this.mirrorNormalArrow.position.set(0, 0, normalLength - arrowHeadLength / 2);
    this.mirrorNormalArrow.rotation.x = Math.PI / 2;
    this.mirrorVerticalGroup.add(this.mirrorNormalArrow);
  }

  createHouse() {
    const houseGeometry = new THREE.BoxGeometry(6, 4, 6);
    const houseMaterial = new THREE.MeshStandardMaterial({
      color: 0xdaa520,
      roughness: 0.7,
      metalness: 0.1
    });
    this.house = new THREE.Mesh(houseGeometry, houseMaterial);
    this.house.position.copy(this.housePosition);
    this.house.castShadow = true;
    this.house.receiveShadow = true;
    this.scene.add(this.house);

    const roofGeometry = new THREE.ConeGeometry(5, 2, 4);
    const roofMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.8,
      metalness: 0.1
    });
    this.roof = new THREE.Mesh(roofGeometry, roofMaterial);
    this.roof.position.set(this.housePosition.x, this.housePosition.y + 3, this.housePosition.z);
    this.roof.rotation.y = Math.PI / 4;
    this.roof.castShadow = true;
    this.scene.add(this.roof);

    const houseLabel = this.createTextLabel(
      '目标房屋',
      new THREE.Vector3(this.housePosition.x, this.housePosition.y + 4, this.housePosition.z),
      0x00ff00
    );
    this.scene.add(houseLabel);
  }

  createSun() {
    const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      emissive: 0xffff00
    });
    this.sun = new THREE.Mesh(sunGeometry, sunMaterial);
    this.sun.position.set(0, 20, 20);
    this.scene.add(this.sun);

    const sunLight = new THREE.PointLight(0xffffff, 2, 200);
    this.sun.add(sunLight);
  }

  createLightRays() {
    const incidentGeometry = new THREE.BufferGeometry();
    const incidentPoints = new Float32Array(6);
    incidentGeometry.setAttribute('position', new THREE.BufferAttribute(incidentPoints, 3));
    
    const incidentMaterial = new THREE.LineBasicMaterial({
      color: 0xffcc00,
      linewidth: 2
    });
    this.incidentRay = new THREE.Line(incidentGeometry, incidentMaterial);
    this.scene.add(this.incidentRay);

    const reflectedGeometry = new THREE.BufferGeometry();
    const reflectedPoints = new Float32Array(6);
    reflectedGeometry.setAttribute('position', new THREE.BufferAttribute(reflectedPoints, 3));
    
    const reflectedMaterial = new THREE.LineBasicMaterial({
      color: 0xffcc00,
      linewidth: 2
    });
    this.reflectedRay = new THREE.Line(reflectedGeometry, reflectedMaterial);
    this.scene.add(this.reflectedRay);
  }

  updateSunPosition(sunDirection, distance = 30) {
    const direction = sunDirection.clone().normalize();
    this.sun.position.copy(direction.multiplyScalar(distance));
    this.sun.position.y = Math.max(this.sun.position.y, 2);
  }

  updateMirrorRotation(horizontalRotation, verticalRotation) {
    this.mirrorGroup.rotation.y = horizontalRotation;
    this.mirrorVerticalGroup.rotation.x = verticalRotation;
  }

  updateLightRays(sunDirection, targetPosition) {
    const direction = sunDirection.clone().normalize();
    
    const sunPosition = this.sun.position.clone();
    
    const incidentPoints = new Float32Array([
      sunPosition.x, sunPosition.y, sunPosition.z,
      this.mirrorPosition.x, this.mirrorPosition.y, this.mirrorPosition.z
    ]);
    this.incidentRay.geometry.setAttribute('position', new THREE.BufferAttribute(incidentPoints, 3));
    this.incidentRay.geometry.computeBoundingSphere();

    const reflectedPoints = new Float32Array([
      this.mirrorPosition.x, this.mirrorPosition.y, this.mirrorPosition.z,
      targetPosition.x, targetPosition.y, targetPosition.z
    ]);
    this.reflectedRay.geometry.setAttribute('position', new THREE.BufferAttribute(reflectedPoints, 3));
    this.reflectedRay.geometry.computeBoundingSphere();
  }

  updateScene(sunAzimuth, sunAltitude, horizontalRotation, verticalRotation, targetPosition) {
    const sunDirection = MirrorCalculator.sunAzimuthAltitudeToDirection(sunAzimuth, sunAltitude);
    
    this.updateSunPosition(sunDirection);
    this.updateMirrorRotation(horizontalRotation, verticalRotation);
    this.updateLightRays(sunDirection, targetPosition);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  dispose() {
    this.renderer.dispose();
    this.controls.dispose();
  }
}
