const airports = [
    { name: "Mumbai (CSMIA)", code: "VABB", lat: 19.0896, long: 72.8656, type: "International Hub", wind: "270/12KT", vis: "4000M" },
    { name: "Pune", code: "VAPO", lat: 18.5821, long: 73.9197, type: "Regional", wind: "240/05KT", vis: "8000M" },
    { name: "Nagpur", code: "VANP", lat: 21.0922, long: 79.0472, type: "Regional", wind: "090/08KT", vis: "6000M" },
    { name: "Aurangabad", code: "VAAU", lat: 19.8596, long: 75.3980, type: "Regional", wind: "310/06KT", vis: "9999M" },
    { name: "Nashik (Ozar)", code: "VAOZ", lat: 20.1189, long: 73.9135, type: "Regional", wind: "280/10KT", vis: "7000M" },
    { name: "Kolhapur", code: "VAKP", lat: 16.6636, long: 74.2861, type: "Regional", wind: "250/04KT", vis: "9999M" },
    { name: "Shirdi", code: "VASH", lat: 19.6917, long: 74.3753, type: "Regional", wind: "CALM", vis: "8000M" },
    { name: "Nanded", code: "VAND", lat: 19.1837, long: 77.3190, type: "Regional", wind: "020/03KT", vis: "9999M" },
    { name: "Ratnagiri", code: "VARG", lat: 17.0125, long: 73.3283, type: "Regional", wind: "270/14KT", vis: "5000M" },
    { name: "Sindhudurg", code: "VADW", lat: 16.0028, long: 73.5283, type: "Regional", wind: "240/08KT", vis: "9000M" },
    { name: "Gondia", code: "VAGD", lat: 21.4120, long: 80.1270, type: "Regional", wind: "110/05KT", vis: "9999M" },
    { name: "Goa (Dabolim)", code: "VOGO", lat: 15.3800, long: 73.8333, type: "Regional", wind: "260/15KT", vis: "6000M" }
];

const highlightStates = ["maharashtra", "goa"];

document.addEventListener("DOMContentLoaded", async () => {
    const mainSvg = d3.select("#main-map");
    const insetSvg = d3.select("#inset-map");

    // Live Clock
    setInterval(() => {
        document.getElementById("clock").innerText = new Date().toUTCString().split(' ')[4] + " UTC";
    }, 1000);

    const width = document.getElementById("map-viewport").clientWidth;
    const height = document.getElementById("map-viewport").clientHeight;

    // Projections
    const mainProjection = d3.geoMercator()
        .center([82, 22])
        .scale(1200)
        .translate([width / 2, height / 2]);

    const insetProjection = d3.geoMercator()
        .center([76, 18.5])
        .scale(2800)
        .translate([120, 140]);

    const path = d3.geoPath().projection(mainProjection);
    const insetPath = d3.geoPath().projection(insetProjection);

    // Sidebar & Selection Logic
    const airportNavList = d3.select("#airport-nav-list");
    let selectedAirportCode = null;

    const selectAirport = (airport) => {
        selectedAirportCode = airport.code;

        // Update Sidebar
        d3.selectAll("#airport-nav-list li").classed("active", d => d.code === selectedAirportCode);

        // Update Map Pins
        d3.selectAll(".airport-pin").classed("active", d => d.code === selectedAirportCode);

        // Update Info Panel
        document.getElementById("no-selection-msg").classList.add("hidden");
        document.getElementById("airport-details").classList.remove("hidden");
        document.getElementById("det-name").innerText = airport.name;
        document.getElementById("det-code").innerText = airport.code;
        document.getElementById("det-wind").innerText = airport.wind;
        document.getElementById("det-vis").innerText = airport.vis;
        document.getElementById("det-metar").innerText = `METAR ${airport.code} ${new Date().getUTCDay()}${new Date().getUTCHours()}30Z ${airport.wind.replace('/', '')} ${airport.vis.replace('M', '')} HZ NSC 22/16 Q1012 NOSIG`;
    };

    // Load GeoJSON
    try {
        const url = "https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson";
        const response = await fetch(url);
        const geoData = await response.json();

        // Populate Sidebar
        airports.forEach(a => {
            const li = airportNavList.append("li")
                .datum(a)
                .on("click", () => selectAirport(a));

            li.html(`<span class="nav-name">${a.name}</span><span class="nav-code">${a.code}</span>`);
        });

        const dropletPath = "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z";

        // Zoom Logic for Main Map
        const zoomLayer = mainSvg.append("g").attr("id", "zoom-container");

        const zoom = d3.zoom()
            .scaleExtent([0.5, 8])
            .on("zoom", (event) => {
                zoomLayer.attr("transform", event.transform);
            });

        mainSvg.call(zoom);

        const renderMap = (svgContainer, projection, geoPath, isInset = false) => {
            // If it's the main map, we render into the zoomLayer instead of the SVG directly
            const target = isInset ? svgContainer.append("g") : zoomLayer;

            const stateGroup = target.append("g");

            // Draw states
            stateGroup.selectAll(".state-color")
                .data(geoData.features)
                .enter()
                .append("path")
                .attr("d", geoPath)
                .attr("class", d => {
                    const name = (d.properties.NAME_1 || d.properties.st_nm || d.properties.NAME || "").toLowerCase();
                    const highlight = highlightStates.includes(name);
                    return `state-color ${highlight ? 'highlighted' : 'muted'}`;
                });

            // Draw State Names
            const labelGroup = target.append("g").attr("class", "state-label-group");
            labelGroup.selectAll(".state-map-label")
                .data(geoData.features)
                .enter()
                .append("text")
                .attr("class", d => {
                    const name = (d.properties.NAME_1 || d.properties.st_nm || d.properties.NAME || "").toLowerCase();
                    const highlight = highlightStates.includes(name);
                    return `state-map-label ${highlight ? 'highlighted' : 'muted'}`;
                })
                .attr("transform", d => {
                    const centroid = projection(d3.geoCentroid(d));
                    return centroid ? `translate(${centroid[0]}, ${centroid[1]})` : null;
                })
                .attr("text-anchor", "middle")
                .attr("font-size", isInset ? "12px" : "8px")
                .text(d => d.properties.NAME_1 || d.properties.st_nm || d.properties.NAME);

            // Graticule
            const graticule = d3.geoGraticule().step([5, 5]);
            target.append("path")
                .datum(graticule)
                .attr("class", "graticule")
                .attr("d", geoPath);

            // Pins
            const pinGroup = target.append("g");
            airports.forEach(a => {
                const coords = projection([a.long, a.lat]);
                if (!coords) return;

                const pin = pinGroup.append("g")
                    .datum(a)
                    .attr("class", `airport-pin ${a.code === 'VABB' ? 'hub' : ''}`)
                    .attr("id", `pin-${a.code}-${isInset ? 'inset' : 'main'}`)
                    .attr("transform", `translate(${coords[0]}, ${coords[1]}) scale(${isInset ? 1.2 : 0.8})`)
                    .on("click", () => {
                        console.log(`Pin Clicked: ${a.code}`);
                        selectAirport(a);
                        // Toggle warning logic: self and Mumbai
                        const mainPin = d3.select(`#pin-${a.code}-main`);
                        const isWarning = !mainPin.classed("warning");

                        ["VABB", a.code].forEach(code => {
                            d3.selectAll(`.airport-pin[id*="${code}"]`).classed("warning", isWarning);
                        });
                    });

                const pinBody = pin.append("g").attr("class", "pin-body");
                pinBody.append("circle").attr("class", "sonar").attr("cx", 0).attr("cy", -13).attr("r", 0);
                pinBody.append("path")
                    .attr("class", "droplet-path")
                    .attr("d", dropletPath)
                    .attr("transform", "translate(-12, -22)");
                pinBody.append("circle")
                    .attr("class", "pin-center")
                    .attr("cx", 0)
                    .attr("cy", -13)
                    .attr("r", 3);

                pin.append("text")
                    .attr("class", "airport-label")
                    .attr("dx", 0)
                    .attr("dy", -28)
                    .attr("text-anchor", "middle")
                    .text(isInset ? a.name : a.code);
            });
        };

        renderMap(mainSvg, mainProjection, path);
        renderMap(insetSvg, insetProjection, insetPath, true);

        // Map Interaction events
        d3.select("#zoom-in").on("click", () => {
            mainSvg.transition().duration(400).call(zoom.scaleBy, 1.5);
        });

        d3.select("#zoom-out").on("click", () => {
            mainSvg.transition().duration(400).call(zoom.scaleBy, 0.6);
        });

        d3.select("#zoom-reset").on("click", () => {
            mainSvg.transition().duration(750)
                .call(zoom.transform, d3.zoomIdentity);
        });

    } catch (err) {
        console.error("Dashboard error:", err);
    }
});