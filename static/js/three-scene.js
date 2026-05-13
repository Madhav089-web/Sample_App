let scene, camera, renderer, mannequin;
const container = document.getElementById('three-container');

function initThree() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xa855f7, 2);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 2);
    cyanLight.position.set(-5, 5, 5);
    scene.add(cyanLight);

function createClothing(params) {
    if (mannequin) scene.remove(mannequin);
    
    const group = new THREE.Group();
    const type = params.type || 'tshirt';
    const color = params.color || 'black';
    const fit = params.fit || 'regular';
    const sleeve = params.sleeve_length || 'short';
    const pattern = params.pattern || 'solid';

    const material = new THREE.MeshPhongMaterial({ 
        color: new THREE.Color(color), 
        transparent: true, 
        opacity: 0.9,
        shininess: 30
    });

    if (pattern === 'futuristic' || pattern === 'neon') {
        material.emissive = new THREE.Color(color);
        material.emissiveIntensity = 0.2;
    }

    // Base body geometry based on type
    let bodyGeom;
    if (type === 'hoodie') {
        bodyGeom = new THREE.BoxGeometry(1, 1.3, 0.6);
        // Add hood
        const hoodGeom = new THREE.SphereGeometry(0.35, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
        const hood = new THREE.Mesh(hoodGeom, material);
        hood.position.y = 0.7;
        group.add(hood);
    } else if (type === 'jacket') {
        bodyGeom = new THREE.BoxGeometry(1.1, 1.4, 0.7);
    } else if (type === 'dress') {
        bodyGeom = new THREE.CylinderGeometry(0.4, 0.8, 1.8, 32);
    } else { // tshirt
        bodyGeom = new THREE.BoxGeometry(0.9, 1.2, 0.5);
    }

    const body = new THREE.Mesh(bodyGeom, material);
    group.add(body);

    // Sleeves
    if (type !== 'dress' || sleeve !== 'sleeveless') {
        const sleeveLen = sleeve === 'long' ? 0.8 : 0.3;
        const sleeveGeom = new THREE.CylinderGeometry(0.15, 0.15, sleeveLen, 20);
        
        const leftSleeve = new THREE.Mesh(sleeveGeom, material);
        leftSleeve.rotation.z = Math.PI / 3;
        leftSleeve.position.set(-0.6, 0.4, 0);
        group.add(leftSleeve);

        const rightSleeve = new THREE.Mesh(sleeveGeom, material);
        rightSleeve.rotation.z = -Math.PI / 3;
        rightSleeve.position.set(0.6, 0.4, 0);
        group.add(rightSleeve);
    }

    // Apply fit scaling
    if (fit === 'oversized') {
        group.scale.set(1.2, 1.0, 1.2);
    } else if (fit === 'slim') {
        group.scale.set(0.8, 1.0, 0.8);
    }

    // Add pattern variation (simple wireframe overlay)
    if (pattern !== 'solid') {
        const wireMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.1 });
        const wireBody = new THREE.Mesh(bodyGeom, wireMaterial);
        group.add(wireBody);
    }

    mannequin = group;
    scene.add(mannequin);
}

// Initial placeholder
createClothing({ type: 'tshirt', color: '#1f1f2e' });

function animate() {
    requestAnimationFrame(animate);
    if (mannequin) {
        mannequin.rotation.y += 0.01;
    }
    renderer.render(scene, camera);
}

// Replace randomizeMannequin with renderDesign
window.renderDesign = function(params) {
    createClothing(params);
};

// Handle resize
window.addEventListener('resize', () => {
    if (!camera || !renderer) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

// Initialize on load
initThree();
