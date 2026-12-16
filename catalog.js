(() => {
    const cars = window.BETA_CARS || [];
    const storageKey = "beta-mechanic-favorites";
    const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
    const byId = (id) => cars.find((car) => car.id === id);
    const hasPhoto = (car) => Boolean(car.image && car.imageCredit?.sourceUrl);
    const dimensionsFor = (car) => car.imageDimensions || [640, 400];
    const imageCreditText = (car) => car.imageCredit ? `Photo by ${car.imageCredit.author} · ${car.imageCredit.license}` : "";
    const imageCreditMarkup = (car) => hasPhoto(car) ? `<a class="image-credit" href="${escapeHTML(car.imageCredit.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(imageCreditText(car))}</a>` : "";
    const dimensionAttributes = (car) => {
        const [width, height] = dimensionsFor(car);
        return `loading="lazy" width="${width}" height="${height}"`;
    };
    const status = (message, isError = false) => {
        document.querySelectorAll("[data-catalog-status]").forEach((element) => {
            element.textContent = message;
            element.dataset.error = String(isError);
        });
    };
    const rosterCountLabel = document.querySelector("[data-roster-count]");
    if (rosterCountLabel && window.BETA_RACING_MASTER_COUNT) {
        rosterCountLabel.textContent = `RACING MASTER / ${window.BETA_RACING_MASTER_COUNT} SEA RECORDS · MAY 2026`;
    }

    let favorites = [];
    if (document.querySelector("[data-car-favorite], [data-car-explorer]")) {
        try {
            const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
            favorites = Array.isArray(saved) ? saved.filter((id) => byId(id)) : [];
        } catch (error) {
            status("Favorites could not be loaded from this browser. You can still browse the collection.", true);
        }
    }

    const setFavoriteButtons = () => {
        document.querySelectorAll("[data-car-favorite]").forEach((button) => {
            const isFavorite = favorites.includes(button.dataset.carFavorite);
            button.setAttribute("aria-pressed", String(isFavorite));
            const label = button.querySelector("[data-favorite-label]");
            if (label) label.textContent = isFavorite ? "Saved" : "Save";
            const icon = button.querySelector("[data-favorite-icon]");
            if (icon) icon.textContent = isFavorite ? "★" : "☆";
        });
    };

    document.addEventListener("click", (event) => {
        const button = event.target.closest("[data-car-favorite]");
        if (!button) return;
        const id = button.dataset.carFavorite;
        const next = favorites.includes(id) ? favorites.filter((favorite) => favorite !== id) : [...favorites, id];
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
            favorites = next;
            setFavoriteButtons();
            status(favorites.includes(id) ? `${byId(id).name} saved to favorites.` : `${byId(id).name} removed from favorites.`);
        } catch (error) {
            status("Favorites could not be saved. Check your browser's storage settings and try again.", true);
        }
    });

    const favoriteButton = (car) => `<button class="car-favorite" type="button" data-car-favorite="${escapeHTML(car.id)}" aria-pressed="false"><span data-favorite-icon aria-hidden="true">☆</span> <span data-favorite-label>Save</span> favorite</button>`;

    let counterVersion = 0;
    const spotlightCars = cars.filter(hasPhoto);
    const spotlight = document.querySelector("[data-spotlight]");
    if (spotlight && spotlightCars.length) {
        let spotlightIndex = Math.max(0, spotlightCars.findIndex((car) => car.id === "jesko"));
        let currentAeroMode = "attack";
        const image = spotlight.querySelector("[data-spotlight-image]");
        const title = spotlight.querySelector("[data-spotlight-title]");
        const summary = spotlight.querySelector("[data-spotlight-summary]");
        const link = spotlight.querySelector("[data-spotlight-link]");
        const credit = spotlight.querySelector("[data-spotlight-credit]");
        const note = spotlight.querySelector("[data-spotlight-note]");
        const aeroControls = spotlight.querySelector("[data-jesko-modes]");
        const aeroModes = {
            attack: {
                name: "Attack",
                copy: "Jesko Attack prioritizes high downforce for track use. Its prominent aerodynamic hardware makes airflow part of the car’s character.",
                priority: "Track-focused downforce"
            },
            absolut: {
                name: "Absolut",
                copy: "Jesko Absolut takes a lower-drag approach intended for high-speed running, with a smoother aerodynamic profile than Attack.",
                priority: "Lower-drag body"
            }
        };
        const renderSpotlight = () => {
            counterVersion += 1;
            const car = spotlightCars[spotlightIndex];
            const mode = car.id === "jesko" ? aeroModes[currentAeroMode] : null;
            image.src = car.image;
            image.alt = `${car.name}${mode ? ` ${mode.name}` : ""} — local collection image`;
            [image.width, image.height] = dimensionsFor(car);
            spotlight.querySelector(".feature-visual").dataset.aeroMode = mode ? currentAeroMode : "";
            title.textContent = mode ? `${car.name} ${mode.name}` : car.name;
            summary.textContent = mode ? mode.copy : car.summary;
            link.href = `cars.html#catalog-${car.id}`;
            credit.href = car.imageCredit.sourceUrl;
            credit.textContent = imageCreditText(car);
            note.textContent = `GARAGE NOTE ${String(spotlightIndex + 1).padStart(3, "0")}${mode ? ` · ${mode.name.toUpperCase()} AERO` : ""}`;
            spotlight.querySelector("[data-spotlight-count]").textContent = `${String(spotlightIndex + 1).padStart(2, "0")} / ${String(spotlightCars.length).padStart(2, "0")}`;
            spotlight.querySelector("[data-car-favorite]").dataset.carFavorite = car.id;
            aeroControls.hidden = !mode;
            aeroControls.querySelectorAll("[data-aero-mode]").forEach((button) => {
                button.setAttribute("aria-pressed", String(button.dataset.aeroMode === currentAeroMode));
            });
            const metrics = document.querySelectorAll("[data-spotlight-metric]");
            const metricValues = [car.year, car.power, mode ? mode.priority : car.drivetrain];
            const metricLabels = ["Model year", "Published output", mode ? "Aero priority" : "Drivetrain"];
            metricValues.forEach((value, index) => {
                metrics[index].textContent = value;
                metrics[index].dataset.counterTarget = value;
            });
            document.querySelectorAll("[data-spotlight-label]").forEach((label, index) => {
                label.textContent = metricLabels[index];
            });
            document.querySelectorAll("[data-spotlight-accessible]").forEach((accessible, index) => {
                accessible.textContent = `${metricLabels[index]}: ${metricValues[index]}.`;
            });
            document.querySelector("[data-engineering-visual]")?.setAttribute("data-aero-mode", mode ? currentAeroMode : "");
            setFavoriteButtons();
        };
        aeroControls.querySelectorAll("[data-aero-mode]").forEach((button) => {
            button.addEventListener("click", () => {
                currentAeroMode = button.dataset.aeroMode;
                renderSpotlight();
            });
        });
        spotlight.querySelectorAll("[data-spotlight-step]").forEach((button) => {
            button.addEventListener("click", () => {
                spotlightIndex = (spotlightIndex + Number(button.dataset.spotlightStep) + spotlightCars.length) % spotlightCars.length;
                if (spotlightCars[spotlightIndex].id !== "jesko") currentAeroMode = "attack";
                renderSpotlight();
            });
        });
        renderSpotlight();
    }

    const numberBand = document.querySelector(".numbers-band");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animateCounter = (element, text, version) => {
        const match = /(\d[\d,]*)/.exec(text);
        if (!match) return;
        const target = Number(match[1].replace(/,/g, ""));
        if (!Number.isFinite(target)) return;
        const prefix = text.slice(0, match.index);
        const suffix = text.slice(match.index + match[1].length);
        const useGrouping = match[1].includes(",");
        const start = performance.now();
        const duration = 950;
        const tick = (now) => {
            if (version !== counterVersion) return;
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - (1 - progress) ** 3;
            const value = Math.round(target * eased);
            const formatted = useGrouping ? value.toLocaleString("en-US") : String(value);
            element.textContent = `${prefix}${formatted}${suffix}`;
            if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    if (numberBand && !reducedMotion && "IntersectionObserver" in window) {
        const counterObserver = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            const version = counterVersion;
            document.querySelectorAll("[data-spotlight-metric]").forEach((metric) => animateCounter(metric, metric.dataset.counterTarget || metric.textContent, version));
            counterObserver.disconnect();
        }, { threshold: 0.3 });
        counterObserver.observe(numberBand);
    }

    const engineeringStory = document.querySelector("[data-engineering-story]");
    if (engineeringStory) {
        const chapters = [...engineeringStory.querySelectorAll("[data-engineering-chapter]")];
        const visual = engineeringStory.querySelector("[data-engineering-visual]");
        const image = engineeringStory.querySelector("[data-engineering-image]");
        const label = engineeringStory.querySelector("[data-engineering-label]");
        const progress = engineeringStory.querySelector("[data-engineering-progress]");
        const progressBar = engineeringStory.querySelector("[data-engineering-progressbar]");
        const progressFill = engineeringStory.querySelector("[data-engineering-progress-fill]");
        const showChapter = (index) => {
            const chapter = chapters[index];
            if (!chapter) return;
            chapters.forEach((item, itemIndex) => {
                item.classList.toggle("is-active", itemIndex === index);
                if (itemIndex === index) item.setAttribute("aria-current", "step");
                else item.removeAttribute("aria-current");
            });
            visual.dataset.chapter = String(index);
            label.textContent = chapter.dataset.visualLabel;
            image.alt = `Koenigsegg Jesko engineering collection image — ${chapter.dataset.visualLabel}`;
            progress.textContent = `${String(index + 1).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`;
            progressBar.setAttribute("aria-valuenow", String(index + 1));
            progressBar.setAttribute("aria-valuetext", `Chapter ${index + 1} of ${chapters.length}: ${chapter.dataset.visualLabel}`);
            progressFill.style.width = `${((index + 1) / chapters.length) * 100}%`;
        };
        showChapter(0);
        if ("IntersectionObserver" in window) {
            const visibility = new Map(chapters.map((chapter, index) => [index, 0]));
            const chapterObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    const index = chapters.indexOf(entry.target);
                    visibility.set(index, entry.isIntersecting ? entry.intersectionRatio : 0);
                });
                const current = [...visibility.entries()].filter(([, ratio]) => ratio > 0).sort((a, b) => b[1] - a[1])[0];
                if (current) showChapter(current[0]);
            }, { rootMargin: "-30% 0px -35% 0px", threshold: [0, 0.2, 0.45, 0.7] });
            chapters.forEach((chapter) => chapterObserver.observe(chapter));
        }
    }

    const previewGrid = document.querySelector("[data-car-preview]");
    if (previewGrid) {
        const featured = ["mustang", "centodieci", "jesko"].map(byId).filter(Boolean);
        previewGrid.innerHTML = featured.map((car, index) => `
            <a class="machine-preview-card" href="cars.html#catalog-${escapeHTML(car.id)}">
                <img src="${escapeHTML(car.image)}" alt="${escapeHTML(car.name)} — collection image" ${dimensionAttributes(car)}>
                <span class="preview-number">${String(index + 1).padStart(2, "0")} / ${escapeHTML(car.category.toUpperCase())}</span>
                <h3>${escapeHTML(car.name)} <span aria-hidden="true">↗</span></h3>
                <p>${escapeHTML(car.summary)}</p>
            </a>`).join("");
    }

    const explorer = document.querySelector("[data-car-explorer]");
    if (explorer) {
        const search = explorer.querySelector("[data-car-search]");
        const category = explorer.querySelector("[data-car-category]");
        const origin = explorer.querySelector("[data-car-origin]");
        const drivetrain = explorer.querySelector("[data-car-drivetrain]");
        const gameClass = explorer.querySelector("[data-game-class]");
        const rarity = explorer.querySelector("[data-game-rarity]");
        const grid = explorer.querySelector("[data-car-grid]");
        const count = explorer.querySelector("[data-car-count]");
        const empty = explorer.querySelector("[data-car-empty]");
        const compareButton = explorer.querySelector("[data-compare-open]");
        const compareDialog = document.querySelector("[data-compare-dialog]");
        const detailDialog = document.querySelector("[data-detail-dialog]");
        const compareView = compareDialog.querySelector("[data-compare-view]");
        const selected = new Set();
        const dialogTriggers = new WeakMap();
        const openCatalogDialog = (dialog, trigger) => {
            dialogTriggers.set(dialog, trigger);
            dialog.showModal();
        };
        const closeCatalogDialog = (dialog) => {
            if (dialog.open) dialog.close();
            const trigger = dialogTriggers.get(dialog);
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
        };
        const unique = (field) => [...new Set(cars.map((car) => car[field]))].sort();
        const addOptions = (select, values) => values.forEach((value) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            select.append(option);
        });
        addOptions(category, unique("category"));
        addOptions(origin, unique("origin"));
        addOptions(drivetrain, unique("drivetrain"));
        [...new Set(cars.flatMap((car) => car.gameRoster?.classes || []))].sort().forEach((value) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            gameClass.append(option);
        });
        [...new Set(cars.map((car) => car.gameRoster?.rarity).filter(Boolean))].sort().forEach((value) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            rarity.append(option);
        });

        const render = () => {
            const query = search.value.trim().toLocaleLowerCase();
            const filtered = cars.filter((car) => {
                const roster = car.gameRoster;
                const searchable = [
                    car.name, car.category, car.origin, car.drivetrain, car.summary,
                    ...(roster ? [roster.classes.join(" "), roster.rarity, roster.type, roster.topSpeed, roster.maxPerf] : [])
                ].join(" ").toLocaleLowerCase();
                return (!query || searchable.includes(query))
                    && (!category.value || car.category === category.value)
                    && (!origin.value || car.origin === origin.value)
                    && (!drivetrain.value || car.drivetrain === drivetrain.value)
                    && (!gameClass.value || roster?.classes.includes(gameClass.value))
                    && (!rarity.value || roster?.rarity === rarity.value);
            });
            count.textContent = `${filtered.length} ${filtered.length === 1 ? "car" : "cars"}`;
            empty.hidden = filtered.length !== 0;
            grid.innerHTML = filtered.map((car) => `
                <article class="catalog-card" id="catalog-${escapeHTML(car.id)}">
                    <div class="catalog-card-image${hasPhoto(car) ? "" : " catalog-card-no-image"}" ${hasPhoto(car) ? 'aria-hidden="true"' : ""}>
                        ${hasPhoto(car) ? `<img src="${escapeHTML(car.image)}" alt="" ${dimensionAttributes(car)}>` : `<span>PHOTO NOT PROVIDED</span><strong>${escapeHTML(car.name)}</strong>`}
                    </div>
                    <div class="catalog-card-body">
                        ${imageCreditMarkup(car)}
                        <p class="catalog-kicker">${escapeHTML(car.gameRoster?.classes.join(" / ") || car.category)} <span>·</span> ${escapeHTML(car.origin)}</p>
                        <h3>${escapeHTML(car.name)}</h3>
                        <p class="catalog-summary">${escapeHTML(car.summary)}</p>
                        <dl class="catalog-quick-specs">
                            ${car.gameRoster ? `
                                <div><dt>Rarity</dt><dd>${escapeHTML(car.gameRoster.rarity)}</dd></div>
                                <div><dt>Top-speed stat</dt><dd>${escapeHTML(car.gameRoster.topSpeed)}</dd></div>
                                <div><dt>Max performance</dt><dd>${escapeHTML(car.gameRoster.maxPerf)}</dd></div>
                            ` : `
                                <div><dt>Year</dt><dd>${escapeHTML(car.year)}</dd></div>
                                <div><dt>Power</dt><dd>${escapeHTML(car.power)}</dd></div>
                                <div><dt>Drive</dt><dd>${escapeHTML(car.drivetrain)}</dd></div>
                            `}
                        </dl>
                        <div class="catalog-card-actions">
                            <button class="catalog-button" type="button" data-detail="${escapeHTML(car.id)}">View details</button>
                            <label class="compare-choice"><input type="checkbox" data-compare="${escapeHTML(car.id)}" ${selected.has(car.id) ? "checked" : ""}> Compare</label>
                            ${favoriteButton(car)}
                        </div>
                    </div>
                </article>`).join("");
            grid.querySelectorAll("[data-detail]").forEach((button) => {
                button.addEventListener("click", () => {
                    const car = byId(button.dataset.detail);
                    detailDialog.querySelector("[data-detail-title]").textContent = car.name;
                    detailDialog.querySelector("[data-detail-copy]").textContent = car.description;
                    const detailImage = detailDialog.querySelector("[data-detail-image]");
                    detailImage.hidden = !hasPhoto(car);
                    if (hasPhoto(car)) {
                        detailImage.src = car.image;
                        detailImage.alt = `${car.name} — collection image`;
                        [detailImage.width, detailImage.height] = dimensionsFor(car);
                    }
                    detailDialog.querySelector(".detail-dialog-layout").classList.toggle("no-detail-image", !hasPhoto(car));
                    const detailCredit = detailDialog.querySelector("[data-detail-credit]");
                    detailCredit.hidden = !hasPhoto(car);
                    if (hasPhoto(car)) {
                        detailCredit.href = car.imageCredit.sourceUrl;
                        detailCredit.textContent = imageCreditText(car);
                    }
                    detailDialog.querySelector("[data-detail-category]").textContent = `${car.year} · ${car.category} · ${car.origin}${car.gameRoster ? ` · Racing Master ${car.gameRoster.server}` : ""}`;
                    detailDialog.querySelector("[data-detail-specs]").innerHTML = `
                        <div><dt>Power</dt><dd>${escapeHTML(car.power)}</dd></div>
                        <div><dt>Top speed</dt><dd>${escapeHTML(car.topSpeed)}</dd></div>
                        <div><dt>Acceleration</dt><dd>${escapeHTML(car.acceleration)}</dd></div>
                        <div><dt>Handling</dt><dd>${escapeHTML(car.handling)}</dd></div>
                        <div><dt>Drivetrain</dt><dd>${escapeHTML(car.drivetrain)}</dd></div>
                        <div><dt>Color reference</dt><dd>${escapeHTML(car.color)}</dd></div>
                        ${car.gameRoster ? `
                            <div><dt>Game roster</dt><dd>${escapeHTML(car.gameRoster.server)} server, ${escapeHTML(car.gameRoster.asOf)}</dd></div>
                            <div><dt>Class</dt><dd>${escapeHTML(car.gameRoster.classes.join(", "))}</dd></div>
                            <div><dt>Rarity</dt><dd>${escapeHTML(car.gameRoster.rarity)}</dd></div>
                            <div><dt>In-game top-speed value</dt><dd>${escapeHTML(car.gameRoster.topSpeed)} (unit not supplied)</dd></div>
                            <div><dt>Maximum performance</dt><dd>${escapeHTML(car.gameRoster.maxPerf)}</dd></div>
                            <div><dt>Vehicle type</dt><dd>${escapeHTML(car.gameRoster.type)}</dd></div>
                            ${car.gameRoster.variants.length > 1 ? car.gameRoster.variants.map((variant) => `
                                <div><dt>${escapeHTML(variant.classes[0])} class variant</dt><dd>${escapeHTML(variant.rarity)} · top speed ${escapeHTML(variant.topSpeed)} · max performance ${escapeHTML(variant.maxPerf)} · ${escapeHTML(variant.type)}</dd></div>
                            `).join("") : ""}
                        ` : ""}
                        ${(car.specs || []).map((spec) => `<div><dt>Detail</dt><dd>${escapeHTML(spec)}</dd></div>`).join("")}`;
                    openCatalogDialog(detailDialog, button);
                });
            });
            grid.querySelectorAll("[data-compare]").forEach((checkbox) => {
                checkbox.addEventListener("change", () => {
                    if (checkbox.checked && selected.size >= 3) {
                        checkbox.checked = false;
                        status("Compare up to three cars at a time.", true);
                        return;
                    }
                    if (checkbox.checked) selected.add(checkbox.dataset.compare);
                    else selected.delete(checkbox.dataset.compare);
                    compareButton.disabled = selected.size < 2;
                    compareButton.textContent = `Compare selected (${selected.size})`;
                });
            });
            setFavoriteButtons();
        };
        [search, category, origin, drivetrain, gameClass, rarity].forEach((control) => control.addEventListener(control === search ? "input" : "change", render));
        compareButton.disabled = true;
        compareButton.addEventListener("click", () => {
            const chosen = [...selected].map(byId).filter(Boolean);
            compareView.innerHTML = `<table><caption>Side-by-side car comparison</caption><thead><tr><th scope="col">Specification</th>${chosen.map((car) => `<th scope="col">${escapeHTML(car.name)}<button type="button" class="compare-remove" data-remove-compare="${escapeHTML(car.id)}" aria-label="Remove ${escapeHTML(car.name)} from comparison">Remove</button></th>`).join("")}</tr></thead><tbody>${[
                ["Category", "category"], ["Origin", "origin"], ["Year", "year"], ["Power", "power"], ["Top speed", "topSpeed"], ["Acceleration", "acceleration"], ["Handling", "handling"], ["Drivetrain", "drivetrain"],
                ["Racing Master class", (car) => car.gameRoster?.classes.join(", ") || "Not listed"],
                ["Game rarity", (car) => car.gameRoster?.rarity || "Not listed"],
                ["Game top-speed value", (car) => car.gameRoster ? `${car.gameRoster.topSpeed} (unit not supplied)` : "Not listed"],
                ["Game maximum performance", (car) => car.gameRoster?.maxPerf ?? "Not listed"]
            ].map(([label, key]) => `<tr><th scope="row">${label}</th>${chosen.map((car) => `<td>${escapeHTML(typeof key === "function" ? key(car) : car[key])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
            compareView.querySelectorAll("[data-remove-compare]").forEach((button) => button.addEventListener("click", () => {
                selected.delete(button.dataset.removeCompare);
                compareButton.disabled = selected.size < 2;
                compareButton.textContent = `Compare selected (${selected.size})`;
                closeCatalogDialog(compareDialog);
                render();
            }));
            openCatalogDialog(compareDialog, compareButton);
        });
        document.querySelectorAll("[data-dialog-close]").forEach((button) => button.addEventListener("click", () => closeCatalogDialog(button.closest("dialog"))));
        [compareDialog, detailDialog].forEach((dialog) => dialog.addEventListener("click", (event) => {
            if (event.target === dialog) closeCatalogDialog(dialog);
        }));
        [compareDialog, detailDialog].forEach((dialog) => dialog.addEventListener("cancel", (event) => {
            event.preventDefault();
            closeCatalogDialog(dialog);
        }));
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            const openDialog = [compareDialog, detailDialog].find((dialog) => dialog.open);
            if (!openDialog) return;
            event.preventDefault();
            closeCatalogDialog(openDialog);
        }, true);
        render();
        const requestedId = window.location.hash.slice(1);
        if (requestedId.startsWith("catalog-")) {
            requestAnimationFrame(() => document.getElementById(requestedId)?.scrollIntoView());
        }
    }

    const galleryGrid = document.querySelector("[data-gallery-grid]");
    if (galleryGrid) {
        const imageDialog = document.querySelector(".image-dialog");
        const filters = document.querySelectorAll("[data-gallery-filter]");
        const photoCars = cars.filter(hasPhoto);
        const renderGallery = () => {
            galleryGrid.innerHTML = photoCars.map((car, index) => `
                <article class="collection-card collection-card-image" data-category="${escapeHTML(car.category)}" data-car-id="${escapeHTML(car.id)}">
                    <button class="image-open" type="button" aria-label="Open larger image of ${escapeHTML(car.name)}" data-note="Beta Mechanic collection image ${String(index + 1).padStart(2, "0")} · ${escapeHTML(car.category)} · ${escapeHTML(imageCreditText(car))}">
                        <img src="${escapeHTML(car.image)}" alt="${escapeHTML(car.name)} — collection image" ${dimensionAttributes(car)}>
                        <span class="image-open-icon" aria-hidden="true">⤢</span>
                    </button>
                    <div class="collection-caption">
                        <span class="card-kicker">${String(index + 1).padStart(2, "0")} / ${escapeHTML(car.category.toUpperCase())}</span>
                        <h3>${escapeHTML(car.name)}</h3>
                        <p>${escapeHTML(car.summary)} <a class="inline-link" href="cars.html#catalog-${escapeHTML(car.id)}">Explore its story ↗</a></p>
                        ${imageCreditMarkup(car)}
                    </div>
                </article>`).join("");
            galleryGrid.querySelectorAll(".image-open").forEach((button) => button.addEventListener("click", () => {
                const image = button.querySelector("img");
                const card = button.closest(".collection-card");
                imageDialog.querySelector("img").src = image.src;
                imageDialog.querySelector("img").alt = image.alt;
                imageDialog.querySelector("img").loading = "lazy";
                [imageDialog.querySelector("img").width, imageDialog.querySelector("img").height] = dimensionsFor(byId(card.dataset.carId));
                imageDialog.querySelector("p strong").textContent = card.querySelector("h3").textContent;
                imageDialog.querySelector("p span").textContent = `— ${button.dataset.note}`;
                imageDialog.showModal();
            }));
            filters.forEach((button) => button.addEventListener("click", () => {
                filters.forEach((filter) => {
                    const active = filter === button;
                    filter.classList.toggle("is-active", active);
                    filter.setAttribute("aria-pressed", String(active));
                });
                let visible = 0;
                galleryGrid.querySelectorAll(".collection-card").forEach((card) => {
                    const show = button.dataset.galleryFilter === "all" || card.dataset.category === button.dataset.galleryFilter;
                    card.hidden = !show;
                    visible += Number(show);
                });
                document.querySelector("[data-gallery-empty]").hidden = visible > 0;
            }));
        };
        imageDialog.querySelector(".dialog-close").addEventListener("click", () => imageDialog.close());
        imageDialog.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            imageDialog.close();
        });
        imageDialog.addEventListener("click", (event) => {
            if (event.target === imageDialog) imageDialog.close();
        });
        renderGallery();
    }

    setFavoriteButtons();
})();
