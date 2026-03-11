import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/controls/OrbitControls.js';

(function () {
    const container = document.getElementById('three-hero-layer');
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();

    // Camera setup
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 10);

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 2.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 3);
    dirLight1.position.set(10, 10, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight2.position.set(-10, -10, -10);
    scene.add(dirLight2);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2.0;
    controls.enableZoom = false; // Prevents zooming over the page
    controls.enablePan = false;

    // Animation & State
    let mixer = null;
    const clock = new THREE.Clock();

    // GLTFLoader
    const loader = new GLTFLoader();
    const glbUrl = 'https://quwrxiwtbziecepefjgs.supabase.co/storage/v1/object/public/assets/boxes_hover.glb';

    loader.load(glbUrl, (gltf) => {
        const model = gltf.scene;

        // Compute bounding box to center and scale
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        // Center model
        model.position.x += (model.position.x - center.x);
        model.position.y += (model.position.y - center.y);
        model.position.z += (model.position.z - center.z);

        // Scale to fill canvas nicely
        const maxDim = Math.max(size.x, size.y, size.z);
        // Frustum height with fov 45 and distance 10 is ~8.28
        const fov = camera.fov * (Math.PI / 180);
        const frustumHeight = 2 * Math.tan(fov / 2) * camera.position.z;
        const scale = (frustumHeight * 0.65) / maxDim; // adjust scale size relative to frustum size

        model.scale.setScalar(scale);

        // Optional slight tilt
        model.rotation.x = 0.2;

        scene.add(model);

        // Animations loop
        if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach((clip) => {
                const action = mixer.clipAction(clip);
                action.play();
            });
        }
    }, undefined, (error) => {
        console.error('Error loading GLB:', error);
    });

    // Resize handler
    function onResize() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    // Scroll opacity fade integration
    let scrollProgress = 0;
    window.addEventListener('scroll', () => {
        const heroHeight = container.parentElement ? container.parentElement.clientHeight : window.innerHeight;
        scrollProgress = Math.min(window.scrollY / heroHeight, 1);
    });

    // Animation loop
    let animId = null;
    function animate() {
        animId = requestAnimationFrame(animate);

        // Fade out slightly on scroll like original code
        const opacity = 1 - scrollProgress * 1.5;
        if (opacity <= 0) {
            renderer.domElement.style.opacity = '0';
        } else {
            renderer.domElement.style.opacity = String(Math.max(0, opacity));
        }

        const delta = clock.getDelta();
        if (mixer) {
            mixer.update(delta);
        }

        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    // Cleanup
    window.addEventListener('beforeunload', () => {
        if (animId) cancelAnimationFrame(animId);
        if (renderer) renderer.dispose();
    });
})();
