import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- CONFIGURATION ---
const CUBE_SIZE = 1;
const SPACING = 0.05;
const FRAMES = 30; // animation speed
let isAnimating = false;
let moveQueue = [];
let logicalState = null;

// --- JS SOLVER DEFINITIONS ---
class LogicalCube {
    constructor(stateString) {
        if (stateString) {
            this.state = stateString.split('');
        } else {
            this.state = "WWWWWWWWWGGGGGGGGGRRRRRRRRRBBBBBBBBBOOOOOOOOOYYYYYYYYY".split('');
        }
    }
    isSolved() { return this.state.join('') === "WWWWWWWWWGGGGGGGGGRRRRRRRRRBBBBBBBBBOOOOOOOOOYYYYYYYYY"; }
    toString() { return this.state.join(''); }
    rotateFaceClockwise(faceIndex) {
        let offset = faceIndex * 9; let temp = [...this.state];
        this.state[offset+0] = temp[offset+6]; this.state[offset+2] = temp[offset+0]; this.state[offset+8] = temp[offset+2]; this.state[offset+6] = temp[offset+8];
        this.state[offset+1] = temp[offset+3]; this.state[offset+5] = temp[offset+1]; this.state[offset+7] = temp[offset+5]; this.state[offset+3] = temp[offset+7];
    }
    moveU() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(0); let t = [...next.state];
        for(let i=0;i<3;i++){ next.state[18+i] = t[27+i]; next.state[27+i] = t[36+i]; next.state[36+i] = t[9+i]; next.state[9+i] = t[18+i]; }
        return next;
    }
    moveD() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(5); let t = [...next.state];
        for(let i=0;i<3;i++){ next.state[24+i] = t[9+i]; next.state[9+i] = t[42+i]; next.state[42+i] = t[33+i]; next.state[33+i] = t[24+i]; }
        return next;
    }
    moveL() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(1); let t = [...next.state];
        let u=[0,3,6], f=[18,21,24], d=[45,48,51], b=[44,41,38];
        for(let i=0;i<3;i++) { next.state[u[i]] = t[b[i]]; next.state[b[i]] = t[d[i]]; next.state[d[i]] = t[f[i]]; next.state[f[i]] = t[u[i]]; }
        return next;
    }
    moveR() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(3); let t = [...next.state];
        let u=[8,5,2], b=[36,39,42], d=[53,50,47], f=[26,23,20];
        for(let i=0;i<3;i++) { next.state[u[i]] = t[f[i]]; next.state[f[i]] = t[d[i]]; next.state[d[i]] = t[b[i]]; next.state[b[i]] = t[u[i]]; }
        return next;
    }
    moveF() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(2); let t = [...next.state];
        let u=[6,7,8], r=[27,30,33], d=[47,46,45], l=[17,14,11];
        for(let i=0;i<3;i++) { next.state[u[i]] = t[l[i]]; next.state[l[i]] = t[d[i]]; next.state[d[i]] = t[r[i]]; next.state[r[i]] = t[u[i]]; }
        return next;
    }
    moveB() {
        let next = new LogicalCube(this.toString()); next.rotateFaceClockwise(4); let t = [...next.state];
        let u=[2,1,0], l=[9,12,15], d=[51,52,53], r=[35,32,29];
        for(let i=0;i<3;i++) { next.state[u[i]] = t[r[i]]; next.state[r[i]] = t[d[i]]; next.state[d[i]] = t[l[i]]; next.state[l[i]] = t[u[i]]; }
        return next;
    }
    applyMove(move) {
        if(move==='U') return this.moveU(); if(move==='D') return this.moveD();
        if(move==='L') return this.moveL(); if(move==='R') return this.moveR();
        if(move==='F') return this.moveF(); if(move==='B') return this.moveB();
        if(move==="U'") return this.moveU().moveU().moveU(); if(move==="D'") return this.moveD().moveD().moveD();
        if(move==="L'") return this.moveL().moveL().moveL(); if(move==="R'") return this.moveR().moveR().moveR();
        if(move==="F'") return this.moveF().moveF().moveF(); if(move==="B'") return this.moveB().moveB().moveB();
        return this;
    }
}

function getHeuristic(cubeStr) {
    let misplaced = 0;
    let solvedStr = "WWWWWWWWWGGGGGGGGGRRRRRRRRRBBBBBBBBBOOOOOOOOOYYYYYYYYY";
    for(let i=0; i<54; i++) {
        if (cubeStr[i] !== solvedStr[i]) misplaced++;
    }
    // Simple admissible heuristic (max 20 stickers change per move)
    return Math.floor(misplaced / 20); 
}

function searchIDAStar(path, g, bound) {
    let currentCube = path[path.length - 1].cube;
    let currStr = currentCube.toString();
    let f = g + getHeuristic(currStr);
    
    if (f > bound) return f;
    if (currentCube.isSolved()) return true;
    
    let min = Infinity;
    let allMoves = ["U", "U'", "D", "D'", "L", "L'", "R", "R'", "F", "F'", "B", "B'"];
    
    // Slight pruning: don't undo the exact move we just did
    let lastMove = path.length > 1 ? path[path.length - 1].move : "";
    let oppositeMove = lastMove.length === 1 ? lastMove + "'" : lastMove[0];

    for (let move of allMoves) {
        if (move === oppositeMove) continue; // Prune undo
        
        // Also prune repeating same face 3 times (like R, R, R instead of R')
        if (path.length > 2 && path[path.length-1].move[0] === move[0] && path[path.length-2].move[0] === move[0]) continue;

        let nextCube = currentCube.applyMove(move);
        path.push({cube: nextCube, move: move});
        
        let t = searchIDAStar(path, g + 1, bound);
        if (t === true) return true;
        if (t < min) min = t;
        
        path.pop();
    }
    return min;
}

function solveCubeAStar(startCube) {
    if (startCube.isSolved()) return [];
    
    let bound = getHeuristic(startCube.toString());
    if(bound === 0) bound = 1; // Start searching at least 1 deep
    let path = [{cube: startCube, move: ""}];
    
    // Set a maximum depth to prevent browser freeze if scrambled heavily
    let MAX_DEPTH = 7; 
    
    while (bound <= MAX_DEPTH) {
        let t = searchIDAStar(path, 0, bound);
        if (t === true) {
            let moves = [];
            for (let i = 1; i < path.length; i++) moves.push(path[i].move);
            return moves;
        }
        if (t === Infinity) return null;
        bound = t;
    }
    return null; // Exceeded max depth
}

// Base colors as per standard
const COLORS = [
    0x009e60, // Right: Green (Wait, standard mapping: R=Blue, L=Green, U=White, D=Yellow, F=Red, B=Orange)
    0x0051ba, // Left: Blue -> Let's formally map them correctly
];
// Materials map for the 6 faces: Left, Right, Top, Bottom, Front, Back.
// THREE.BoxGeometry material index: 
// 0: +x (Right), 1: -x (Left), 2: +y (Top), 3: -y (Bottom), 4: +z (Front), 5: -z (Back)
const CUBE_MATERIALS = [
    new THREE.MeshStandardMaterial({ color: 0x0051ba, roughness: 0.2 }), // 0: Right (Blue)
    new THREE.MeshStandardMaterial({ color: 0x009e60, roughness: 0.2 }), // 1: Left  (Green)
    new THREE.MeshStandardMaterial({ color: 0xffd500, roughness: 0.2 }), // 2: Top   (Yellow - wait, usually White is top)
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), // 3: Bottom(White)
    new THREE.MeshStandardMaterial({ color: 0xc41e3a, roughness: 0.2 }), // 4: Front (Red)
    new THREE.MeshStandardMaterial({ color: 0xff5800, roughness: 0.2 })  // 5: Back  (Orange)
];

// Re-adjust mapping to standard White Top, Green Front, Red Right (or similar)
const MAT_RIGHT  = new THREE.MeshStandardMaterial({ color: 0xc41e3a, roughness: 0.1, metalness: 0.1 }); // Red
const MAT_LEFT   = new THREE.MeshStandardMaterial({ color: 0xff5800, roughness: 0.1, metalness: 0.1 }); // Orange
const MAT_TOP    = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.1 }); // White
const MAT_BOTTOM = new THREE.MeshStandardMaterial({ color: 0xffd500, roughness: 0.1, metalness: 0.1 }); // Yellow
const MAT_FRONT  = new THREE.MeshStandardMaterial({ color: 0x009e60, roughness: 0.1, metalness: 0.1 }); // Green
const MAT_BACK   = new THREE.MeshStandardMaterial({ color: 0x0051ba, roughness: 0.1, metalness: 0.1 }); // Blue
const MAT_BLACK  = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }); // Inside

// --- SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = null; // transparent to show CSS

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(6, 5, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
// Add sleek rendering effects
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('canvas-container').appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
dirLight2.position.set(-10, -20, -10);
scene.add(dirLight2);

// --- CUBE GENERATION ---
let allCubies = [];
const pivot = new THREE.Object3D();
scene.add(pivot);

const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
// Slightly bevel the edges for a premium look by making inner black boxes slightly smaller than colored planes...
// But using basic BoxGeometry with colored materials is standard.
function createRubiksCube() {
    // Clear previous
    allCubies.forEach(c => scene.remove(c));
    allCubies = [];
    
    logicalState = new LogicalCube(); // Ensure logic reset!
    
    let offset = (CUBE_SIZE + SPACING);
    
    for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
            for (let z = -1; z <= 1; z++) {
                // Determine face colors
                let mats = [
                    x === 1 ? MAT_RIGHT : MAT_BLACK,
                    x === -1 ? MAT_LEFT : MAT_BLACK,
                    y === 1 ? MAT_TOP : MAT_BLACK,
                    y === -1 ? MAT_BOTTOM : MAT_BLACK,
                    z === 1 ? MAT_FRONT : MAT_BLACK,
                    z === -1 ? MAT_BACK : MAT_BLACK,
                ];

                const mesh = new THREE.Mesh(geometry, mats);
                mesh.position.set(x * offset, y * offset, z * offset);
                // Also store logical properties
                mesh.userData = { x, y, z }; 
                scene.add(mesh);
                allCubies.push(mesh);
            }
        }
    }
}
createRubiksCube();
updateLiveDistance();

// --- ROTATION LOGIC ---
const axisMap = {
    'R': { axis: new THREE.Vector3(1,0,0), condition: (c) => Math.round(c.position.x * 10) > 0, angle: -Math.PI/2 },
    "R'":{ axis: new THREE.Vector3(1,0,0), condition: (c) => Math.round(c.position.x * 10) > 0, angle: Math.PI/2 },
    'L': { axis: new THREE.Vector3(1,0,0), condition: (c) => Math.round(c.position.x * 10) < 0, angle: Math.PI/2 },
    "L'":{ axis: new THREE.Vector3(1,0,0), condition: (c) => Math.round(c.position.x * 10) < 0, angle: -Math.PI/2 },
    'U': { axis: new THREE.Vector3(0,1,0), condition: (c) => Math.round(c.position.y * 10) > 0, angle: -Math.PI/2 },
    "U'":{ axis: new THREE.Vector3(0,1,0), condition: (c) => Math.round(c.position.y * 10) > 0, angle: Math.PI/2 },
    'D': { axis: new THREE.Vector3(0,1,0), condition: (c) => Math.round(c.position.y * 10) < 0, angle: Math.PI/2 },
    "D'":{ axis: new THREE.Vector3(0,1,0), condition: (c) => Math.round(c.position.y * 10) < 0, angle: -Math.PI/2 },
    'F': { axis: new THREE.Vector3(0,0,1), condition: (c) => Math.round(c.position.z * 10) > 0, angle: -Math.PI/2 },
    "F'":{ axis: new THREE.Vector3(0,0,1), condition: (c) => Math.round(c.position.z * 10) > 0, angle: Math.PI/2 },
    'B': { axis: new THREE.Vector3(0,0,1), condition: (c) => Math.round(c.position.z * 10) < 0, angle: Math.PI/2 },
    "B'":{ axis: new THREE.Vector3(0,0,1), condition: (c) => Math.round(c.position.z * 10) < 0, angle: -Math.PI/2 },
};

function animateFace(move, callback) {
    const config = axisMap[move];
    if(!config) { callback(); return; }

    const activeCubies = allCubies.filter(config.condition);
    
    // Create temporary group
    const group = new THREE.Group();
    scene.add(group);
    
    activeCubies.forEach(c => group.add(c));

    let currentAngle = 0;
    const step = config.angle / FRAMES;

    function animate() {
        group.setRotationFromAxisAngle(config.axis, currentAngle);
        currentAngle += step;
        
        if(Math.abs(currentAngle) < Math.abs(config.angle)) {
            requestAnimationFrame(animate);
        } else {
            // Fix exactly to 90 deg manually to avoid floating point issues
            group.setRotationFromAxisAngle(config.axis, config.angle);
            group.updateMatrixWorld();
            
            // Reattach to scene and apply transformations
            activeCubies.forEach(c => {
                c.applyMatrix4(group.matrixWorld);
                scene.add(c);
            });
            
            scene.remove(group);
            
            // Clean up positions to prevent drifting over multiple moves
            activeCubies.forEach(c => {
                c.position.x = Math.round(c.position.x * 100) / 100;
                c.position.y = Math.round(c.position.y * 100) / 100;
                c.position.z = Math.round(c.position.z * 100) / 100;
            });

            callback();
        }
    }
    animate();
}

function processQueue() {
    if (moveQueue.length === 0) {
        isAnimating = false;
        return;
    }
    isAnimating = true;
    const nextMove = moveQueue.shift();
    animateFace(nextMove, processQueue);
}

let updateTimeout;
function updateLiveDistance() {
    clearTimeout(updateTimeout);
    updateTimeout = setTimeout(() => {
        let solution = solveCubeAStar(logicalState);
        let distElem = document.getElementById("live-distance");
        if(distElem) {
            distElem.innerText = solution ? solution.length : "7+ (Limit)";
        }
    }, 50);
}

function queueMove(move) {
    logicalState = logicalState.applyMove(move);
    updateLiveDistance();
    moveQueue.push(move);
    if (!isAnimating) processQueue();
}

// --- UI INTERACTIONS ---
document.querySelectorAll('.move-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const move = e.target.getAttribute('data-move');
        queueMove(move);
    });
});

document.getElementById('scramble-btn').addEventListener('click', () => {
    const movesList = Object.keys(axisMap);
    // Scramble with exactly 6 random valid moves so A* solves it instantly!
    // Since we lack a giant heuristics database in JS, huge scrambles freeze A*.
    let lastMove = "";
    for(let i=0; i<6; i++) {
        let rnd = movesList[Math.floor(Math.random() * movesList.length)];
        while(rnd[0] === lastMove[0]) {
            rnd = movesList[Math.floor(Math.random() * movesList.length)];
        }
        lastMove = rnd;
        queueMove(rnd);
    }
});

document.getElementById('solve-btn').addEventListener('click', () => {
    const btn = document.getElementById('solve-btn');
    btn.textContent = "Solving...";
    btn.style.opacity = "0.7";
    
    // Slight timeout allows DOM to update "Solving" text before thread freezes 
    setTimeout(() => {
        const solution = solveCubeAStar(logicalState);
        btn.textContent = "Solve";
        btn.style.opacity = "1";
        
        const container = document.getElementById('solution-container');
        const textElem = document.getElementById('solution-text');
        const countElem = document.getElementById('solution-count');
        
        if (solution) {
            container.style.display = 'block';
            countElem.textContent = solution.length;
            textElem.textContent = solution.length > 0 ? "A* Solution: " + solution.join(' ') : "Already solved!";
            
            // Queue up the solved moves so it solves itself!
            solution.forEach(m => queueMove(m));
        } else {
            container.style.display = 'block';
            textElem.textContent = "Cube is scrambled beyond A* realtime depth limits (try Resetting and Scrambling again)!";
        }
    }, 50);
});

document.getElementById('reset-btn').addEventListener('click', () => {
    moveQueue = [];
    isAnimating = false;
    createRubiksCube();
    const sc = document.getElementById('solution-container');
    if(sc) sc.style.display = 'none';
});

// --- RENDER LOOP ---
window.addEventListener('resize', onWindowResize, false);
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();
