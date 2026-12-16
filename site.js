document.querySelectorAll(".menu-toggle").forEach((toggle) => {
    const menu = document.getElementById(toggle.getAttribute("aria-controls"));
    const siteNav = toggle.closest(".site-nav");

    if (!menu || !siteNav) {
        return;
    }

    const closeMenu = (restoreFocus = false) => {
        if (toggle.getAttribute("aria-expanded") !== "true") {
            return;
        }

        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
        if (restoreFocus) {
            toggle.focus();
        }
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
            closeMenu(true);
        }
    });

    document.addEventListener("click", (event) => {
        if (!siteNav.contains(event.target)) {
            closeMenu();
        }
    });
});

document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
});

const imageDialog = document.querySelector(".image-dialog");

if (imageDialog) {
    document.querySelectorAll(".image-open").forEach((button) => {
        button.addEventListener("click", () => {
            const sourceImage = button.querySelector("img");
            const card = button.closest(".collection-card");
            const cardTitle = card?.querySelector("h3");
            const dialogImage = imageDialog.querySelector("img");
            const dialogTitle = imageDialog.querySelector("p strong");
            const dialogNote = imageDialog.querySelector("p span");
            const note = button.dataset.note
                || card?.dataset.note
                || card?.querySelector(".card-kicker")?.textContent.trim()
                || "Beta Mechanic Gallery";

            dialogImage.src = sourceImage.src;
            dialogImage.alt = sourceImage.alt;
            dialogTitle.textContent = cardTitle?.textContent.trim() || sourceImage.alt;
            if (dialogNote) {
                dialogNote.textContent = `— ${note}`;
            }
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
    const emailFallback = document.querySelector("#email-fallback");
    const submitButton = contactForm.querySelector('[type="submit"]');
    const recipient = "edegbejayden@gmail.com";
    const endpoint = `https://formsubmit.co/ajax/${recipient}`;
    let preparedMessage = "";

    const showFeedback = (message, isError = false, includeMessage = false) => {
        feedback.dataset.error = String(isError);
        feedback.replaceChildren();

        const summary = document.createElement("p");
        summary.textContent = message;
        feedback.append(summary);

        if (includeMessage) {
            const preview = document.createElement("pre");
            preview.className = "prepared-message";
            preview.textContent = preparedMessage;
            feedback.append(preview);
        }

        feedback.hidden = false;
    };

    messageField.addEventListener("input", () => {
        messageCount.textContent = String(messageField.value.length);
    });

    contactForm.addEventListener("submit", async (event) => {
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
        const subject = `Beta Mechanic — ${formData.get("topic")}`;
        const mailto = new URLSearchParams({
            subject,
            body: preparedMessage
        });
        emailFallback.href = `mailto:${recipient}?${mailto.toString()}`;
        emailFallback.hidden = true;
        copyButton.hidden = true;
        feedback.hidden = true;

        const originalButtonContent = submitButton.innerHTML;
        submitButton.disabled = true;
        contactForm.setAttribute("aria-busy", "true");
        submitButton.textContent = "Sending…";
        showFeedback("Sending your message securely through the email relay.");

        try {
            if (formData.get("_honey")) {
                throw new Error("This submission did not pass the spam check.");
            }

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: formData.get("name"),
                    email: formData.get("email"),
                    topic: formData.get("topic"),
                    message: formData.get("message"),
                    _subject: subject,
                    _replyto: formData.get("email"),
                    _captcha: "false"
                })
            });
            const responseBody = await response.text();
            let result;

            try {
                result = JSON.parse(responseBody);
            } catch {
                throw new Error("The email relay returned an unreadable response.");
            }

            if (!response.ok) {
                throw new Error(result.message || `The email relay returned HTTP ${response.status}.`);
            }

            if (result.success !== true && String(result.success).toLowerCase() !== "true") {
                throw new Error(result.message || "The email relay did not confirm delivery.");
            }

            showFeedback(`Message sent to ${recipient}. Thanks for getting in touch.`);
        } catch (error) {
            const detail = error instanceof Error ? ` ${error.message}` : " An unexpected delivery error occurred.";
            showFeedback(`We couldn't deliver your message.${detail} Use either fallback below.`, true, true);
            emailFallback.hidden = false;
            copyButton.hidden = false;
        } finally {
            submitButton.disabled = false;
            contactForm.removeAttribute("aria-busy");
            submitButton.innerHTML = originalButtonContent;
        }
    });

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(preparedMessage);
            showFeedback("Message copied. Open your email app and paste it into a new message.");
        } catch (error) {
            const detail = error instanceof Error ? ` ${error.message}` : "";
            showFeedback(`Clipboard access failed.${detail} Select and copy the message below.`, true, true);
        }
    });
}
