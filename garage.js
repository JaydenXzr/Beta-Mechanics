(() => {
    const storageKey = "beta-mechanic-favorites";
    const cars = Array.isArray(window.BETA_CARS) ? window.BETA_CARS : [];
    const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
    const readFavorites = () => {
        try {
            const value = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
            return Array.isArray(value) ? value.filter((id) => cars.some((car) => car.id === id)) : [];
        } catch (error) {
            console.error("Could not read saved cars from browser storage.", error);
            return [];
        }
    };

    document.querySelectorAll(".site-nav").forEach((nav) => {
        if (nav.querySelector("[data-garage-open]")) return;
        const toggle = nav.querySelector(".menu-toggle");
        const button = document.createElement("button");
        button.className = "garage-nav-button";
        button.type = "button";
        button.dataset.garageOpen = "";
        button.setAttribute("aria-label", "Open your saved dream garage");
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-controls", "garage-dialog");
        button.innerHTML = '<span class="garage-nav-label">Garage</span><span aria-hidden="true">★</span><span data-garage-count>0</span>';
        nav.insertBefore(button, toggle || nav.querySelector(".nav-links"));
    });

    const dialog = document.createElement("dialog");
    dialog.className = "garage-dialog";
    dialog.id = "garage-dialog";
    dialog.setAttribute("aria-labelledby", "garage-dialog-title");
    dialog.innerHTML = `
        <div class="garage-dialog-panel">
            <div class="garage-dialog-heading">
                <div>
                    <p class="eyebrow">Saved for later</p>
                    <h2 id="garage-dialog-title">Your dream garage</h2>
                </div>
                <button class="dialog-close" type="button" data-garage-close aria-label="Close dream garage">×</button>
            </div>
            <p class="garage-dialog-count" data-garage-summary aria-live="polite"></p>
            <div class="garage-drawer-list" data-garage-list></div>
            <p class="garage-drawer-empty" data-garage-empty hidden>Save a car from the collection to start your dream garage.</p>
        </div>`;
    document.body.append(dialog);

    const list = dialog.querySelector("[data-garage-list]");
    const empty = dialog.querySelector("[data-garage-empty]");
    const summary = dialog.querySelector("[data-garage-summary]");
    const update = () => {
        const favorites = readFavorites();
        document.querySelectorAll("[data-garage-count]").forEach((count) => {
            count.textContent = String(favorites.length);
        });
        summary.textContent = `${favorites.length} ${favorites.length === 1 ? "car" : "cars"} saved`;
        empty.hidden = favorites.length > 0;
        list.innerHTML = favorites.map((id) => {
            const car = cars.find((item) => item.id === id);
            if (!car) return "";
            const image = car.image
                ? `<img src="${escapeHTML(car.image)}" alt="" loading="lazy" width="${car.imageDimensions?.[0] || 640}" height="${car.imageDimensions?.[1] || 400}">`
                : '<span class="garage-drawer-no-image" aria-hidden="true">BM</span>';
            return `<article class="garage-drawer-car">
                ${image}
                <div class="garage-drawer-car-copy">
                    <span>${escapeHTML(car.category || "Collection")}</span>
                    <strong>${escapeHTML(car.name)}</strong>
                </div>
                <a href="test-drive.html?car=${encodeURIComponent(car.id)}" aria-label="Drive ${escapeHTML(car.name)}">Drive ↗</a>
                <button type="button" data-garage-remove="${escapeHTML(car.id)}" aria-label="Remove ${escapeHTML(car.name)} from your garage">Remove</button>
            </article>`;
        }).join("");
    };

    document.addEventListener("click", (event) => {
        if (event.target.closest("[data-garage-open]")) {
            const nav = event.target.closest(".site-nav");
            const toggle = nav?.querySelector(".menu-toggle");
            if (toggle?.getAttribute("aria-expanded") === "true") {
                toggle.setAttribute("aria-expanded", "false");
                nav.querySelector(".nav-links")?.classList.remove("is-open");
            }
            update();
            dialog.showModal();
            return;
        }
        const removeButton = event.target.closest("[data-garage-remove]");
        if (removeButton) {
            const next = readFavorites().filter((id) => id !== removeButton.dataset.garageRemove);
            try {
                window.localStorage.setItem(storageKey, JSON.stringify(next));
            } catch (error) {
                summary.textContent = "Could not update saved cars. Check your browser storage settings.";
                return;
            }
            window.dispatchEvent(new CustomEvent("beta:garage-change", { detail: { ids: next } }));
            update();
            return;
        }
        if (event.target.closest("[data-garage-close]")) dialog.close();
        if (event.target === dialog) dialog.close();
    });
    document.addEventListener("click", (event) => {
        if (event.target.closest("[data-car-favorite]")) requestAnimationFrame(update);
    });
    window.addEventListener("beta:garage-change", update);
    window.addEventListener("storage", (event) => {
        if (event.key === storageKey) update();
    });
    update();
})();
