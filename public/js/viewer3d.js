import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

export class GarmentViewer3D {
  constructor(containerEl, onStatus) {
    this.container = containerEl;
    this.onStatus = onStatus || (() => {});
    this.loader = new GLTFLoader();
    this.modelCache = new Map();
    this.currentGroup = null;
    this.targetMeshes = [];
    this.decalMeshes = new Map(); // pieceId -> Mesh[]
    this.currentGarment = null;
    this.currentColorHex = '#141416';

    this._initScene();
    this._animate();
    window.addEventListener('resize', () => this.resize());
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.container);
    }
  }

  _initScene() {
    const w = this.container.clientWidth || 400;
    const h = this.container.clientHeight || 420;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    this.camera.position.set(0, 0.12, 2.75);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(w, h);
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this._isPaused = false;
    document.addEventListener('visibilitychange', () => {
      this._isPaused = document.hidden;
    });

    // Iluminación de estudio textil
    const hemi = new THREE.HemisphereLight(0xffffff, 0x222230, 1.35);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(2.5, 3.5, 3.0);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd70308, 0.45);
    rimLight.position.set(-3.0, 2.0, -2.5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    fillLight.position.set(-2.5, 0.5, 2.5);
    this.scene.add(fillLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 4.6;
    this.controls.target.set(0, 0, 0);

    this.raycaster = new THREE.Raycaster();
  }

  resize() {
    if (!this.container) return;
    const w = this.container.clientWidth || 400;
    const h = this.container.clientHeight || 420;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  async loadGarment(garment, colorHex) {
    this.currentGarment = garment;
    this.currentColorHex = colorHex || '#141416';
    this.onStatus(`Cargando 3D: ${garment.shortName}...`);

    // Limpiar decals previos
    this.clearAllDecals();
    if (this.currentGroup) {
      this.scene.remove(this.currentGroup);
      this.currentGroup = null;
    }

    let root;
    try {
      if (this.modelCache.has(garment.modelUrl)) {
        root = this.modelCache.get(garment.modelUrl).clone(true);
      } else {
        const gltf = await this.loader.loadAsync(garment.modelUrl);
        this.modelCache.set(garment.modelUrl, gltf.scene);
        root = gltf.scene.clone(true);
      }
    } catch (err) {
      console.warn('Error cargando GLB, usando geometría base:', err);
      root = this._createFallbackMesh(garment.id);
    }

    // Normalizar tamaño y centrar en origen (altura objetivo = 1.8 unidades)
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetHeight = garment.id === 'cap' ? 1.25 : 1.85;
    const scale = targetHeight / maxDim;

    const wrapper = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    wrapper.add(root);

    this.targetMeshes = [];
    this.decalTargetMeshes = [];
    wrapper.traverse((child) => {
      if (child.isMesh) {
        const lowerName = (child.name || '').toLowerCase();
        const isHardware = lowerName.includes('plastic') || lowerName.includes('buckle') || lowerName.includes('metal');
        const origMat = Array.isArray(child.material) ? child.material[0] : child.material;
        const mat = new THREE.MeshStandardMaterial({
          color: isHardware ? new THREE.Color('#1A1A1E') : new THREE.Color(this.currentColorHex),
          roughness: isHardware ? 0.35 : (garment.id === 'cap' ? 0.88 : 0.82),
          metalness: isHardware ? 0.25 : 0.04,
          normalMap: origMat?.normalMap || null,
          aoMap: origMat?.aoMap || null,
          side: THREE.DoubleSide
        });
        child.material = mat;
        if (!isHardware) {
          this.targetMeshes.push(child);
          this.decalTargetMeshes.push(child);
        }
      }
    });

    this.currentGroup = wrapper;
    this.scene.add(wrapper);
    wrapper.updateMatrixWorld(true);

    this.focusPiece(garment.pieces[0]);
    this.onStatus('');
  }

  setFabricColor(hex) {
    this.currentColorHex = hex;
    const col = new THREE.Color(hex);
    for (const mesh of this.targetMeshes) {
      if (mesh.material && mesh.material.color) {
        mesh.material.color.copy(col);
      }
    }
  }

  focusPiece(piece) {
    if (!piece?.decal?.camPos) return;
    const [x, y, z] = piece.decal.camPos;
    this.camera.position.set(x, y, z);
    this.controls.target.set(0, 0.05, 0);
    this.controls.update();
  }

  clearAllDecals() {
    for (const meshes of this.decalMeshes.values()) {
      for (const m of meshes) {
        this.scene.remove(m);
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      }
    }
    this.decalMeshes.clear();
  }

  clearPieceDecal(pieceId) {
    const existing = this.decalMeshes.get(pieceId);
    if (!existing) return;
    for (const m of existing) {
      this.scene.remove(m);
      m.geometry?.dispose();
      m.material?.map?.dispose();
      m.material?.dispose();
    }
    this.decalMeshes.delete(pieceId);
  }

  /**
   * Proyecta el Artboard 2D (HTMLCanvasElement de Fabric.js) como DecalGeometry sobre la superficie 3D de la prenda.
   */
  updatePieceTexture(piece, sourceCanvas, hasContent) {
    this.clearPieceDecal(piece.id);
    if (!hasContent || !this.currentGroup || this.targetMeshes.length === 0) return;

    this.currentGroup.updateMatrixWorld(true);

    const origin = new THREE.Vector3(...piece.decal.rayOrigin);
    const dir = new THREE.Vector3(...piece.decal.rayDir).normalize();
    this.raycaster.set(origin, dir);

    const hits = this.raycaster.intersectObjects(this.decalTargetMeshes, false);
    if (!hits.length) return;

    const hit = hits[0];
    const position = hit.point.clone();

    // Orientar el proyector mirando hacia la superficie
    const dummy = new THREE.Object3D();
    dummy.position.copy(position);
    const lookTarget = position.clone().sub(dir);
    dummy.lookAt(lookTarget);
    const orientation = dummy.rotation.clone();

    const size = new THREE.Vector3(...piece.decal.size);

    const texture = new THREE.CanvasTexture(sourceCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    const isEmbroidery = piece.technique === 'BORDADO';
    const decalMat = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: isEmbroidery ? 0.55 : 0.72,
      metalness: isEmbroidery ? 0.14 : 0.02
    });

    // Proyectar sobre todas las mallas textiles impactadas o adyacentes (clave en Hoodie 4-mallas y Gorra 6-paneles)
    const createdMeshes = [];
    const candidateMeshes = this.decalTargetMeshes.length <= 6
      ? this.decalTargetMeshes
      : [hit.object];

    for (const mesh of candidateMeshes) {
      try {
        const decalGeom = new DecalGeometry(mesh, position, orientation, size);
        if (decalGeom.attributes.position && decalGeom.attributes.position.count > 0) {
          const decalMesh = new THREE.Mesh(decalGeom, decalMat);
          this.scene.add(decalMesh);
          createdMeshes.push(decalMesh);
        } else {
          decalGeom.dispose();
        }
      } catch (err) {
        console.warn('Decal omitido en submalla', mesh.name, err);
      }
    }

    if (createdMeshes.length > 0) {
      this.decalMeshes.set(piece.id, createdMeshes);
    } else {
      texture.dispose();
      decalMat.dispose();
    }
  }

  captureSnapshotDataUrl() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  _createFallbackMesh(garmentId) {
    const group = new THREE.Group();
    const geom = garmentId === 'cap'
      ? new THREE.SphereGeometry(0.65, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58)
      : new THREE.BoxGeometry(1.1, 1.5, 0.42, 16, 16, 8);
    const mat = new THREE.MeshStandardMaterial({ color: this.currentColorHex, roughness: 0.85 });
    group.add(new THREE.Mesh(geom, mat));
    return group;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (this._isPaused) return;
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
