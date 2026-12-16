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
try {
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js");
} catch (error) {
    showFailure(`The 3D engine could not be loaded from the CDN. Check your connection and reload. ${error.message}`);
}

if (THREE) {
    const catalog = Array.isArray(window.BETA_CARS) ? window.BETA_CARS : [];
    const usableCars = catalog.filter((car) => car && car.id != null && car.name);

    if (!usableCars.length) {
        showFailure("The shared car catalog is unavailable. Check that cars-data.js loaded, then reload this page.");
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

        const parseNumbers = (value) => {
            if (typeof value === "number") {
                return Number.isFinite(value) ? [value] : [];
            }
            return String(value ?? "").match(/\d[\d,.]*/g)?.map((part) => Number(part.replaceAll(",", ""))).filter(Number.isFinite) ?? [];
        };

        const metric = (value, fallback, useLast = false) => {
            const values = parseNumbers(value);
            return values.length ? values[useLast ? values.length - 1 : 0] : fallback;
        };

        const selectedCarData = () => {
            const chosen = carRadios.find((input) => input.checked);
            return usableCars.find((item) => String(item.id) === chosen?.value) ?? usableCars[0];
        };

        const vehicleProfile = (data) => {
            const power = metric(data.power, 400);
            const estimatedTopSpeed = 180 + Math.sqrt(power) * 4.5;
            const topSpeed = Math.max(100, Math.min(480, metric(data.topSpeed, estimatedTopSpeed)));
            const accelerationText = String(data.acceleration ?? "");
            const reportedAcceleration = metric(accelerationText, 5, true);
            const accelerationTime = Math.max(1.5, Math.min(15,
                reportedAcceleration * (/0\s*[-–]\s*60\s*mph/i.test(accelerationText) ? 1.42 : 1)
            ));
            const handlingText = String(data.handling ?? "").toLowerCase();
            const handlingFallback = /track|precision|balanced|rally|torque control|rear-biased|chassis/.test(handlingText)
                ? 7
                : /straight-line|wide|substantial|high-speed stability/.test(handlingText) ? 5.2 : 6;
            const handling = Math.max(1, Math.min(10, metric(data.handling, handlingFallback)));
            const powerAssist = Math.max(0.7, Math.min(1.35, power / 500));
            const tractionAssist = /all-wheel/i.test(String(data.drivetrain ?? "")) ? 1.06 : 1;
            const acceleration = Math.max(2.4, Math.min(7.5,
                (100 / accelerationTime / 3.6) * 0.88 * powerAssist * tractionAssist
            ));
            return { topSpeed, acceleration, handling };
        };

        const renderCarChoices = () => {
            carList.replaceChildren();
            usableCars.forEach((data, index) => {
                const label = document.createElement("label");
                label.className = "car-choice";
                const input = document.createElement("input");
                input.type = "radio";
                input.name = "car";
                input.value = String(data.id);
                input.checked = index === 0;
                const imageFrame = document.createElement("span");
                imageFrame.className = "choice-image";
                if (data.image) {
                    const image = document.createElement("img");
                    image.src = data.image.toLowerCase().includes("racing master")
                        ? "assets/images/racing-master-screenshot.jpg"
                        : data.image;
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
                detail.textContent = [data.category, data.drivetrain].filter(Boolean).join(" / ") || "Road car";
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

        const addWheel = (parent, x, z, wheelMaterial, hubMaterial, frontWheels) => {
            const steeringPivot = new THREE.Group();
            steeringPivot.position.set(x, 0.39, z);
            const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 20), wheelMaterial);
            tire.rotation.z = Math.PI / 2;
            tire.castShadow = true;
            tire.receiveShadow = true;
            steeringPivot.add(tire);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.315, 16), hubMaterial);
            hub.rotation.z = Math.PI / 2;
            steeringPivot.add(hub);
            const wheel = { pivot: steeringPivot, tire, frontWheels };
            parent.add(steeringPivot);
            return wheel;
        };

        const buildCar = (data) => {
            if (car) {
                scene.remove(car.group);
                disposeObject(car.group);
            }
            const paint = new THREE.MeshStandardMaterial({
                color: data.color || "#c0c6c1",
                metalness: 0.67,
                roughness: 0.26
            });
            const darkPaint = new THREE.MeshStandardMaterial({ color: 0x172125, metalness: 0.42, roughness: 0.3 });
            const glass = new THREE.MeshPhysicalMaterial({ color: 0x18272e, metalness: 0.18, roughness: 0.12, transparent: true, opacity: 0.86 });
            const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x111416, roughness: 0.9 });
            const hubMaterial = new THREE.MeshStandardMaterial({ color: 0xaab2b0, metalness: 0.85, roughness: 0.24 });
            const brakeMaterial = new THREE.MeshStandardMaterial({ color: 0x540d0b, emissive: 0x220100 });
            const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xf6e9c2, emissive: 0xffd77b, emissiveIntensity: 1.2 });
            const group = new THREE.Group();
            const shell = new THREE.Group();
            group.add(shell);
            makeBox(shell, [2.05, 0.55, 4.5], [0, 0.65, 0], paint);
            makeBox(shell, [1.73, 0.15, 1.05], [0, 0.99, 1.38], paint);
            makeBox(shell, [1.58, 0.62, 1.9], [0, 1.13, -0.05], darkPaint);
            const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.66), glass);
            cabin.position.set(0, 1.17, -0.05);
            cabin.castShadow = true;
            shell.add(cabin);
            makeBox(shell, [1.82, 0.16, 0.44], [0, 0.85, -1.84], darkPaint);
            makeBox(shell, [2.08, 0.1, 0.52], [0, 0.74, 2.18], darkPaint);
            const rearSpoiler = makeBox(shell, [2.1, 0.09, 0.36], [0, 1.17, -2.05], paint);
            rearSpoiler.position.y = 1.2;
            const leftBrake = makeBox(shell, [0.58, 0.12, 0.055], [-0.62, 0.75, -2.27], brakeMaterial);
            const rightBrake = makeBox(shell, [0.58, 0.12, 0.055], [0.62, 0.75, -2.27], brakeMaterial);
            makeBox(shell, [0.38, 0.12, 0.055], [-0.7, 0.76, 2.27], headlightMaterial);
            makeBox(shell, [0.38, 0.12, 0.055], [0.7, 0.76, 2.27], headlightMaterial);
            const wheels = [
                addWheel(shell, -1.03, 1.38, tireMaterial, hubMaterial, true),
                addWheel(shell, 1.03, 1.38, tireMaterial, hubMaterial, true),
                addWheel(shell, -1.03, -1.42, tireMaterial, hubMaterial, false),
                addWheel(shell, 1.03, -1.42, tireMaterial, hubMaterial, false)
            ];
            scene.add(group);
            car = { group, shell, wheels, brakeLights: [leftBrake.material, rightBrake.material] };
            car.leftBrakeMesh = leftBrake;
            car.rightBrakeMesh = rightBrake;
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
            carModeDisplay.textContent = [data.category, data.drivetrain, data.year].filter(Boolean).join(" / ");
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
            speedDisplay.textContent = String(Math.round(speedKph)).padStart(3, "0");
            distanceDisplay.textContent = distanceKm.toFixed(2);
            gearDisplay.textContent = gear ? String(gear) : "N";
            rpmDisplay.textContent = String(Math.round(rpm / 100) * 100).padStart(4, "0");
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
            buildCar(selectedCarData());
            resetSession();
            const observer = new ResizeObserver(resize);
            observer.observe(sceneHost);
            window.addEventListener("resize", resize);
            resize();
            renderer.setAnimationLoop(renderFrame);
        }
    }
}
