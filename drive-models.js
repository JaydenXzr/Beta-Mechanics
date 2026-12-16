(() => {
    const bodyModels = {
        racer: {
            model: "assets/models/kenney-car-kit/race.glb",
            label: "Generic 3D track racer"
        },
        hatchback: {
            model: "assets/models/kenney-car-kit/hatchback-sports.glb",
            label: "Generic 3D sports hatchback"
        },
        sedan: {
            model: "assets/models/kenney-car-kit/sedan-sports.glb",
            label: "Generic 3D sports sedan"
        },
        suv: {
            model: "assets/models/kenney-car-kit/suv-luxury.glb",
            label: "Generic 3D SUV"
        }
    };
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const numberFrom = (value) => Number(String(value ?? "").replace(/,/g, "").match(/\d+(?:\.\d+)?/)?.[0]) || 0;
    const bodyFor = (car) => {
        const category = `${car.category || ""} ${car.gameRoster?.type || ""}`.toLocaleLowerCase();
        if (/\bsuv\b/.test(category)) return bodyModels.suv;
        if (/rally|jdm|hatchback/.test(category)) return bodyModels.hatchback;
        if (/muscle|sedan|electric|saloon/.test(category)) return bodyModels.sedan;
        return bodyModels.racer;
    };
    const powerFor = (car) => numberFrom(car.power) || numberFrom(car.gameRoster?.maxPerf) || 450;
    const speedFor = (car, power, index) => {
        const supplied = String(car.topSpeed || "");
        const matched = supplied.match(/(\d+(?:\.\d+)?)\s*(km\/h|mph)\b/i);
        if (matched) {
            const value = Number(matched[1]);
            return clamp(matched[2].toLocaleLowerCase() === "mph" ? value * 1.60934 : value, 150, 420);
        }
        const gameValue = numberFrom(car.gameRoster?.topSpeed);
        const estimate = gameValue ? 205 + (numberFrom(car.gameRoster?.maxPerf) - 700) * 0.12 : 205 + (power - 400) * 0.075;
        return clamp(estimate + (index % 7) * 1.7, 170, 390);
    };
    const handlingFor = (car, index) => {
        const drivetrain = String(car.drivetrain || "").toLocaleLowerCase();
        const category = `${car.category || ""} ${car.gameRoster?.type || ""}`.toLocaleLowerCase();
        const base = drivetrain.includes("all-wheel") ? 8.2 : drivetrain.includes("front-wheel") ? 7.4 : 7.7;
        const bonus = /track|rally|race/.test(category) ? 0.8 : /\bsuv\b|muscle/.test(category) ? -0.5 : 0;
        return clamp(base + bonus + (index % 5) * 0.16, 5, 9.5);
    };
    const cars = Array.isArray(window.BETA_CARS) ? window.BETA_CARS : [];

    window.BETA_DRIVE_MODELS = cars.map((car, index) => {
        const body = bodyFor(car);
        const power = powerFor(car);
        const acceleration = clamp(2.6 + (power - 250) / 1750 * 4.9, 2.6, 7.5);
        return {
            id: car.id,
            name: car.name,
            category: car.category,
            drivetrain: car.drivetrain,
            model: body.model,
            modelLabel: body.label,
            image: car.image || "",
            imageDimensions: car.imageDimensions,
            source: "Generic Kenney Car Kit 3D stand-in · CC0",
            tuning: {
                topSpeedKph: speedFor(car, power, index),
                acceleration,
                handling: handlingFor(car, index)
            }
        };
    });
})();
