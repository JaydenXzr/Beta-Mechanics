const stage = document.querySelector("#drive-canvas");
const errorPanel = document.querySelector("#game-error");

const showFailure = (message) => {
    errorPanel.textContent = message;
    errorPanel.hidden = false;
    document.querySelector("#drive-status").textContent = "UNAVAILABLE";
    document.querySelector("#drive-start").disabled = true;
    document.querySelector("#drive-again").disabled = true;
};

let THREE;
let GLTFLoader;
try {
    const [threeModule, loaderModule] = await Promise.all([
        import("three"),
        import("three/addons/loaders/GLTFLoader.js")
    ]);
    THREE = threeModule;
    GLTFLoader = loaderModule.GLTFLoader;
} catch (error) {
    showFailure(`The 3D engine or model loader could not be loaded. Check your connection and reload. ${error.message}`);
}

if (THREE && GLTFLoader) {
    const usableCars = (Array.isArray(window.BETA_DRIVE_MODELS) ? window.BETA_DRIVE_MODELS : [])
        .filter((model) => model && model.id && model.name && model.model && model.tuning);
    const loadedModels = new Map();
    let modelLoadError = "";
    if (usableCars.length) {
        try {
            const loader = new GLTFLoader();
            const modelPaths = [...new Set(usableCars.map((model) => model.model))];
            await Promise.all(modelPaths.map(async (path) => {
                const gltf = await loader.loadAsync(path);
                loadedModels.set(path, gltf.scene);
            }));
        } catch (error) {
            modelLoadError = error.message;
            usableCars.length = 0;
        }
    }

    if (!usableCars.length) {
        showFailure(modelLoadError
            ? `The generic CC0 3D car models could not be loaded. ${modelLoadError}`
            : "No verified CC0 3D car models are configured. Check drive-models.js and reload this page.");
    } else {
        const sceneHost = stage;
        const status = document.querySelector("#drive-status");
        const startButton = document.querySelector("#drive-start");
        const restartButton = document.querySelector("#drive-restart");
        const againButton = document.querySelector("#drive-again");
        const pauseButton = document.querySelector("#drive-pause");
        const resumeButton = document.querySelector("#drive-resume");
        const intro = document.querySelector("#game-intro");
        const finish = document.querySelector("#game-finish");
        const pausedOverlay = document.querySelector("#game-paused");
        const carList = document.querySelector("#car-choice-list");
        const cameraPicker = document.querySelector("#camera-mode");
        const routeDisplay = document.querySelector("#game-route-name");
        const carNameDisplay = document.querySelector("#console-car");
        const carModeDisplay = document.querySelector("#console-mode");
        const finishCopy = document.querySelector("#finish-copy");
        const speedDisplay = document.querySelector("#speed-value");
        const distanceDisplay = document.querySelector("#distance-value");
        const gearDisplay = document.querySelector("#gear-value");
        const rpmDisplay = document.querySelector("#rpm-value");
        const rpmMeter = document.querySelector(".rpm-meter");
        const speedUnitLabel = document.querySelector("#speed-unit-label");
        const speedUnitToggle = document.querySelector("#speed-unit-toggle");
        const bestSpeedDisplay = document.querySelector("#best-speed-value");
        const timeDisplay = document.querySelector("#time-value");
        const controls = { left: false, right: false, throttle: false, brake: false, handbrake: false };
        const keys = new Set();
        const routes = {
            "Coastal Run": {
                distance: 18.4,
                width: 14,
                palette: { sky: 0x8dbdca, ground: 0x617b53, fog: 0x9ab7b7, sun: 0xffe6b2 },
                points: [[-90, 0, -20], [-78, 1, 58], [-30, 0, 105], [36, 1, 94], [92, 0, 48], [80, 0, -25], [28, 1, -92], [-43, 0, -104]]
            },
            "Alpine Pass": {
                distance: 12.8,
                width: 12,
                palette: { sky: 0x9fbfc7, ground: 0x596c5b, fog: 0xb5c4c3, sun: 0xf3f0e2 },
                points: [[-85, 0, -24], [-58, 12, 49], [-10, 4, 105], [52, 18, 83], [92, 7, 29], [63, 23, -42], [6, 8, -108], [-56, 16, -89]]
            },
            "Night Circuit": {
                distance: 9.6,
                width: 13,
                palette: { sky: 0x171d37, ground: 0x252f35, fog: 0x272d43, sun: 0xc5d5ff },
                points: [[-82, 0, -18], [-72, 0, 44], [-30, 0, 82], [25, 1, 91], [78, 0, 55], [87, 0, 4], [59, 0, -58], [3, 0, -92], [-51, 0, -76]]
            }
        };
        const routeRadios = [...document.querySelectorAll('input[name="route"]')];
        const carRadios = [];
        let renderer;
        let scene;
        let camera;
        let car;
        let trackCurve;
        let trackLength = 1;
        let trackProgressDistance = 0;
        let route = routes["Coastal Run"];
        let routeName = "Coastal Run";
        let speed = 0;
        let lateralOffset = 0;
        let lateralVelocity = 0;
        let steering = 0;
        let distanceKm = 0;
        let elapsedSeconds = 0;
        let bestSpeedKph = 0;
        let speedUnit = "kmh";
        let active = false;
        let driveFinished = false;
        let lastFrameTime = 0;
        let orbitYaw = Math.PI;
        let orbitPitch = 0.23;
        let orbitDistance = 10;
        let orbitDragging = false;
        let lastPointerX = 0;
        let lastPointerY = 0;
        let braking = false;

        const selectedCarData = () => {
            const chosen = carRadios.find((input) => input.checked);
            return usableCars.find((item) => String(item.id) === chosen?.value) ?? usableCars[0];
        };

        const vehicleProfile = (data) => {
            const tuning = data.tuning;
            return {
                topSpeed: THREE.MathUtils.clamp(Number(tuning.topSpeedKph) || 220, 100, 480),
                acceleration: THREE.MathUtils.clamp(Number(tuning.acceleration) || 4, 2.4, 7.5),
                handling: THREE.MathUtils.clamp(Number(tuning.handling) || 6, 1, 10)
            };
        };

        const renderCarChoices = () => {
            carList.replaceChildren();
            const requestedCar = new URLSearchParams(window.location.search).get("car");
            const initialCar = usableCars.find((item) => item.id === requestedCar) || usableCars[0];
            usableCars.forEach((data) => {
                const label = document.createElement("label");
                label.className = "car-choice";
                const input = document.createElement("input");
                input.type = "radio";
                input.name = "car";
                input.value = String(data.id);
                input.checked = data.id === initialCar.id;
                const imageFrame = document.createElement("span");
                imageFrame.className = "choice-image";
                if (data.image) {
                    const image = document.createElement("img");
                    image.src = data.image;
                    image.alt = "";
                    image.loading = "lazy";
                    [image.width, image.height] = data.imageDimensions || [640, 400];
                    imageFrame.append(image);
                } else {
                    imageFrame.classList.add("choice-image-empty");
                    imageFrame.textContent = String(data.category ?? "BETA MECHANIC");
                }
                const copy = document.createElement("span");
                copy.className = "choice-copy";
                const title = document.createElement("strong");
                title.textContent = data.name;
                const detail = document.createElement("small");
                detail.textContent = [data.category, data.modelLabel, data.drivetrain].filter(Boolean).join(" / ");
                copy.append(title, detail);
                label.append(input, imageFrame, copy);
                carList.append(label);
                carRadios.push(input);
                input.addEventListener("change", resetSession);
            });
        };

        const selectedRouteName = () => routeRadios.find((input) => input.checked)?.value ?? "Coastal Run";
        const readInput = (action) => controls[action] || keys.has(action);

        const makeCanvasTexture = () => {
            const canvas = document.createElement("canvas");
            canvas.width = 512;
            canvas.height = 512;
            const context = canvas.getContext("2d");
            context.fillStyle = "#353a3c";
            context.fillRect(0, 0, canvas.width, canvas.height);
            let seed = 41;
            for (let index = 0; index < 18000; index += 1) {
                seed = (seed * 16807) % 2147483647;
                const shade = 38 + (seed % 34);
                context.fillStyle = `rgba(${shade},${shade},${shade},0.24)`;
                context.fillRect(seed % 512, (seed * 97) % 512, 2, 2);
            }
            context.fillStyle = "#d6d3c7";
            context.fillRect(31, 0, 8, 512);
            context.fillRect(473, 0, 8, 512);
            context.fillStyle = "#e9e3ce";
            for (let y = 16; y < 512; y += 96) {
                context.fillRect(253, y, 7, 49);
            }
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.wrapT = THREE.RepeatWrapping;
            texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
            return texture;
        };

        const makeRibbon = (curve, width, segments, offset = 0, yOffset = 0, colorize = false) => {
            const positions = [];
            const uvs = [];
            const colors = [];
            const indices = [];
            const length = curve.getLength();
            const side = new THREE.Vector3();
            for (let index = 0; index <= segments; index += 1) {
                const u = index / segments;
                const point = curve.getPointAt(u);
                const tangent = curve.getTangentAt(u);
                side.set(tangent.z, 0, -tangent.x).normalize();
                const left = point.clone().addScaledVector(side, offset - width / 2);
                const right = point.clone().addScaledVector(side, offset + width / 2);
                left.y += yOffset;
                right.y += yOffset;
                positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
                uvs.push(0, u * length / 18, 1, u * length / 18);
                if (colorize) {
                    const color = Math.floor(u * length / 5) % 2 ? new THREE.Color(0xe4ddca) : new THREE.Color(0xb6453d);
                    colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
                }
                if (index < segments) {
                    const base = index * 2;
                    indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
                }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
            if (colorize) {
                geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
            }
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            return geometry;
        };

        const addTrack = () => {
            trackCurve = new THREE.CatmullRomCurve3(
                route.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
                true,
                "catmullrom",
                0.35
            );
            trackLength = trackCurve.getLength();
            const segments = 720;
            const verge = new THREE.Mesh(
                makeRibbon(trackCurve, route.width + 12, segments, 0, -0.07),
                new THREE.MeshStandardMaterial({ color: route.palette.ground, roughness: 0.94, side: THREE.DoubleSide })
            );
            verge.receiveShadow = true;
            scene.add(verge);
            const road = new THREE.Mesh(
                makeRibbon(trackCurve, route.width, segments, 0, 0.015),
                new THREE.MeshStandardMaterial({
                    map: makeCanvasTexture(),
                    color: 0xffffff,
                    roughness: 0.91,
                    metalness: 0.04,
                    side: THREE.DoubleSide
                })
            );
            road.receiveShadow = true;
            scene.add(road);
            const curbs = new THREE.Mesh(
                makeRibbon(trackCurve, 1.1, segments, -(route.width / 2 + 0.55), 0.045, true),
                new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide })
            );
            const farCurb = new THREE.Mesh(
                makeRibbon(trackCurve, 1.1, segments, route.width / 2 + 0.55, 0.045, true),
                curbs.material
            );
            curbs.receiveShadow = true;
            farCurb.receiveShadow = true;
            scene.add(curbs, farCurb);
        };

        const makeBox = (parent, size, position, material, castShadow = true) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
            mesh.position.set(...position);
            mesh.castShadow = castShadow;
            mesh.receiveShadow = true;
            parent.add(mesh);
            return mesh;
        };

        const disposeObject = (root) => {
            const materials = new Set();
            const textures = new Set();
            root.traverse((object) => {
                object.geometry?.dispose();
                const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
                objectMaterials.filter(Boolean).forEach((material) => {
                    materials.add(material);
                    Object.values(material).forEach((value) => {
                        if (value?.isTexture) {
                            textures.add(value);
                        }
                    });
                });
            });
            textures.forEach((texture) => texture.dispose());
            materials.forEach((material) => material.dispose());
        };

        const addScenery = () => {
            const ground = new THREE.Mesh(
                new THREE.PlaneGeometry(1500, 1500),
                new THREE.MeshStandardMaterial({ color: route.palette.ground, roughness: 1 })
            );
            ground.rotation.x = -Math.PI / 2;
            ground.position.y = -10;
            ground.receiveShadow = true;
            scene.add(ground);
            const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x473b30, roughness: 1 });
            const leafMaterials = [0x34523e, 0x496348, 0x61744a].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
            const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xb1b5b4, metalness: 0.65, roughness: 0.4 });
            const lampGlow = new THREE.MeshStandardMaterial({ color: 0xf2dfa4, emissive: 0xffb94f, emissiveIntensity: 1.8 });
            const treeCount = routeName === "Night Circuit" ? 38 : 68;
            for (let index = 0; index < treeCount; index += 1) {
                const u = (index + 0.21) / treeCount;
                const point = trackCurve.getPointAt(u);
                const tangent = trackCurve.getTangentAt(u);
                const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
                const sign = index % 2 ? 1 : -1;
                const offset = route.width / 2 + 11 + (index % 4) * 3.8;
                const group = new THREE.Group();
                group.position.copy(point).addScaledVector(side, sign * offset);
                if (routeName === "Night Circuit") {
                    makeBox(group, [0.18, 5.4, 0.18], [0, 2.7, 0], lampMaterial);
                    makeBox(group, [0.18, 0.18, 2.4], [0, 5.3, 1.05], lampMaterial);
                    makeBox(group, [0.42, 0.16, 0.45], [0, 5.2, 2], lampGlow);
                } else {
                    const scale = 0.75 + (index % 5) * 0.12;
                    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.3 * scale, 7), trunkMaterial);
                    trunk.position.y = 1.65 * scale;
                    trunk.castShadow = true;
                    group.add(trunk);
                    const leaves = new THREE.Mesh(
                        new THREE.ConeGeometry(1.7 * scale, 5.4 * scale, 7),
                        leafMaterials[index % leafMaterials.length]
                    );
                    leaves.position.y = 5 * scale;
                    leaves.castShadow = true;
                    group.add(leaves);
                }
                scene.add(group);
            }
        };

        const disposeModelMaterials = (root) => {
            const materials = new Set();
            root.traverse((object) => {
                const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
                objectMaterials.filter(Boolean).forEach((material) => materials.add(material));
            });
            materials.forEach((material) => material.dispose());
        };

        const buildCar = (data) => {
            if (car) {
                scene.remove(car.group);
                disposeModelMaterials(car.modelRoot);
                car.brakeMeshes.forEach((mesh) => mesh.geometry.dispose());
                car.brakeLights[0].dispose();
            }

            const group = new THREE.Group();
            const shell = new THREE.Group();
            const modelRoot = loadedModels.get(data.model).clone(true);
            const wheels = [];
            modelRoot.traverse((object) => {
                if (!object.isMesh) return;
                object.castShadow = true;
                object.receiveShadow = true;
                object.material = Array.isArray(object.material)
                    ? object.material.map((material) => material.clone())
                    : object.material.clone();
                if (/wheel-/i.test(object.name)) {
                    wheels.push({
                        pivot: object,
                        tire: object,
                        frontWheels: /wheel-front/i.test(object.name)
                    });
                }
            });

            const bounds = new THREE.Box3().setFromObject(modelRoot);
            const size = bounds.getSize(new THREE.Vector3());
            const center = bounds.getCenter(new THREE.Vector3());
            const scale = 2 / size.x;
            modelRoot.scale.setScalar(scale);
            modelRoot.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
            shell.add(modelRoot);
            group.add(shell);

            const bodyWidth = size.x * scale;
            const bodyLength = size.z * scale;
            const bodyHeight = size.y * scale;
            const brakeMaterial = new THREE.MeshStandardMaterial({ color: 0x540d0b, emissive: 0x220100 });
            const leftBrake = makeBox(
                shell,
                [bodyWidth * 0.18, bodyHeight * 0.07, 0.05],
                [-bodyWidth * 0.28, bodyHeight * 0.42, -bodyLength / 2],
                brakeMaterial
            );
            const rightBrake = makeBox(
                shell,
                [bodyWidth * 0.18, bodyHeight * 0.07, 0.05],
                [bodyWidth * 0.28, bodyHeight * 0.42, -bodyLength / 2],
                brakeMaterial
            );
            scene.add(group);
            car = {
                group,
                shell,
                modelRoot,
                wheels,
                brakeLights: [brakeMaterial],
                brakeMeshes: [leftBrake, rightBrake]
            };
        };

        const updateCarPosition = (delta) => {
            const progress = ((trackProgressDistance % trackLength) + trackLength) % trackLength / trackLength;
            const point = trackCurve.getPointAt(progress);
            const tangent = trackCurve.getTangentAt(progress);
            const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
            const position = point.clone().addScaledVector(side, lateralOffset);
            car.group.position.set(position.x, position.y, position.z);
            const yaw = Math.atan2(tangent.x, tangent.z);
            car.group.rotation.y = yaw + steering * 0.075 + lateralVelocity * 0.014;
            car.wheels.forEach(({ pivot, tire, frontWheels }) => {
                if (frontWheels) {
                    pivot.rotation.y = steering * 0.38;
                }
                tire.rotation.x -= speed * delta * 0.62;
            });
            const brakeGlow = braking ? 3.6 : 0.28;
            car.brakeLights.forEach((material) => {
                material.emissive.setHex(braking ? 0xff160b : 0x220100);
                material.emissiveIntensity = brakeGlow;
            });
        };

        const setupScene = () => {
            scene = new THREE.Scene();
            scene.background = new THREE.Color(route.palette.sky);
            scene.fog = new THREE.Fog(route.palette.fog, 180, 640);
            camera = new THREE.PerspectiveCamera(64, 1, 0.1, 1400);
            camera.position.set(0, 6, -12);
            const hemisphere = new THREE.HemisphereLight(route.palette.sun, route.palette.ground, 2.1);
            scene.add(hemisphere);
            const sun = new THREE.DirectionalLight(route.palette.sun, routeName === "Night Circuit" ? 1.25 : 3.1);
            sun.position.set(-80, 140, 55);
            sun.castShadow = true;
            sun.shadow.mapSize.set(2048, 2048);
            sun.shadow.camera.left = -180;
            sun.shadow.camera.right = 180;
            sun.shadow.camera.top = 180;
            sun.shadow.camera.bottom = -180;
            sun.shadow.bias = -0.00015;
            scene.add(sun);
            if (routeName === "Night Circuit") {
                const moon = new THREE.DirectionalLight(0x9bb7ff, 1.1);
                moon.position.set(90, 100, -90);
                scene.add(moon);
            }
            addTrack();
            addScenery();
        };

        const applyRoute = (name) => {
            routeName = routes[name] ? name : "Coastal Run";
            route = routes[routeName];
            routeDisplay.textContent = routeName.toUpperCase();
            if (!renderer) {
                return;
            }
            if (car) {
                scene.remove(car.group);
            }
            disposeObject(scene);
            scene.clear();
            setupScene();
            if (car) {
                scene.add(car.group);
                updateCarPosition(0);
            }
        };

        const resetSession = () => {
            if (!renderer || !carRadios.length) {
                return;
            }
            active = false;
            driveFinished = false;
            speed = 0;
            lateralOffset = 0;
            lateralVelocity = 0;
            steering = 0;
            distanceKm = 0;
            elapsedSeconds = 0;
            bestSpeedKph = 0;
            trackProgressDistance = 0;
            braking = false;
            keys.clear();
            Object.keys(controls).forEach((key) => { controls[key] = false; });
            intro.hidden = false;
            finish.hidden = true;
            pausedOverlay.hidden = true;
            pauseButton.hidden = true;
            pauseButton.textContent = "Pause drive Ⅱ";
            const data = selectedCarData();
            buildCar(data);
            carNameDisplay.textContent = data.name;
            carModeDisplay.textContent = [data.category, data.modelLabel, data.drivetrain, data.source].filter(Boolean).join(" / ");
            status.textContent = "ENGINE OFF";
            if (selectedRouteName() !== routeName) {
                applyRoute(selectedRouteName());
            }
            refreshHud();
            updateCarPosition(0);
        };

        const refreshHud = () => {
            const profile = vehicleProfile(selectedCarData());
            const speedKph = speed * 3.6;
            const gear = speedKph < 2 ? 0 : Math.min(7, Math.max(1, Math.ceil(speedKph / (profile.topSpeed / 7))));
            const band = profile.topSpeed / 7;
            const rpm = speedKph < 2 ? 850 : 900 + Math.min(1, (speedKph % band) / band) * 5900;
            bestSpeedKph = Math.max(bestSpeedKph, speedKph);
            speedDisplay.textContent = String(Math.round(speedUnit === "mph" ? speedKph / 1.60934 : speedKph)).padStart(3, "0");
            const unitLabel = speedUnit === "mph" ? "MPH" : "KM/H";
            const nextUnit = speedUnit === "mph" ? "Switch to KM/H" : "Switch to MPH";
            const nextUnitAria = `Switch speed units to ${speedUnit === "mph" ? "kilometres per hour" : "miles per hour"}`;
            if (speedUnitLabel.textContent !== unitLabel) speedUnitLabel.textContent = unitLabel;
            if (speedUnitToggle.textContent !== nextUnit) speedUnitToggle.textContent = nextUnit;
            if (speedUnitToggle.getAttribute("aria-label") !== nextUnitAria) speedUnitToggle.setAttribute("aria-label", nextUnitAria);
            distanceDisplay.textContent = distanceKm.toFixed(2);
            gearDisplay.textContent = gear ? String(gear) : "N";
            rpmDisplay.textContent = String(Math.round(rpm / 100) * 100).padStart(4, "0");
            bestSpeedDisplay.textContent = String(Math.round(bestSpeedKph)).padStart(3, "0");
            rpmMeter.setAttribute("aria-valuenow", String(Math.round(rpm)));
            rpmMeter.querySelector("[data-rpm-fill]").style.width = `${Math.min(100, rpm / 6800 * 100)}%`;
            const minutes = Math.floor(elapsedSeconds / 60).toString().padStart(2, "0");
            const seconds = Math.floor(elapsedSeconds % 60).toString().padStart(2, "0");
            timeDisplay.textContent = `${minutes}:${seconds}`;
        };

        const startDrive = () => {
            if (driveFinished) {
                resetSession();
            }
            active = true;
            intro.hidden = true;
            finish.hidden = true;
            pausedOverlay.hidden = true;
            pauseButton.hidden = false;
            status.textContent = "ON THE ROAD";
            sceneHost.focus({ preventScroll: true });
        };

        const pauseDrive = () => {
            if (!active && !pausedOverlay.hidden) {
                active = true;
                pausedOverlay.hidden = true;
                pauseButton.textContent = "Pause drive Ⅱ";
                status.textContent = "ON THE ROAD";
            } else if (active) {
                active = false;
                pausedOverlay.hidden = false;
                pauseButton.textContent = "Resume drive ▶";
                status.textContent = "PAUSED";
                keys.clear();
                Object.keys(controls).forEach((key) => { controls[key] = false; });
            }
        };

        const completeDrive = () => {
            active = false;
            driveFinished = true;
            speed = 0;
            finish.hidden = false;
            pauseButton.hidden = true;
            status.textContent = "ROUTE COMPLETE";
            finishCopy.textContent = `${selectedCarData().name} / ${routeName} / ${distanceKm.toFixed(2)} km in ${timeValue()}. Take another run and find a cleaner line.`;
            refreshHud();
        };

        const timeValue = () => `${Math.floor(elapsedSeconds / 60).toString().padStart(2, "0")}:${Math.floor(elapsedSeconds % 60).toString().padStart(2, "0")}`;

        const updatePhysics = (delta) => {
            if (!active) {
                return;
            }
            const data = selectedCarData();
            const profile = vehicleProfile(data);
            const throttle = readInput("throttle");
            const handbrake = readInput("handbrake");
            braking = readInput("brake") || handbrake;
            const steerInput = Number(readInput("right")) - Number(readInput("left"));
            const maxSpeed = profile.topSpeed / 3.6;
            if (throttle) {
                speed += profile.acceleration * delta;
            } else {
                speed -= (0.75 + speed * 0.045) * delta;
            }
            if (readInput("brake")) {
                speed -= 13.5 * delta;
            }
            if (handbrake) {
                speed -= 4.5 * delta;
            }
            speed = THREE.MathUtils.clamp(speed, 0, maxSpeed);
            steering += (steerInput - steering) * Math.min(1, delta * 7.5);
            const turnGrip = profile.handling / 6;
            lateralVelocity += steerInput * (1.7 + speed * 0.19) * turnGrip * delta;
            if (handbrake) {
                lateralVelocity += steerInput * speed * 0.28 * delta;
            }
            lateralVelocity *= Math.exp(-(handbrake ? 0.24 : 1.8) * delta);
            lateralOffset += lateralVelocity * delta;
            const roadEdge = route.width / 2 - 1.1;
            const offTrack = Math.abs(lateralOffset) > roadEdge;
            if (offTrack) {
                speed = Math.max(0, speed - (7 + speed * 0.4) * delta);
                lateralVelocity *= Math.exp(-1.1 * delta);
                status.textContent = "OFF TRACK — RECOVER";
            } else if (speed > 0) {
                status.textContent = "ON THE ROAD";
            }
            lateralOffset = THREE.MathUtils.clamp(lateralOffset, -route.width / 2 - 5, route.width / 2 + 5);
            const traveledMeters = speed * delta;
            trackProgressDistance += traveledMeters;
            distanceKm += traveledMeters / 1000;
            elapsedSeconds += delta;
            if (distanceKm >= route.distance) {
                distanceKm = route.distance;
                completeDrive();
            }
        };

        const cameraTarget = (delta) => {
            const carPosition = car.group.position;
            const yaw = car.group.rotation.y;
            let position;
            let lookAt;
            if (cameraPicker.value === "hood") {
                position = car.group.localToWorld(new THREE.Vector3(0, 1.45, 1.35));
                lookAt = car.group.localToWorld(new THREE.Vector3(0, 1.1, 20));
            } else if (cameraPicker.value === "orbit") {
                const horizontal = Math.cos(orbitPitch) * orbitDistance;
                position = new THREE.Vector3(
                    carPosition.x + Math.sin(orbitYaw + yaw) * horizontal,
                    carPosition.y + Math.sin(orbitPitch) * orbitDistance + 1,
                    carPosition.z + Math.cos(orbitYaw + yaw) * horizontal
                );
                lookAt = carPosition.clone().add(new THREE.Vector3(0, 0.8, 0));
            } else {
                position = car.group.localToWorld(new THREE.Vector3(0, 5.1, -11.8));
                lookAt = car.group.localToWorld(new THREE.Vector3(0, 1.1, 8));
            }
            camera.position.lerp(position, 1 - Math.exp(-Math.max(delta, 0.016) * 4.4));
            camera.lookAt(lookAt);
        };

        const renderFrame = (timestamp) => {
            const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
            lastFrameTime = timestamp;
            updatePhysics(delta);
            updateCarPosition(delta);
            cameraTarget(delta);
            refreshHud();
            renderer.render(scene, camera);
        };

        const resize = () => {
            const bounds = sceneHost.getBoundingClientRect();
            if (!renderer || bounds.width <= 0 || bounds.height <= 0) {
                return;
            }
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
            renderer.setPixelRatio(pixelRatio);
            renderer.setSize(bounds.width, bounds.height, false);
            camera.aspect = bounds.width / bounds.height;
            camera.updateProjectionMatrix();
        };

        const keyMap = {
            arrowleft: "left", a: "left",
            arrowright: "right", d: "right",
            arrowup: "throttle", w: "throttle",
            arrowdown: "brake", s: "brake",
            " ": "handbrake"
        };

        document.addEventListener("keydown", (event) => {
            if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) {
                return;
            }
            const key = event.key.toLowerCase();
            if (key === "c" && !event.repeat) {
                const modes = [...cameraPicker.options].map((option) => option.value);
                cameraPicker.selectedIndex = (cameraPicker.selectedIndex + 1) % modes.length;
                cameraPicker.dispatchEvent(new Event("change", { bubbles: true }));
                return;
            }
            if (event.code === "Space") {
                event.preventDefault();
                if (active) {
                    keys.add("handbrake");
                }
                return;
            }
            if ((key === "p" || event.code === "Escape") && (active || !pausedOverlay.hidden) && !event.repeat) {
                event.preventDefault();
                pauseDrive();
            } else if (keyMap[key]) {
                event.preventDefault();
                keys.add(keyMap[key]);
            }
        });

        document.addEventListener("keyup", (event) => {
            const action = keyMap[event.key.toLowerCase()];
            if (action) {
                keys.delete(action);
            }
        });

        window.addEventListener("blur", () => {
            keys.clear();
            Object.keys(controls).forEach((key) => { controls[key] = false; });
        });

        document.querySelectorAll(".drive-control").forEach((button) => {
            const action = button.dataset.control;
            const release = () => { controls[action] = false; };
            button.addEventListener("pointerdown", (event) => {
                event.preventDefault();
                controls[action] = true;
                button.setPointerCapture(event.pointerId);
            });
            ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => button.addEventListener(name, release));
        });

        sceneHost.addEventListener("pointerdown", (event) => {
            if (cameraPicker.value === "orbit" && event.button === 0) {
                orbitDragging = true;
                lastPointerX = event.clientX;
                lastPointerY = event.clientY;
                sceneHost.setPointerCapture(event.pointerId);
            }
        });
        sceneHost.addEventListener("pointermove", (event) => {
            if (!orbitDragging) {
                return;
            }
            orbitYaw -= (event.clientX - lastPointerX) * 0.008;
            orbitPitch = THREE.MathUtils.clamp(orbitPitch + (event.clientY - lastPointerY) * 0.006, -0.05, 1.05);
            lastPointerX = event.clientX;
            lastPointerY = event.clientY;
        });
        ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
            sceneHost.addEventListener(name, () => { orbitDragging = false; });
        });
        sceneHost.addEventListener("wheel", (event) => {
            if (cameraPicker.value === "orbit") {
                event.preventDefault();
                orbitDistance = THREE.MathUtils.clamp(orbitDistance + event.deltaY * 0.012, 6.5, 24);
            }
        }, { passive: false });

        startButton.addEventListener("click", startDrive);
        againButton.addEventListener("click", () => {
            resetSession();
            startDrive();
        });
        pauseButton.addEventListener("click", pauseDrive);
        resumeButton.addEventListener("click", pauseDrive);
        restartButton.addEventListener("click", resetSession);
        document.querySelector("#drive-reset").addEventListener("click", () => {
            carRadios[0].checked = true;
            routeRadios[0].checked = true;
            resetSession();
        });
        routeRadios.forEach((input) => input.addEventListener("change", () => {
            applyRoute(selectedRouteName());
            resetSession();
        }));
        cameraPicker.addEventListener("change", () => {
            orbitYaw = Math.PI;
            orbitPitch = 0.23;
        });
        speedUnitToggle.addEventListener("click", () => {
            speedUnit = speedUnit === "kmh" ? "mph" : "kmh";
            refreshHud();
        });
        sceneHost.addEventListener("contextmenu", (event) => event.preventDefault());

        renderCarChoices();
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        } catch (error) {
            showFailure(`WebGL could not be initialized in this browser. Enable WebGL or use a supported browser. ${error.message}`);
        }

        if (renderer) {
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.08;
            renderer.domElement.setAttribute("aria-hidden", "true");
            sceneHost.append(renderer.domElement);
            routeName = selectedRouteName();
            route = routes[routeName] ?? routes["Coastal Run"];
            routeDisplay.textContent = routeName.toUpperCase();
            setupScene();
            resetSession();
            const observer = new ResizeObserver(resize);
            observer.observe(sceneHost);
            window.addEventListener("resize", resize);
            resize();
            renderer.setAnimationLoop(renderFrame);
        }
    }
}
