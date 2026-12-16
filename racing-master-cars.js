(() => {
    const roster = [
        ["Bugatti Divo", "Extreme", "Prime Legendary", 260, 1033, "AWD Hypercar"],
        ["Lamborghini Revuelto", "Extreme", "Legendary", 250, 1030, "AWD Hypercar"],
        ["Ferrari LaFerrari", "Extreme", "Prime Legendary", 255, 1022, "RWD Hypercar"],
        ["Ferrari Monza SP1", "Extreme", "Legendary", 255, 1020, "RWD Hypercar"],
        ["Hyundai N Vision 74", "Extreme", "Legendary", 255, 1020, "RWD Sports Car"],
        ["Koenigsegg One", "Extreme", "Legendary", 255, 1018, "RWD Hypercar"],
        ["Aston Martin Vulcan", "Extreme", "Legendary", 250, 1003, "RWD Hypercar"],
        ["Bugatti Centodieci", "Extreme", "Legendary", 255, 994, "AWD Hypercar"],
        ["McLaren P1", "Extreme", "Legendary", 250, 989, "RWD Hypercar"],
        ["Pagani Huayra BC", "Extreme", "Legendary", 252, 983, "RWD Hypercar"],
        ["Aston Martin Valhalla Concept", "Extreme", "Legendary", 245, 982, "AWD Hypercar"],
        ["Mercedes-Benz CLK GTR Strassenversion", "Extreme", "Legendary", 250, 982, "RWD Race Car"],
        ["Koenigsegg Agera RS", "Extreme", "Legendary", 250, 977, "RWD Hypercar"],
        ["Porsche 918 Spyder", "Extreme", "Legendary", 249, 972, "AWD Hypercar"],
        ["Bugatti Chiron", "Extreme", "Legendary", 250, 966, "AWD Hypercar"],
        ["Ferrari SF90 Stradale", "Extreme", "Legendary", 245, 964, "AWD Hypercar"],
        ["Lamborghini Aventador SVJ", "Extreme", "Legendary", 240, 960, "AWD Hypercar"],
        ["Mercedes AMG GT R Coupe", "Extreme", "Legendary", 235, 956, "RWD Sports Car"],
        ["BMW M8 GTE", "Extreme", "Legendary", 232, 940, "RWD Race Car"],
        ["Audi R8 V10 Spyder", "Extreme", "Legendary", 240, 930, "RWD Hypercar"],
        ["Dodge Challenger SRT Hellcat", "Extreme", "Legendary", 245, 930, "RWD Muscle Car"],
        ["Ford GT", "Extreme", "Legendary", 244, 928, "RWD Hypercar"],
        ["Ferrari F8 Tributo", "Extreme", "Legendary", 225, 911, "RWD Sports Car"],
        ["McLaren 720S", "Extreme", "Legendary", 240, 897, "RWD Hypercar"],
        ["Lotus Exige Cup 430", "Extreme", "Rare", 234, 836, "RWD Sports Car"],
        ["Porsche Taycan Turbo S", "Extreme", "Rare", 235, 833, "AWD Sedan"],
        ["Chevrolet Corvette C8", "Extreme", "Rare", 240, 809, "RWD Sports Car"],
        ["Lamborghini Huracan Super Trofeo", "Extreme", "Rare", 240, 777, "RWD Race Car"],
        ["Jaguar E-Type Series 3", "Extreme", "Rare", 245, 771, "RWD Antique Car"],
        ["Dodge Viper SRT-10", "Extreme", "Rare", 222, 769, "RWD Muscle Car"],
        ["Aston Martin DB11 V12 Coupe", "Extreme", "Rare", 240, 760, "RWD Sports Car"],
        ["Audi e-tron GT Quattro", "Extreme", "Normal", 224, 694, "AWD Gran Turismo"],

        ["Koenigsegg CCX", "Sports", "Prime Legendary", 230, 977, "RWD Hypercar"],
        ["Lamborghini Reventon", "Sports", "Prime Legendary", 230, 969, "AWD Hypercar"],
        ["Honda NSX-R Initial D Edition", "Sports", "Legendary", 225, 942, "RWD Sports Car"],
        ["McLaren MP4-12C Spider", "Sports", "Legendary", 230, 941, "RWD Sports Car"],
        ["Ferrari Roma", "Sports", "Legendary", 225, 931, "RWD Sports Car"],
        ["Toyota GR Supra", "Sports", "Legendary", 230, 926, "RWD JDM Car"],
        ["Ferrari California", "Sports", "Legendary", 230, 925, "RWD Sports Car"],
        ["GT-R Winds of Freedom", "Sports", "Legendary", 230, 920, "AWD Sports Car"],
        ["Alfa Romeo 4C Spider", "Sports", "Legendary", 210, 915, "RWD Sports Car"],
        ["Mercedes-Benz SLS AMG GT", "Sports", "Legendary", 215, 912, "RWD Sports Car"],
        ["Jaguar XJ220", "Sports", "Legendary", 220, 911, "RWD Sports Car"],
        ["McLaren 570S Coupe", "Sports", "Legendary", 232, 909, "RWD Sports Car"],
        ["Alfa Romeo Giulia Quadrifoglio", "Sports", "Legendary", 225, 907, "RWD Sports Car"],
        ["Porsche 911 Carrera S Cabriolet", "Sports", "Legendary", 225, 904, "RWD Sports Car"],
        ["Lamborghini Gallardo Superleggera", "Sports", "Legendary", 225, 897, "AWD Hypercar"],
        ["Shelby Mustang GT500", "Sports", "Legendary", 235, 892, "RWD Muscle Car"],
        ["Hyundai N Ioniq 5 N", "Sports", "Legendary", 230, 890, "AWD Sedan"],
        ["Nissan GT-R35", "Sports", "Legendary", 220, 882, "AWD JDM Car"],
        ["Chevrolet Corvette C7", "Sports", "Legendary", 225, 875, "RWD Sports Car"],
        ["Mercedes AMG SL 63", "Sports", "Legendary", 222, 869, "AWD Sports Car"],
        ["Jaguar F-Type Project 7", "Sports", "Legendary", 232, 861, "RWD Sports Car"],
        ["Lotus Evora GT430 Sport", "Sports", "Legendary", 220, 860, "RWD Sports Car"],
        ["Audi RS7 Sportback", "Sports", "Legendary", 215, 858, "AWD Sedan"],
        ["Porsche Panamera Turbo", "Sports", "Legendary", 223, 848, "AWD Sports Car"],
        ["BMW M4 Coupe", "Sports", "Legendary", 217, 845, "RWD Sports Car"],
        ["BMW 3 Series M3", "Sports", "Legendary", 222, 841, "RWD Sports Car"],
        ["Honda NSX -R", "Sports", "Legendary", 230, 839, "RWD JDM Car"],
        ["Dodge Challenger R/T", "Sports", "Rare", 222, 763, "RWD Muscle Car"],
        ["Hyundai N Veloster N", "Sports", "Rare", 225, 724, "FWD Sports Car"],
        ["Mitsubishi Lancer Evolution X", "Sports", "Rare", 210, 709, "AWD JDM Car"],
        ["Ford Mustang GT", "Sports", "Rare", 216, 705, "RWD Muscle Car"],
        ["Subaru WRX STI", "Sports", "Rare", 210, 700, "AWD JDM Car"],
        ["Audi TTS Coupe", "Sports", "Rare", 217, 698, "AWD Sports Car"],
        ["Cadillac ATS-V", "Sports", "Rare", 216, 695, "RWD Sedan"],
        ["Audi S5 Cabriolet", "Sports", "Normal", 213, 652, "AWD Sports Car"],
        ["Volvo V60 Polestar", "Sports", "Normal", 208, 645, "AWD Sports Car"],
        ["Nissan 370Z", "Sports", "Normal", 211, 633, "RWD JDM Car"],

        ["Mazda RX-7 RS Initial D Edition", "Standard", "Prime Legendary", 207, 855, "RWD JDM Car"],
        ["Toyota AE86 Initial D Edition", "Standard", "Prime Legendary", 208, 855, "RWD JDM Car"],
        ["Mazda RX-7 RS", "Standard", "Prime Legendary", 205, 850, "RWD JDM Car"],
        ["Nissan Skyline GT-R32 Initial D Edition", "Standard", "Legendary", 210, 845, "AWD JDM Car"],
        ["BMW 3 Series M3", "Standard", "Legendary", 205, 845, "RWD Sedan"],
        ["Ferrari 250 GTO", "Standard", "Legendary", 200, 830, "RWD Race Car"],
        ["Toyota GR86", "Standard", "Legendary", 210, 829, "RWD JDM Car"],
        ["Hyundai Pony Sedan", "Standard", "Legendary", 205, 828, "RWD Sedan"],
        ["Mercedes-Benz 300 SL Coupe", "Standard", "Legendary", 200, 818, "RWD Antique Car"],
        ["Nissan Skyline GT-R34", "Standard", "Legendary", 200, 818, "AWD JDM Car"],
        ["Alfa Romeo 33 Stradale", "Standard", "Legendary", 205, 816, "RWD Antique Car"],
        ["BMW M2 Coupe", "Standard", "Legendary", 195, 814, "RWD Sport Car"],
        ["Lamborghini Diablo SV", "Standard", "Legendary", 200, 814, "RWD Hypercar"],
        ["Lotus Emira", "Standard", "Legendary", 205, 810, "RWD Sports Car"],
        ["Nissan Silvia Spec-R", "Standard", "Legendary", 199, 809, "RWD JDM Car"],
        ["Citroen Xsara WRC", "Standard", "Legendary", 210, 807, "AWD Rally Car"],
        ["Nissan Skyline GT-R32", "Standard", "Legendary", 199, 802, "AWD JDM Car"],
        ["Toyota AE86 Trueno", "Standard", "Legendary", 200, 800, "RWD JDM Car"],
        ["Honda S2000", "Standard", "Legendary", 190, 798, "RWD JDM Car"],
        ["BMW Z4 sDrive 35is", "Standard", "Legendary", 213, 794, "RWD Sports Car"],
        ["Porsche 911 Carrera 4", "Standard", "Legendary", 195, 794, "AWD Sports Car"],
        ["Porsche 718 Boxster T", "Standard", "Legendary", 200, 793, "RWD Sports Car"],
        ["Aston Martin DB5 Vantage", "Standard", "Legendary", 205, 791, "RWD Antique Car"],
        ["Mitsubishi Lancer Evolution III GSR", "Standard", "Legendary", 192, 791, "AWD JDM Car"],
        ["Chevrolet Camaro Z/28", "Standard", "Legendary", 203, 785, "RWD Muscle Car"],
        ["Fiat 500F", "Standard", "Legendary", 197, 773, "RWD Antique Car"],
        ["Chevrolet Corvette C3", "Standard", "Legendary", 205, 767, "RWD Sports Car"],
        ["Ford Mustang Mach 1", "Standard", "Legendary", 214, 764, "RWD Muscle Car"],
        ["BMW 2 Series M235i", "Standard", "Legendary", 195, 763, "AWD Sports Car"],
        ["Mini JCW GP", "Standard", "Legendary", 213, 753, "FWD Sports Car"],
        ["BMW 3 Series 330i", "Standard", "Rare", 195, 674, "RWD Sports Car"],
        ["Subaru BRZ", "Standard", "Rare", 199, 665, "RWD JDM Car"],
        ["Volkswagen Golf R", "Standard", "Rare", 203, 660, "AWD Sedan"],
        ["Infiniti Q60", "Standard", "Rare", 197, 646, "AWD Sedan"],
        ["Ford Focus RS", "Standard", "Rare", 195, 645, "AWD Rally Car"],
        ["Mazda 3 Hatchback", "Standard", "Normal", 203, 630, "FWD Sedan"],
        ["Ford Fiesta ST", "Standard", "Normal", 205, 616, "FWD Sedan"],
        ["Mazda MX-5", "Standard", "Normal", 190, 607, "RWD JDM car"],
        ["Volkswagen Passat 2.0", "Standard", "Normal", 203, 607, "FWD Sedan"],
        ["Honda Fit", "Standard", "Normal", 205, 597, "FWD Sedan"],

        ["Ford F-150 Raptor", "Off-Road", "Legendary", 205, 830, "AWD Off-Road Car"],
        ["Porsche 911 Rallye", "Off-Road", "Legendary", 205, 826, "AWD Sports Car"],
        ["Lamborghini Urus Performante", "Off-Road", "Legendary", 205, 820, "AWD Off-Road Car"],
        ["Toyota Land Cruiser VX-R", "Off-Road", "Legendary", 195, 812, "AWD Off-Road Car"],
        ["Jeep Wrangler Rubicon 392", "Off-Road", "Legendary", 195, 806, "AWD Off-Road Car"],
        ["Mercedes-AMG G63", "Off-Road", "Legendary", 195, 806, "AWD Off-Road Car"],
        ["Hyundai Tucson Plug-in Hybrid", "Off-Road", "Legendary", 190, 803, "AWD Off-Road Car"],
        ["BMW X5 xDrive40i", "Off-Road", "Legendary", 195, 800, "AWD Off-Road Car"],
        ["BMW X3 M40i", "Off-Road", "Rare", 175, 699, "AWD Off-Road Car"],
        ["Audi Q5 S line", "Off-Road", "Rare", 175, 694, "AWD Off-Road Car"],
        ["Toyota RAV4 Hybrid", "Off-Road", "Rare", 175, 691, "AWD Off-Road Car"]
    ];

    const origins = [
        [/^(alfa romeo)/i, "Italy"],
        [/^(aston martin|jaguar|lotus|mclaren|mini)/i, "United Kingdom"],
        [/^(audi|bmw|mercedes|porsche|volkswagen)/i, "Germany"],
        [/^(bugatti)/i, "France"],
        [/^(cadillac|chevrolet|dodge|ford|jeep|shelby)/i, "United States"],
        [/^(citroen)/i, "France"],
        [/^(ferrari|fiat|lamborghini|pagani)/i, "Italy"],
        [/^(honda|infiniti|mazda|mitsubishi|nissan|subaru|toyota)/i, "Japan"],
        [/^(hyundai)/i, "South Korea"],
        [/^(volvo)/i, "Sweden"],
        [/^(koenigsegg)/i, "Sweden"]
    ];
    const drivetrainNames = { AWD: "All-wheel drive", FWD: "Front-wheel drive", RWD: "Rear-wheel drive" };
    const normalizeName = (name) => name.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
    const cars = Array.isArray(window.BETA_CARS) ? window.BETA_CARS : [];
    window.BETA_RACING_MASTER_COUNT = roster.length;

    for (const [name, group, rarity, topSpeed, maxPerf, type] of roster) {
        const [driveCode, ...categoryParts] = type.split(" ");
        const category = categoryParts.join(" ");
        const gameRecord = {
            server: "SEA",
            asOf: "May 2026",
            classes: [group],
            rarity,
            topSpeed,
            maxPerf,
            type
        };
        const matchingCar = cars.find((car) => normalizeName(car.name) === normalizeName(name));
        if (matchingCar) {
            if (matchingCar.gameRoster) {
                matchingCar.gameRoster.classes = [...new Set([...matchingCar.gameRoster.classes, group])];
                matchingCar.gameRoster.variants.push(gameRecord);
            } else {
                matchingCar.gameRoster = { ...gameRecord, variants: [gameRecord] };
            }
            matchingCar.category = category;
            matchingCar.drivetrain = drivetrainNames[driveCode] || driveCode;
            continue;
        }

        const origin = origins.find(([pattern]) => pattern.test(name))?.[1] || "Not specified";
        const summary = `${rarity} · ${type} · ${group} class`;
        cars.push({
            id: `rm-${normalizeName(name)}-${group.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            name,
            category,
            origin,
            drivetrain: drivetrainNames[driveCode] || driveCode,
            year: "Not supplied",
            power: "Not supplied",
            topSpeed: `${topSpeed} (in-game value; unit not supplied)`,
            acceleration: "Not supplied in the roster",
            handling: "Not supplied in the roster",
            color: "Not specified",
            image: null,
            imageCredit: null,
            summary,
            description: `${name} is listed as ${rarity} in the ${group} class on the Racing Master SEA roster provided for May 2026. Its supplied in-game top-speed value is ${topSpeed} (unit not specified), with a maximum performance value of ${maxPerf}.`,
            specs: [
                `Rarity: ${rarity}`,
                `In-game top-speed value: ${topSpeed} (unit not supplied)`,
                `Maximum performance: ${maxPerf}`,
                `Vehicle type: ${type}`,
                `Roster: SEA, May 2026`
            ],
            gameRoster: { ...gameRecord, variants: [gameRecord] },
            modelAsset: null
        });
    }

    window.BETA_CARS = cars;
})();
