document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // 1. LIVE DATE AND CLOCK
    // =========================================

    function updateClock() {
        const now = new Date();

        const dateElement = document.getElementById("currentDate");
        const timeElement = document.getElementById("currentTime");

        if (dateElement) {
            dateElement.textContent = now.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
        }

        if (timeElement) {
            timeElement.textContent = now.toLocaleTimeString("en-IN");
        }
    }

    updateClock();
    setInterval(updateClock, 1000);


    // =========================================
    // 2. SECTION NAVIGATION
    // =========================================

    const navLinks = document.querySelectorAll(".nav-link[data-section]");

    const sections = [
        "overview",
        "parking-map",
        "entry",
        "exit",
        "records"
    ];

    function showSection(sectionId) {

        sections.forEach(function (id) {
            const section = document.getElementById(id);

            if (section) {
                section.classList.remove("active");
            }
        });

        navLinks.forEach(function (link) {
            link.classList.remove("active");
        });

        const selectedSection = document.getElementById(sectionId);

        if (selectedSection) {
            selectedSection.classList.add("active");
        }

        const selectedLink = document.querySelector(
            `.nav-link[data-section="${sectionId}"]`
        );

        if (selectedLink) {
            selectedLink.classList.add("active");
        }

        const breadcrumb = document.querySelector(".breadcrumb");

        if (breadcrumb) {
            const names = {
                overview: "OVERVIEW",
                "parking-map": "PARKING MAP",
                entry: "VEHICLE ENTRY",
                exit: "VEHICLE EXIT",
                records: "VEHICLE RECORDS"
            };

            breadcrumb.textContent = "SMARTPARK / " + names[sectionId];
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // Sidebar navigation
    navLinks.forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            const sectionId = this.dataset.section;

            showSection(sectionId);

            history.replaceState(null, "", "#" + sectionId);

        });

    });

    // Dashboard buttons also navigate
    document.querySelectorAll(".section-link").forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            const sectionId = this.getAttribute("href").replace("#", "");

            if (sections.includes(sectionId)) {
                showSection(sectionId);
                history.replaceState(null, "", "#" + sectionId);
            }

        });

    });

    // Open correct section when page loads
    const initialSection = window.location.hash.replace("#", "");

    if (sections.includes(initialSection)) {
        showSection(initialSection);
    } else {
        showSection("overview");
    }


    // =========================================
    // 3. THEME SWITCHER
    // =========================================

    const themeButtons = document.querySelectorAll(".theme-btn");

    function applyTheme(theme) {

        document.body.setAttribute("data-theme", theme);

        localStorage.setItem("smartpark-theme", theme);

        themeButtons.forEach(function (button) {

            button.classList.toggle(
                "active",
                button.dataset.theme === theme
            );

        });
    }

    const savedTheme = localStorage.getItem("smartpark-theme") || "default";

    applyTheme(savedTheme);

    themeButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            applyTheme(this.dataset.theme);

        });

    });


    // =========================================
    // 4. PARKING SLOT FILTER
    // =========================================

    const filterButtons = document.querySelectorAll(".filter-btn");
    const parkingSlots = document.querySelectorAll(".parking-slot");

    filterButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            filterButtons.forEach(function (btn) {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            const selectedType = this.dataset.filter;

            parkingSlots.forEach(function (slot) {

                const slotType = slot.dataset.type;

                if (selectedType === "All" || slotType === selectedType) {
                    slot.style.display = "flex";
                } else {
                    slot.style.display = "none";
                }

            });

        });

    });


    // =========================================
    // 5. VEHICLE SEARCH
    // =========================================

    const searchInput = document.getElementById("vehicleSearch");
    const tableBody = document.getElementById("vehicleTableBody");
    const recordCount = document.getElementById("recordCount");

    if (searchInput && tableBody) {

        searchInput.addEventListener("input", function () {

            const searchValue = this.value.trim().toLowerCase();
            const rows = tableBody.querySelectorAll("tr");

            let visibleCount = 0;

            rows.forEach(function (row) {

                const vehicle = row.dataset.search || "";

                if (vehicle.includes(searchValue)) {
                    row.style.display = "";
                    visibleCount++;
                } else {
                    row.style.display = "none";
                }

            });

            if (recordCount) {
                recordCount.textContent = visibleCount + " vehicle(s)";
            }

        });

    }


    // =========================================
    // 6. VEHICLE NUMBER FORMATTING
    // =========================================

    function normalizeVehicleNumber(value) {
        return value.toUpperCase().replace(/\s+/g, "").trim();
    }

    const entryVehicleNumber = document.getElementById("entryVehicleNumber");

    if (entryVehicleNumber) {

        entryVehicleNumber.addEventListener("input", function () {

            this.value = normalizeVehicleNumber(this.value);

        });

    }

    const exitVehicleNumber = document.getElementById("exitVehicleNumber");

    if (exitVehicleNumber) {

        exitVehicleNumber.addEventListener("input", function () {

            this.value = normalizeVehicleNumber(this.value);

        });

    }


    // =========================================
    // 7. ENTRY CONFIRMATION
    // =========================================

    const entryForm = document.getElementById("entryForm");

    if (entryForm) {

        entryForm.addEventListener("submit", function (event) {

            const vehicleNumber =
                normalizeVehicleNumber(entryVehicleNumber.value);

            const vehicleType =
                document.getElementById("entryVehicleType").value;

            if (!vehicleNumber || !vehicleType) {

                alert("Please enter the vehicle number and select its type.");

                event.preventDefault();
                return;

            }

            entryVehicleNumber.value = vehicleNumber;

            const confirmed = confirm(
                "Confirm vehicle entry?\n\n" +
                "Vehicle: " + vehicleNumber + "\n" +
                "Type: " + vehicleType + "\n\n" +
                "The system will allocate the first available slot."
            );

            if (!confirmed) {
                event.preventDefault();
            }

        });

    }


    // =========================================
    // 8. EXIT CONFIRMATION
    // =========================================

    const exitForm = document.getElementById("exitForm");

    if (exitForm) {

        exitForm.addEventListener("submit", function (event) {

            const vehicleNumber =
                normalizeVehicleNumber(exitVehicleNumber.value);

            if (!vehicleNumber) {

                alert("Please enter the vehicle registration number.");

                event.preventDefault();
                return;

            }

            exitVehicleNumber.value = vehicleNumber;

            const confirmed = confirm(
                "Confirm vehicle exit?\n\n" +
                "Vehicle: " + vehicleNumber + "\n\n" +
                "The parking duration and fee will be calculated."
            );

            if (!confirmed) {
                event.preventDefault();
            }

        });

    }


    // =========================================
    // 9. DASHBOARD API REFRESH
    // =========================================

    async function refreshDashboard() {

        try {

            const response = await fetch("/api/dashboard/", {
                method: "GET",
                headers: {
                    "X-Requested-With": "XMLHttpRequest"
                }
            });

            if (!response.ok) {
                return;
            }

            const data = await response.json();

            setText("totalSlots", data.total);
            setText("occupiedSlots", data.occupied);
            setText("availableSlots", data.available);
            setText("vehiclesToday", data.vehicles_today ?? 0);

            setText("heroAvailable", data.available);
            setText("heroOccupancy", data.occupancy + "%");
            setText("occupancyValue", data.occupancy + "%");

            setText("legendOccupied", data.occupied);
            setText("legendAvailable", data.available);

            const ring = document.getElementById("occupancyRing");

            if (ring) {
                ring.style.setProperty("--percentage", data.occupancy);
            }

        } catch (error) {

            console.log("Dashboard update:", error.message);

        }

    }


    function setText(id, value) {

        const element = document.getElementById(id);

        if (element && value !== undefined && value !== null) {
            element.textContent = value;
        }

    }

    refreshDashboard();
    setInterval(refreshDashboard, 10000);


    console.log("SmartPark interface initialized successfully.");

});
