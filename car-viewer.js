(() => {
    const dialog = document.querySelector("[data-car-viewer]");
    if (!dialog) return;

    const stage = dialog.querySelector("[data-viewer-stage]");
    const status = dialog.querySelector("[data-viewer-status]");
    const title = dialog.querySelector("[data-viewer-title]");
    const colorByName = { blue: "#4b7899", red: "#d9473f", black: "#24262a", white: "#ddd9d0", silver: "#b8bec4", gray: "#8d9297", grey: "#8d9297" };
    let enginePromise;
    let engine = null;
    let selectedCar = null;
    let opener = null;
    let animationFrame = 0;

    const engineModules = () => enginePromise ||= Promise.all([
        import("three"),
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/controls/OrbitControls.js")
    ]).then(([THREE, { GLTFLoader }, { OrbitControls }]) => ({ THREE, GLTFLoader, OrbitControls }));

    const modelFor = (car) => {
        const entry = window.BETA_DRIVE_MODELS?.find((model) => model.id === car.id);
        if (entry?.model) return entry.model;
        const category = `${car.category || ""} ${car.gameRoster?.type || ""}`.toLowerCase();
        if (/suv/.test(category)) return "assets/models/kenney-car-kit/suv-luxury.glb";
        if (/rally|jdm|hatchback/.test(category)) return "assets/models/kenney-car-kit/hatchback-sports.glb";
        if (/muscle|sedan|electric|saloon/.test(category)) return "assets/models/kenney-car-kit/sedan-sports.glb";
        return "assets/models/kenney-car-kit/race.glb";
    };

    const setStatus = (message, error = false) => {
        status.textContent = message;
        status.dataset.error = String(error);
    };

    const disposeModel = (object) => {
        object?.traverse((node) => {
            if (!node.isMesh) return;
            (Array.isArray(node.material) ? node.material : [node.material]).forEach((material) => material?.dispose());
        });
    };

    const setupEngine = async () => {
        if (engine) return engine;
        const { THREE, GLTFLoader, OrbitControls } = await engineModules();
        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#11171d");
        scene.fog = new THREE.Fog("#11171d", 18, 48);
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
        camera.position.set(5.8, 3.7, 7.5);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.domElement.setAttribute("aria-label", "Interactive 3D car model. Drag to orbit, pinch or scroll to zoom.");
        stage.replaceChildren(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xdce8ff, 0x20232a, 2.1));
        const key = new THREE.DirectionalLight(0xfff1d6, 3.1);
        key.position.set(4, 8, 5);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        scene.add(key);
        const rim = new THREE.PointLight(0x8375ed, 35, 30);
        rim.position.set(-5, 3, -3);
        scene.add(rim);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: 0x181e24, metalness: 0.45, roughness: 0.36 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.04;
        floor.receiveShadow = true;
        scene.add(floor);
        const grid = new THREE.GridHelper(36, 36, 0x4a5260, 0x303640);
        grid.position.y = -0.025;
        scene.add(grid);
        const turntable = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.5, 0.08, 96), new THREE.MeshStandardMaterial({ color: 0x242b32, metalness: 0.66, roughness: 0.28 }));
        turntable.position.y = 0.04;
        turntable.receiveShadow = true;
        turntable.castShadow = true;
        scene.add(turntable);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.39, 0.018, 8, 128), new THREE.MeshBasicMaterial({ color: 0x8273e8 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.09;
        scene.add(ring);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.065;
        controls.minDistance = 3.8;
        controls.maxDistance = 13;
        controls.maxPolarAngle = Math.PI * 0.48;
        controls.target.set(0, 0.62, 0);
        const loader = new GLTFLoader();
        const modelCache = new Map();
        const resize = () => {
            const width = Math.max(1, stage.clientWidth);
            const height = Math.max(1, stage.clientHeight);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
        resize();
        engine = { THREE, scene, camera, renderer, controls, loader, modelCache, resizeObserver, turntable, root: null, paintMeshes: [], lights: [], lampMaterials: [], aero: null, spin: false, spinRoot: null, wireframe: false, blueprint: false };
        return engine;
    };

    const addModel = async (car) => {
        const state = await setupEngine();
        if (state.root) {
            state.scene.remove(state.root);
            disposeModel(state.root);
            state.root = null;
        }
        state.paintMeshes = [];
        state.lights.forEach((light) => state.scene.remove(light));
        state.lights = [];
        state.lampMaterials = [];
        state.aero && state.scene.remove(state.aero);
        state.aero = null;
        state.spinRoot = null;
        const path = modelFor(car);
        setStatus(`Loading local CC0 ${car.category || "vehicle"} model…`);
        try {
            let source = state.modelCache.get(path);
            if (!source) {
                const gltf = await state.loader.loadAsync(path);
                source = gltf.scene;
                state.modelCache.set(path, source);
            }
            const root = source.clone(true);
            root.traverse((node) => {
                if (!node.isMesh) return;
                node.castShadow = true;
                node.receiveShadow = true;
                const original = Array.isArray(node.material) ? node.material : [node.material];
                const materials = original.map((material) => material.clone());
                node.material = Array.isArray(node.material) ? materials : materials[0];
                if (node.name.toLowerCase() === "body") state.paintMeshes.push(...materials);
            });
            const bounds = new state.THREE.Box3().setFromObject(root);
            const dimensions = bounds.getSize(new state.THREE.Vector3());
            const center = bounds.getCenter(new state.THREE.Vector3());
            const scale = 3.7 / Math.max(dimensions.x, dimensions.z, 0.01);
            root.scale.setScalar(scale);
            root.position.set(-center.x * scale, 0.12 - bounds.min.y * scale, -center.z * scale);
            const pivot = new state.THREE.Group();
            pivot.add(root);
            state.scene.add(pivot);
            state.root = pivot;
            state.spinRoot = pivot;

            const body = state.paintMeshes[0];
            if (body) {
                body.map = null;
                body.color.set(colorByName[String(car.color || "").toLowerCase()] || "#787f88");
                body.metalness = 0.72;
                body.roughness = 0.24;
                body.needsUpdate = true;
            }
            const THREE = state.THREE;
            const wing = new THREE.Group();
            wing.position.set(0, 0.76, -1.24);
            const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.075, 0.25), new THREE.MeshStandardMaterial({ color: 0x242a30, metalness: 0.55, roughness: 0.28 }));
            blade.position.y = 0.22;
            blade.castShadow = true;
            wing.add(blade);
            for (const x of [-0.48, 0.48]) {
                const support = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.06), blade.material);
                support.position.set(x, 0.11, 0);
                wing.add(support);
            }
            pivot.add(wing);
            state.aero = wing;
            const lamps = new THREE.Group();
            const headMat = new THREE.MeshStandardMaterial({ color: 0xcbe7ff, emissive: 0x4f91d6, emissiveIntensity: 0, roughness: 0.2 });
            const tailMat = new THREE.MeshStandardMaterial({ color: 0xff3939, emissive: 0x9d0909, emissiveIntensity: 0.12, roughness: 0.24 });
            state.lampMaterials.push(headMat, tailMat);
            for (const z of [1.48, -1.48]) {
                for (const x of [-0.56, 0.56]) {
                    const front = z > 0;
                    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.035), front ? headMat : tailMat);
                    lamp.position.set(x, 0.48, z);
                    pivot.add(lamp);
                    if (front) {
                        const glow = new THREE.PointLight(0xb7dfff, 0, 3.2);
                        glow.position.set(x, 0.55, z + 0.1);
                        pivot.add(glow);
                        state.lights.push(glow);
                    }
                }
            }
            state.paintMeshes.forEach((material) => { if (material !== body) material.color.multiplyScalar(0.88); });
            setStatus(`Generic CC0 ${car.category || "vehicle"} model loaded. Drag to orbit; pinch or scroll to zoom.`);
            applyFinish(state);
            return true;
        } catch (error) {
            setStatus(`The local 3D model could not load (${error.message}). The photo view remains available.`, true);
            stage.replaceChildren();
            if (car.image) {
                const image = document.createElement("img");
                image.src = car.image;
                image.alt = `${car.name} photo fallback`;
                image.className = "viewer-photo-fallback";
                stage.append(image);
            }
            return false;
        }
    };

    function applyFinish(state) {
        const kind = dialog.dataset.finish || "gloss";
        state.root?.traverse((node) => {
            if (!node.isMesh) return;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => {
                material.userData.viewerBaseColor ||= material.color?.getHexString();
                if (material.userData.viewerBaseColor) material.color.set(`#${material.userData.viewerBaseColor}`);
                material.wireframe = kind === "wireframe";
                if (kind === "blueprint") {
                    material.color.set("#84bfff");
                    material.emissive?.set("#173c68");
                    material.emissiveIntensity = 0.65;
                    material.transparent = true;
                    material.opacity = 0.86;
                } else {
                    material.emissive?.set("#000000");
                    material.emissiveIntensity = 0;
                    material.transparent = false;
                    material.opacity = 1;
                }
                material.needsUpdate = true;
            });
        });
    }

    const render = () => {
        if (!engine || !dialog.open) return;
        animationFrame = requestAnimationFrame(render);
        if (engine.spin && engine.spinRoot) engine.spinRoot.rotation.y += 0.004;
        engine.controls.update();
        engine.renderer.render(engine.scene, engine.camera);
    };

    const cameraPresets = {
        front: [5.8, 3.7, 7.5], side: [8.5, 2.8, 0], rear: [-6.2, 3.3, -7.5], top: [0.15, 11.5, 0.2]
    };
    const open = async (carId, trigger) => {
        const car = window.BETA_CARS?.find((item) => item.id === carId);
        if (!car) return;
        selectedCar = car;
        opener = trigger || document.activeElement;
        title.textContent = car.name;
        dialog.dataset.carId = car.id;
        dialog.dataset.finish = "gloss";
        dialog.querySelectorAll('[data-view-finish]').forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.viewFinish === "gloss")));
        dialog.showModal();
        try {
            const state = await setupEngine();
            state.resizeObserver && state.renderer.setSize(stage.clientWidth, stage.clientHeight, false);
            state.camera.position.set(...cameraPresets.front);
            state.controls.target.set(0, 0.65, 0);
            state.controls.update();
            const loaded = await addModel(car);
            cancelAnimationFrame(animationFrame);
            if (loaded) render();
        } catch (error) {
            setStatus(`3D studio unavailable: ${error.message}. You can still use the photo view.`, true);
            stage.replaceChildren();
            if (selectedCar?.image) {
                const image = document.createElement("img");
                image.src = selectedCar.image;
                image.alt = `${selectedCar.name} photo fallback`;
                image.className = "viewer-photo-fallback";
                stage.append(image);
            }
        }
    };

    document.addEventListener("click", (event) => {
        const viewButton = event.target.closest("[data-view-car]");
        if (viewButton) {
            event.preventDefault();
            if (document.querySelector(".image-dialog")?.open) document.querySelector(".image-dialog").close();
            open(viewButton.dataset.viewCar, viewButton);
            return;
        }
        if (event.target.closest("[data-lightbox-view]")) {
            const id = document.querySelector(".image-dialog")?.dataset.activeCar;
            if (id) {
                document.querySelector(".image-dialog").close();
                open(id, event.target.closest("[data-lightbox-view]"));
            }
        }
    });
    dialog.querySelector("[data-viewer-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
        cancelAnimationFrame(animationFrame);
        if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    dialog.querySelectorAll("[data-view-camera]").forEach((button) => button.addEventListener("click", () => {
        if (!engine) return;
        engine.camera.position.set(...cameraPresets[button.dataset.viewCamera]);
        engine.controls.target.set(0, button.dataset.viewCamera === "top" ? 0 : 0.65, 0);
        engine.controls.update();
    }));
    dialog.querySelectorAll("[data-view-paint]").forEach((button) => button.addEventListener("click", () => {
        engine?.paintMeshes.forEach((material) => {
            if (material.map === null) {
                material.userData.viewerBaseColor = button.dataset.viewPaint.replace("#", "");
                material.color.set(button.dataset.viewPaint);
            }
        });
        if (engine) applyFinish(engine);
    }));
    dialog.querySelectorAll("[data-view-finish]").forEach((button) => button.addEventListener("click", () => {
        dialog.dataset.finish = button.dataset.viewFinish;
        dialog.querySelectorAll("[data-view-finish]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        if (engine) applyFinish(engine);
    }));
    dialog.querySelector("[data-view-turntable]").addEventListener("click", (event) => {
        if (!engine) return;
        engine.spin = !engine.spin;
        event.currentTarget.setAttribute("aria-pressed", String(engine.spin));
    });
    dialog.querySelector("[data-view-aero]").addEventListener("click", (event) => {
        if (!engine?.aero) return;
        const on = event.currentTarget.getAttribute("aria-pressed") !== "true";
        event.currentTarget.setAttribute("aria-pressed", String(on));
        engine.aero.rotation.x = on ? -0.28 : 0;
    });
    dialog.querySelector("[data-view-lights]").addEventListener("click", (event) => {
        if (!engine) return;
        const on = event.currentTarget.getAttribute("aria-pressed") !== "true";
        event.currentTarget.setAttribute("aria-pressed", String(on));
        engine.lights.forEach((light) => { light.intensity = on ? 7 : 0; });
        engine.lampMaterials.forEach((material, index) => { material.emissiveIntensity = on ? (index === 0 ? 2.5 : 1.6) : (index === 0 ? 0 : 0.12); });
    });
})();
