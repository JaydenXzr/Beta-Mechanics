document.querySelectorAll(".menu-toggle").forEach((toggle) => {
    const menu = document.getElementById(toggle.getAttribute("aria-controls"));

    if (!menu) {
        return;
    }

    const closeMenu = () => {
        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
    };

    toggle.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!isOpen));
        menu.classList.toggle("is-open", !isOpen);
    });

    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeMenu();
        }
    });
});

document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
});

document.querySelectorAll(".favorite-button").forEach((button) => {
    button.addEventListener("click", () => {
        const isSaved = button.getAttribute("aria-pressed") === "true";
        button.setAttribute("aria-pressed", String(!isSaved));
        button.querySelector("span").textContent = isSaved ? "☆" : "★";
        button.lastChild.textContent = isSaved ? " Save the Jesko" : " Jesko saved";
    });
});

const filterButtons = document.querySelectorAll(".filter-button");
const collectionCards = document.querySelectorAll(".collection-card");

if (filterButtons.length && collectionCards.length) {
    const emptyMessage = document.querySelector(".empty-filter");

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const filter = button.dataset.filter;
            let visibleCount = 0;

            filterButtons.forEach((filterButton) => {
                const isActive = filterButton === button;
                filterButton.classList.toggle("is-active", isActive);
                filterButton.setAttribute("aria-pressed", String(isActive));
            });

            collectionCards.forEach((card) => {
                const isVisible = filter === "all" || card.dataset.category === filter;
                card.hidden = !isVisible;
                visibleCount += Number(isVisible);
            });

            emptyMessage.hidden = visibleCount > 0;
        });
    });
}

const imageDialog = document.querySelector(".image-dialog");

if (imageDialog) {
    document.querySelectorAll(".image-open").forEach((button) => {
        button.addEventListener("click", () => {
            const sourceImage = button.querySelector("img");
            const cardTitle = button.closest(".collection-card").querySelector("h3");
            const dialogImage = imageDialog.querySelector("img");
            const dialogTitle = imageDialog.querySelector("p strong");

            dialogImage.src = sourceImage.src;
            dialogImage.alt = sourceImage.alt;
            dialogTitle.textContent = cardTitle.textContent;
            imageDialog.showModal();
        });
    });

    imageDialog.querySelector(".dialog-close").addEventListener("click", () => {
        imageDialog.close();
    });

    imageDialog.addEventListener("click", (event) => {
        if (event.target === imageDialog) {
            imageDialog.close();
        }
    });
}

const contactForm = document.querySelector("#garage-contact");

if (contactForm) {
    const messageField = contactForm.elements.message;
    const messageCount = document.querySelector("#message-count");
    const feedback = document.querySelector("#form-feedback");
    const copyButton = document.querySelector("#copy-message");
    let preparedMessage = "";

    messageField.addEventListener("input", () => {
        messageCount.textContent = String(messageField.value.length);
    });

    contactForm.addEventListener("submit", (event) => {
        event.preventDefault();

        if (!contactForm.reportValidity()) {
            return;
        }

        const formData = new FormData(contactForm);
        preparedMessage = [
            `Name: ${formData.get("name")}`,
            `Email: ${formData.get("email")}`,
            `Topic: ${formData.get("topic")}`,
            "",
            String(formData.get("message"))
        ].join("\n");

        feedback.dataset.error = "false";
        feedback.textContent = "Your message is prepared below. It has not been sent because this site does not have a message service connected.";

        const preview = document.createElement("pre");
        preview.className = "prepared-message";
        preview.textContent = preparedMessage;
        feedback.append(preview);
        feedback.hidden = false;
        copyButton.hidden = false;
    });

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(preparedMessage);
            feedback.dataset.error = "false";
            feedback.firstChild.textContent = "Copied to your clipboard. Your message has not been sent.";
        } catch (error) {
            feedback.dataset.error = "true";
            feedback.firstChild.textContent = "Clipboard access was blocked. You can select and copy the prepared message shown below.";
        }
    });
}

const driveStart = document.querySelector("#drive-start");

if (driveStart) {
    const carChoices = document.querySelectorAll('input[name="car"]');
    const routeChoices = document.querySelectorAll('input[name="route"]');
    const resetButton = document.querySelector("#drive-reset");
    const consoleCar = document.querySelector("#console-car");
    const consoleRoute = document.querySelector("#console-route");
    const consoleMode = document.querySelector("#console-mode");
    const speedValue = document.querySelector("#speed-value");
    const distanceValue = document.querySelector("#distance-value");
    const gearValue = document.querySelector("#gear-value");
    const progressValue = document.querySelector("#drive-progress");
    const driveStatus = document.querySelector("#drive-status");
    let driveTimer = null;
    let progress = 0;
    let running = false;

    const stopDrive = (message = "PAUSED") => {
        window.clearInterval(driveTimer);
        driveTimer = null;
        running = false;
        driveStart.classList.remove("is-running");
        driveStart.innerHTML = '<span aria-hidden="true">●</span> Start engine';
        driveStatus.textContent = message;
        if (speedValue) {
            speedValue.textContent = "000";
            gearValue.textContent = "N";
        }
    };

    const updateSetup = () => {
        const car = document.querySelector('input[name="car"]:checked');
        const route = document.querySelector('input[name="route"]:checked');

        if (car) {
            consoleCar.textContent = car.value;
            consoleMode.textContent = car.dataset.mode;
        }
        if (route) {
            consoleRoute.textContent = route.value;
            distanceValue.textContent = route.dataset.distance;
        }
        stopDrive("READY");
        progress = 0;
        progressValue.style.width = "0";
    };

    carChoices.forEach((choice) => choice.addEventListener("change", updateSetup));
    routeChoices.forEach((choice) => choice.addEventListener("change", updateSetup));

    resetButton.addEventListener("click", () => {
        document.querySelector('input[name="car"][value="Ford Mustang"]').checked = true;
        document.querySelector('input[name="route"][value="Coastal Run"]').checked = true;
        updateSetup();
    });

    driveStart.addEventListener("click", () => {
        if (running) {
            stopDrive("PAUSED");
            return;
        }

        if (progress >= 100) {
            progress = 0;
            progressValue.style.width = "0";
            distanceValue.textContent = document.querySelector('input[name="route"]:checked').dataset.distance;
        }

        running = true;
        driveStart.classList.add("is-running");
        driveStart.innerHTML = '<span aria-hidden="true">■</span> Pause run';
        driveStatus.textContent = "DRIVING";

        const car = document.querySelector('input[name="car"]:checked');
        const route = document.querySelector('input[name="route"]:checked');
        const routeDistance = Number(route.dataset.distance);
        const maxSpeed = Number(car.dataset.speed);

        driveTimer = window.setInterval(() => {
            progress += 1;
            const eased = Math.sin((progress / 100) * Math.PI * 0.5);
            const speed = Math.round(maxSpeed * eased);
            const remaining = routeDistance * (1 - progress / 100);
            const gear = speed < 20 ? "N" : Math.min(7, Math.max(1, Math.ceil(speed / 36)));

            speedValue.textContent = String(speed).padStart(3, "0");
            distanceValue.textContent = remaining.toFixed(1);
            gearValue.textContent = String(gear);
            progressValue.style.width = `${progress}%`;

            if (progress >= 100) {
                window.clearInterval(driveTimer);
                driveTimer = null;
                running = false;
                driveStart.classList.remove("is-running");
                driveStart.innerHTML = '<span aria-hidden="true">↻</span> Run again';
                driveStatus.textContent = "RUN COMPLETE";
                speedValue.textContent = "000";
                gearValue.textContent = "N";
                distanceValue.textContent = "0.0";
            }
        }, 180);
    });

    updateSetup();
}
