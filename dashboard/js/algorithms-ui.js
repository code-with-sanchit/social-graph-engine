/**
 * algorithms-ui.js
 * Controls the Algorithmic Workbench, Metrics Bar, Inspector Drawer,
 * and Graph Mutations in the Social Graph Engine Dashboard.
 */

class AlgorithmsUI {
    constructor() {
        this.currentGraph = null;
        this.currentCommunities = [];
        this.selectedUser = "alice";
        this.init();
    }

    async init() {
        this.bindEvents();
        window.engine.subscribe(() => this.refreshAll());
        await this.refreshAll();

        // Check backend every 5 seconds
        setInterval(async () => {
            const wasConnected = window.engine.isBackendConnected;
            const nowConnected = await window.engine.checkBackendConnection();
            if (wasConnected !== nowConnected) {
                this.updateBackendBadge();
            }
        }, 5000);
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll("[data-tab-target]").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const target = e.currentTarget.getAttribute("data-tab-target");
                this.switchTab(target);
            });
        });

        // Quick Graph Actions
        const resetBtn = document.getElementById("btn-reset-graph");
        if (resetBtn) resetBtn.addEventListener("click", () => this.handleResetData());

        const resolveBtn = document.getElementById("btn-resolve-symmetric");
        if (resolveBtn) resolveBtn.addEventListener("click", () => this.handleResolveSymmetric());

        // Algorithm 1: Shortest Path
        const spBtn = document.getElementById("btn-find-path");
        if (spBtn) spBtn.addEventListener("click", () => this.runShortestPath());

        const spClearBtn = document.getElementById("btn-clear-path");
        if (spClearBtn) spClearBtn.addEventListener("click", () => this.clearShortestPath());

        // Algorithm 2: PYMK
        const pymkUserSelect = document.getElementById("select-pymk-user");
        if (pymkUserSelect) pymkUserSelect.addEventListener("change", () => this.runPYMK());

        const pymkKSlider = document.getElementById("slider-pymk-k");
        if (pymkKSlider) {
            pymkKSlider.addEventListener("input", (e) => {
                document.getElementById("pymk-k-value").textContent = e.target.value;
                this.runPYMK();
            });
        }

        // Algorithm 3: Influencers
        const infKSlider = document.getElementById("slider-inf-k");
        if (infKSlider) {
            infKSlider.addEventListener("input", (e) => {
                document.getElementById("inf-k-value").textContent = e.target.value;
                this.runInfluencers();
            });
        }

        // Algorithm 5: Reach
        const reachUserSelect = document.getElementById("select-reach-user");
        if (reachUserSelect) reachUserSelect.addEventListener("change", () => this.runReach());

        // Mutations Form: Add User
        const addUserForm = document.getElementById("form-add-user");
        if (addUserForm) {
            addUserForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const input = document.getElementById("input-new-user");
                if (input && input.value.trim()) {
                    this.handleAddUser(input.value.trim());
                    input.value = "";
                }
            });
        }

        // Mutations Form: Add Friend
        const addFriendForm = document.getElementById("form-add-friend");
        if (addFriendForm) {
            addFriendForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const a = document.getElementById("select-friend-a").value;
                const b = document.getElementById("select-friend-b").value;
                if (a && b) this.handleAddFriend(a, b);
            });
        }

        // Mutations Form: Follow
        const followForm = document.getElementById("form-follow");
        if (followForm) {
            followForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const from = document.getElementById("select-follow-from").value;
                const to = document.getElementById("select-follow-to").value;
                if (from && to) this.handleFollow(from, to);
            });
        }

        // Canvas controls
        const zoomIn = document.getElementById("btn-zoom-in");
        if (zoomIn) zoomIn.addEventListener("click", () => {
            if (window.visualizer) window.visualizer.zoom = Math.min(3.5, window.visualizer.zoom * 1.2);
        });

        const zoomOut = document.getElementById("btn-zoom-out");
        if (zoomOut) zoomOut.addEventListener("click", () => {
            if (window.visualizer) window.visualizer.zoom = Math.max(0.25, window.visualizer.zoom / 1.2);
        });

        const fitScreen = document.getElementById("btn-fit-screen");
        if (fitScreen) fitScreen.addEventListener("click", () => {
            if (window.visualizer) window.visualizer.fitToScreen();
        });

        const togglePhysics = document.getElementById("btn-toggle-physics");
        if (togglePhysics) togglePhysics.addEventListener("click", () => {
            if (window.visualizer) {
                window.visualizer.physicsEnabled = !window.visualizer.physicsEnabled;
                togglePhysics.classList.toggle("bg-indigo-600", window.visualizer.physicsEnabled);
                togglePhysics.classList.toggle("bg-slate-700", !window.visualizer.physicsEnabled);
                togglePhysics.title = window.visualizer.physicsEnabled ? "Pause Physics" : "Resume Physics";
            }
        });

        const toggleFollows = document.getElementById("btn-toggle-follows");
        if (toggleFollows) toggleFollows.addEventListener("click", () => {
            if (window.visualizer) {
                window.visualizer.showFollowRequests = !window.visualizer.showFollowRequests;
                toggleFollows.classList.toggle("bg-pink-600", window.visualizer.showFollowRequests);
                toggleFollows.classList.toggle("bg-slate-700", !window.visualizer.showFollowRequests);
            }
        });

        // Search user in topology
        const searchInput = document.getElementById("input-search-node");
        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                const query = e.target.value.trim().toLowerCase();
                this.handleSearchNode(query);
            });
        }

        // Close Inspector
        const closeInspector = document.getElementById("btn-close-inspector");
        if (closeInspector) {
            closeInspector.addEventListener("click", () => {
                document.getElementById("user-inspector-drawer").classList.add("hidden");
            });
        }

        // Inspector callback wire
        window.selectUserForInspection = (id) => this.inspectUser(id);
    }

    switchTab(tabId) {
        document.querySelectorAll("[data-tab-target]").forEach(btn => {
            const isCurrent = btn.getAttribute("data-tab-target") === tabId;
            btn.classList.toggle("text-white", isCurrent);
            btn.classList.toggle("bg-indigo-600", isCurrent);
            btn.classList.toggle("text-slate-400", !isCurrent);
            btn.classList.toggle("hover:text-slate-200", !isCurrent);
        });

        document.querySelectorAll(".tab-pane").forEach(pane => {
            pane.classList.toggle("hidden", pane.id !== tabId);
        });

        if (tabId === "tab-topology" && window.visualizer) {
            setTimeout(() => {
                window.visualizer.resize();
                window.visualizer.fitToScreen();
            }, 100);
        }

        if (tabId === "tab-social" && window.socialDemo) {
            window.socialDemo.render();
        }
    }

    logActivity(type, message, details = "") {
        const consoleEl = document.getElementById("activity-log-container");
        if (!consoleEl) return;

        const time = new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
        const row = document.createElement("div");
        row.className = "flex items-start gap-2 py-1 border-b border-slate-800/80 font-mono text-xs";

        const badgeColors = {
            BFS: "text-sky-400 bg-sky-950/60 border-sky-800",
            HEAP: "text-amber-400 bg-amber-950/60 border-amber-800",
            COMMUNITY: "text-emerald-400 bg-emerald-950/60 border-emerald-800",
            MUTATION: "text-pink-400 bg-pink-950/60 border-pink-800",
            ENGINE: "text-indigo-400 bg-indigo-950/60 border-indigo-800"
        };
        const badgeClass = badgeColors[type] || "text-slate-400 bg-slate-800";

        row.innerHTML = `
            <span class="text-slate-500 shrink-0">${time}</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border ${badgeClass}">${type}</span>
            <span class="text-slate-200">${message}</span>
            ${details ? `<span class="text-slate-400 text-[11px] ml-auto shrink-0">${details}</span>` : ""}
        `;

        consoleEl.prepend(row);
        while (consoleEl.children.length > 25) {
            consoleEl.removeChild(consoleEl.lastChild);
        }
    }

    async refreshAll() {
        const graph = await window.engine.getGraph();
        this.currentGraph = graph;
        this.currentCommunities = await window.engine.getCommunities();

        this.updateBackendBadge();
        this.updateMetrics(graph);
        this.populateSelects(graph);

        // Update Visualizer
        if (window.visualizer) {
            window.visualizer.updateData(graph, this.currentCommunities);
        }

        // Run default algorithm views
        await this.runPYMK();
        await this.runInfluencers();
        await this.runCommunities();
        await this.runReach();
        this.renderSymmetricList();

        // Update Social Demo if open
        if (window.socialDemo) {
            window.socialDemo.render();
        }
    }

    updateBackendBadge() {
        const badge = document.getElementById("backend-status-badge");
        if (!badge) return;

        if (window.engine.isBackendConnected) {
            const port = window.engine.activePort || 8088;
            badge.innerHTML = `
                <span class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span class="text-emerald-300 font-medium">Java REST Backend Active (Port ${port})</span>
            `;
            badge.className = "flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-emerald-950/60 border border-emerald-800/80 shadow-sm";
        } else {
            badge.innerHTML = `
                <span class="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                <span class="text-amber-300 font-medium">In-Memory Engine (Client-Side)</span>
            `;
            badge.className = "flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-amber-950/60 border border-amber-800/80 shadow-sm";
        }
    }

    updateMetrics(graph) {
        if (!graph || !graph.users) return;

        const numUsers = graph.users.length;
        let numFriendships = 0;
        let numFollows = 0;
        let maxDegree = 0;
        let topUser = "None";

        for (const u of graph.users) {
            const fCount = (graph.friends[u] || []).length;
            numFriendships += fCount;
            numFollows += (graph.follows[u] || []).length;
            if (fCount > maxDegree) {
                maxDegree = fCount;
                topUser = u;
            }
        }
        numFriendships = Math.floor(numFriendships / 2);

        // Density = 2E / (V * (V - 1))
        const maxPossibleEdges = numUsers > 1 ? (numUsers * (numUsers - 1)) / 2 : 1;
        const density = numUsers > 1 ? (numFriendships / maxPossibleEdges) * 100 : 0;

        document.getElementById("stat-users-count").textContent = numUsers;
        document.getElementById("stat-friendships-count").textContent = numFriendships;
        document.getElementById("stat-density").textContent = `${density.toFixed(1)}%`;
        document.getElementById("stat-clusters-count").textContent = this.currentCommunities.length;
        document.getElementById("stat-follows-count").textContent = numFollows;
        document.getElementById("stat-top-influencer").textContent = `${topUser} (${maxDegree})`;
    }

    populateSelects(graph) {
        if (!graph || !graph.users) return;
        const users = graph.users;

        const populate = (selectId, defaultValue, excludeId) => {
            const select = document.getElementById(selectId);
            if (!select) return;
            const prevValue = select.value || defaultValue;
            select.innerHTML = "";

            users.forEach(u => {
                if (u === excludeId) return;
                const opt = document.createElement("option");
                opt.value = u;
                opt.textContent = `${u} (${(graph.friends[u] || []).length} friends)`;
                if (u === prevValue) opt.selected = true;
                select.appendChild(opt);
            });
        };

        populate("select-sp-from", "alice");
        populate("select-sp-to", "mia");
        populate("select-pymk-user", "alice");
        populate("select-reach-user", "alice");
        populate("select-friend-a", "alice");
        populate("select-friend-b", "ken");
        populate("select-follow-from", "carol");
        populate("select-follow-to", "ken");
    }

    // ==================== ALGORITHMS ====================

    async runShortestPath() {
        const from = document.getElementById("select-sp-from").value;
        const to = document.getElementById("select-sp-to").value;
        const resultEl = document.getElementById("sp-result-container");
        if (!from || !to || !resultEl) return;

        const startTime = performance.now();
        const res = await window.engine.getShortestPath(from, to);
        const duration = (performance.now() - startTime).toFixed(2);

        if (!res.found || res.degrees === -1) {
            resultEl.innerHTML = `
                <div class="p-3.5 rounded-lg bg-red-950/40 border border-red-800/60 text-red-300 text-sm flex items-center gap-3">
                    <span class="text-xl">⚠️</span>
                    <div>
                        <div class="font-semibold">No Path Exists</div>
                        <div class="text-xs text-red-400">${from} and ${to} reside in disconnected network communities.</div>
                    </div>
                </div>
            `;
            if (window.visualizer) window.visualizer.clearHighlightPath();
            this.logActivity("BFS", `No path between ${from} and ${to}`, `${duration}ms`);
            return;
        }

        // Highlight path in visualizer
        if (window.visualizer) {
            window.visualizer.setHighlightPath(res.path);
        }

        const hopsHtml = res.path.map((user, idx) => `
            <div class="flex items-center gap-1.5">
                <span class="px-2.5 py-1 rounded-md bg-sky-950 border border-sky-800 text-sky-200 text-xs font-semibold shadow">
                    ${user}
                </span>
                ${idx < res.path.length - 1 ? `<span class="text-sky-400 font-bold">➔</span>` : ""}
            </div>
        `).join("");

        resultEl.innerHTML = `
            <div class="p-4 rounded-xl bg-slate-900/90 border border-sky-900/60 shadow-lg space-y-3">
                <div class="flex items-center justify-between text-xs">
                    <span class="text-sky-400 font-semibold uppercase tracking-wider">Shortest Path Found</span>
                    <span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-bold text-[11px]">
                        ${res.degrees} Degrees of Separation (${res.path.length} Nodes)
                    </span>
                </div>
                <div class="flex flex-wrap items-center gap-2 pt-1">
                    ${hopsHtml}
                </div>
                <div class="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800">
                    <span>Algorithm: Multi-node BFS with predecessor parent map</span>
                    <span>O(V + E) • ${duration}ms</span>
                </div>
            </div>
        `;

        this.logActivity("BFS", `Shortest path: ${from} ➔ ${to} (${res.degrees} hops)`, `${duration}ms`);
    }

    clearShortestPath() {
        if (window.visualizer) window.visualizer.clearHighlightPath();
        const resultEl = document.getElementById("sp-result-container");
        if (resultEl) resultEl.innerHTML = "";
    }

    async runPYMK() {
        const user = document.getElementById("select-pymk-user").value || "alice";
        const k = parseInt(document.getElementById("slider-pymk-k").value || 5, 10);
        const container = document.getElementById("pymk-results-list");
        if (!container) return;

        const startTime = performance.now();
        const suggestions = await window.engine.getSuggestions(user, k);
        const duration = (performance.now() - startTime).toFixed(2);

        if (suggestions.length === 0) {
            container.innerHTML = `
                <div class="p-4 rounded-lg bg-slate-900/60 border border-slate-800 text-slate-400 text-xs text-center">
                    No distance-2 recommendations available for ${user}.
                </div>
            `;
            return;
        }

        container.innerHTML = suggestions.map((s, idx) => {
            const profile = getUserProfile(s.name);
            const mutualText = s.mutualFriends && s.mutualFriends.length > 0
                ? s.mutualFriends.join(", ")
                : `${s.mutualCount} common`;

            return `
                <div class="p-3 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-indigo-600/50 transition flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-bold text-slate-500 w-4">#${idx + 1}</span>
                        <img src="${profile.avatar}" class="w-9 h-9 rounded-full object-cover border border-slate-700" alt="${s.name}">
                        <div>
                            <div class="text-sm font-semibold text-white flex items-center gap-1.5">
                                <span>${profile.name}</span>
                                <span class="text-xs text-slate-400 font-mono">@${s.name}</span>
                            </div>
                            <div class="text-[11px] text-indigo-400 flex items-center gap-1">
                                <span>👥 ${s.mutualCount} mutual friends:</span>
                                <span class="text-slate-400 italic">${mutualText}</span>
                            </div>
                        </div>
                    </div>
                    <button onclick="window.algorithmsUI.handleAddFriend('${user}', '${s.name}')"
                            class="px-3 py-1 rounded-md text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1">
                        <span>+ Add</span>
                    </button>
                </div>
            `;
        }).join("");

        this.logActivity("HEAP", `Ranked ${suggestions.length} PYMK suggestions for ${user} (Max-Heap)`, `${duration}ms`);
    }

    async runInfluencers() {
        const k = parseInt(document.getElementById("slider-inf-k").value || 5, 10);
        const container = document.getElementById("inf-results-list");
        if (!container) return;

        const startTime = performance.now();
        const influencers = await window.engine.getInfluencers(k);
        const duration = (performance.now() - startTime).toFixed(2);

        const maxDegree = influencers.length > 0 ? influencers[0].degree : 1;

        container.innerHTML = influencers.map((inf) => {
            const profile = getUserProfile(inf.name);
            const percent = Math.round((inf.degree / Math.max(1, maxDegree)) * 100);
            const rankBadges = ["🥇", "🥈", "🥉"];
            const rankIcon = inf.rank <= 3 ? rankBadges[inf.rank - 1] : `#${inf.rank}`;

            return `
                <div class="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center gap-3">
                    <div class="text-sm font-bold text-amber-400 w-6 text-center">${rankIcon}</div>
                    <img src="${profile.avatar}" class="w-8 h-8 rounded-full object-cover border border-slate-700" alt="${inf.name}">
                    <div class="flex-1">
                        <div class="flex items-center justify-between text-xs font-semibold mb-1">
                            <span class="text-white">${profile.name} <span class="text-slate-400 font-mono">@${inf.name}</span></span>
                            <span class="text-amber-400 font-bold">${inf.degree} Connections</span>
                        </div>
                        <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div class="bg-gradient-to-r from-amber-500 to-indigo-500 h-1.5 rounded-full" style="width: ${percent}%"></div>
                        </div>
                    </div>
                </div>
            `;
        }).join("");

        this.logActivity("HEAP", `Computed Top-${k} Influencers via bounded Min-Heap O(N log K)`, `${duration}ms`);
    }

    async runCommunities() {
        const container = document.getElementById("comm-results-list");
        if (!container) return;

        const communities = this.currentCommunities;
        container.innerHTML = communities.map((comm) => {
            const colors = ["indigo", "emerald", "amber", "pink", "cyan"];
            const color = colors[(comm.id - 1) % colors.length];

            const memberBadges = comm.members.map(m => `
                <span class="px-2 py-0.5 rounded text-xs bg-slate-800 text-slate-200 border border-slate-700 font-mono cursor-pointer hover:border-${color}-500"
                      onclick="window.selectUserForInspection('${m}')">
                    ${m}
                </span>
            `).join("");

            return `
                <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <span class="w-3 h-3 rounded-full bg-${color}-500 inline-block"></span>
                            <span class="text-sm font-bold text-white">Friend Group #${comm.id}</span>
                        </div>
                        <span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                            ${comm.size} Members
                        </span>
                    </div>
                    <div class="flex flex-wrap gap-1.5 pt-1">
                        ${memberBadges}
                    </div>
                </div>
            `;
        }).join("");
    }

    async runReach() {
        const user = document.getElementById("select-reach-user").value || "alice";
        const container = document.getElementById("reach-results-container");
        if (!container) return;

        const startTime = performance.now();
        const reach = await window.engine.getDistances(user);
        const duration = (performance.now() - startTime).toFixed(2);

        const totalUsers = this.currentGraph ? this.currentGraph.users.length : 1;
        const reachPercent = Math.round((reach.totalReach / Math.max(1, totalUsers - 1)) * 100);

        const degreesHtml = Object.keys(reach.byDegree || {}).map(lvl => {
            const people = reach.byDegree[lvl];
            return `
                <div class="flex items-start gap-3 py-1.5 border-b border-slate-800/60 text-xs">
                    <span class="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 font-bold shrink-0">
                        Degree ${lvl}
                    </span>
                    <span class="text-slate-400 font-medium shrink-0">(${people.length} users):</span>
                    <span class="text-slate-200 font-mono">${people.join(", ")}</span>
                </div>
            `;
        }).join("");

        container.innerHTML = `
            <div class="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div class="flex items-center justify-between">
                    <div>
                        <div class="text-sm font-bold text-white">Radial Expansion for @${user}</div>
                        <div class="text-xs text-slate-400">Total Reach: ${reach.totalReach} users (${reachPercent}% of network)</div>
                    </div>
                    <div class="text-right">
                        <span class="text-xs text-slate-400">Max Depth:</span>
                        <span class="text-sm font-bold text-indigo-400 ml-1">${reach.maxDistance} Hops</span>
                    </div>
                </div>
                <div class="space-y-1 pt-1">
                    ${degreesHtml}
                </div>
            </div>
        `;

        this.logActivity("BFS", `Calculated radial reach for ${user}: depth ${reach.maxDistance}`, `${duration}ms`);
    }

    renderSymmetricList() {
        const container = document.getElementById("symmetric-pairs-list");
        if (!container || !this.currentGraph) return;

        const follows = this.currentGraph.follows;
        const friends = this.currentGraph.friends;
        const symmetric = [];
        const oneWay = [];

        for (const [a, fList] of Object.entries(follows)) {
            for (const b of fList) {
                // If not already mutual friends
                if (!friends[a] || !friends[a].includes(b)) {
                    if (follows[b] && follows[b].includes(a)) {
                        if (a < b) symmetric.push(`${a} ⇄ ${b}`);
                    } else {
                        oneWay.push(`${a} ➔ ${b}`);
                    }
                }
            }
        }

        container.innerHTML = `
            <div class="space-y-2 text-xs">
                <div>
                    <span class="text-slate-400 font-medium">Symmetric Pairs (Eligible for Auto-Upgrade):</span>
                    <div class="flex flex-wrap gap-1.5 mt-1">
                        ${symmetric.length > 0
                            ? symmetric.map(p => `<span class="px-2 py-1 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-300 font-bold">${p}</span>`).join("")
                            : `<span class="text-slate-500 italic">No symmetric pairs detected.</span>`}
                    </div>
                </div>
                <div class="pt-2 border-t border-slate-800">
                    <span class="text-slate-400 font-medium">One-Way Follow Requests:</span>
                    <div class="flex flex-wrap gap-1.5 mt-1">
                        ${oneWay.length > 0
                            ? oneWay.map(p => `<span class="px-2 py-0.5 rounded bg-slate-800 text-pink-300 border border-slate-700 font-mono">${p}</span>`).join("")
                            : `<span class="text-slate-500 italic">No one-way follow requests.</span>`}
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== ACTIONS / MUTATIONS ====================

    async handleAddUser(name) {
        const success = await window.engine.addUser(name);
        if (success) {
            this.logActivity("MUTATION", `Created vertex: ${name}`);
            await this.refreshAll();
        } else {
            alert(`User '${name}' already exists in the graph.`);
        }
    }

    async handleAddFriend(a, b) {
        if (a === b) return alert("Cannot friend oneself.");
        const success = await window.engine.addFriend(a, b);
        if (success) {
            this.logActivity("MUTATION", `Added mutual edge: ${a} <-> ${b}`);
            await this.refreshAll();
        }
    }

    async handleFollow(from, to) {
        if (from === to) return alert("Cannot follow oneself.");
        const success = await window.engine.follow(from, to);
        if (success) {
            this.logActivity("MUTATION", `Added directed edge: ${from} -> ${to}`);
            await this.refreshAll();
        }
    }

    async handleResolveSymmetric() {
        const pairs = await window.engine.acceptSymmetricPairs();
        if (pairs.length > 0) {
            this.logActivity("MUTATION", `Resolved ${pairs.length} symmetric pairs to mutual friendships!`, pairs.join(", "));
            alert(`Resolved ${pairs.length} symmetric pairs:\n` + pairs.join("\n"));
            await this.refreshAll();
        } else {
            alert("No symmetric follow pairs found in the graph.");
        }
    }

    async handleResetData() {
        if (confirm("Reset graph topology back to the 13 sample users?")) {
            await window.engine.resetData();
            this.logActivity("ENGINE", "Reloaded sample preloaded topology");
            await this.refreshAll();
        }
    }

    handleSearchNode(query) {
        if (!query || !this.currentGraph) return;
        const match = this.currentGraph.users.find(u => u.startsWith(query));
        if (match && window.visualizer) {
            const node = window.visualizer.nodes.get(match);
            if (node) {
                window.visualizer.panX = -node.x * window.visualizer.zoom;
                window.visualizer.panY = -node.y * window.visualizer.zoom;
                window.visualizer.hoveredNode = node;
                this.inspectUser(match);
            }
        }
    }

    async inspectUser(userId) {
        this.selectedUser = userId;
        const profile = getUserProfile(userId);
        const drawer = document.getElementById("user-inspector-drawer");
        if (!drawer || !this.currentGraph) return;

        drawer.classList.remove("hidden");

        const friends = this.currentGraph.friends[userId] || [];
        const follows = this.currentGraph.follows[userId] || [];
        const suggestions = await window.engine.getSuggestions(userId, 3);

        document.getElementById("insp-avatar").src = profile.avatar;
        document.getElementById("insp-name").textContent = profile.name;
        document.getElementById("insp-handle").textContent = `@${userId}`;
        document.getElementById("insp-bio").textContent = profile.bio;
        document.getElementById("insp-location").textContent = profile.location;
        document.getElementById("insp-role").textContent = profile.role;
        document.getElementById("insp-friends-count").textContent = friends.length;
        document.getElementById("insp-follows-count").textContent = follows.length;

        // Render friends badges
        const friendsListEl = document.getElementById("insp-friends-list");
        friendsListEl.innerHTML = friends.map(f => `
            <span class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-white border border-slate-700 cursor-pointer flex items-center gap-1"
                  onclick="window.selectUserForInspection('${f}')">
                <span>👤</span> ${f}
            </span>
        `).join("") || `<span class="text-xs text-slate-500">No connections yet.</span>`;

        // Render quick actions
        document.getElementById("btn-insp-find-path").onclick = () => {
            this.switchTab("tab-topology");
            document.getElementById("select-sp-from").value = userId;
            this.runShortestPath();
        };

        document.getElementById("btn-insp-reach").onclick = () => {
            this.switchTab("tab-topology");
            document.getElementById("select-reach-user").value = userId;
            this.runReach();
        };

        document.getElementById("btn-insp-remove-user").onclick = async () => {
            if (confirm(`Remove @${userId} and all its connections from the network?`)) {
                await window.engine.removeUser(userId);
                drawer.classList.add("hidden");
                await this.refreshAll();
            }
        };
    }
}

window.AlgorithmsUI = AlgorithmsUI;
