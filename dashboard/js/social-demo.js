/**
 * social-demo.js
 * Live Interactive Social Media Experience (Instagram & Facebook modes).
 * Bridges the graph algorithms directly to real-world social product features:
 * - Stories & Feeds populated by friend graph edges
 * - "Suggested for You" & "People You May Know" powered by Algorithm 4 (PYMK)
 * - Follow requests and Instant Symmetric Friend Upgrades
 * - Profile inspection with Degrees of Separation (Algorithm 3)
 */

class SocialDemo {
    constructor() {
        this.currentMode = "instagram"; // "instagram" | "facebook"
        this.activeUser = "alice";
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Mode toggle buttons
        const btnIg = document.getElementById("btn-mode-instagram");
        const btnFb = document.getElementById("btn-mode-facebook");

        if (btnIg) {
            btnIg.addEventListener("click", () => {
                this.setMode("instagram");
            });
        }
        if (btnFb) {
            btnFb.addEventListener("click", () => {
                this.setMode("facebook");
            });
        }

        // Active user switcher
        const userSelect = document.getElementById("select-social-active-user");
        if (userSelect) {
            userSelect.addEventListener("change", (e) => {
                this.activeUser = e.target.value;
                this.render();
            });
        }
    }

    setMode(mode) {
        this.currentMode = mode;
        const btnIg = document.getElementById("btn-mode-instagram");
        const btnFb = document.getElementById("btn-mode-facebook");

        if (btnIg && btnFb) {
            if (mode === "instagram") {
                btnIg.className = "px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white shadow-md";
                btnFb.className = "px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 bg-slate-800 text-slate-300 hover:bg-slate-700";
            } else {
                btnFb.className = "px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 bg-blue-600 text-white shadow-md";
                btnIg.className = "px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 bg-slate-800 text-slate-300 hover:bg-slate-700";
            }
        }

        document.getElementById("instagram-view-container").classList.toggle("hidden", mode !== "instagram");
        document.getElementById("facebook-view-container").classList.toggle("hidden", mode !== "facebook");

        this.render();
    }

    async render() {
        const graph = await window.engine.getGraph();
        if (!graph || !graph.users) return;

        // Populate active user selector if needed
        const userSelect = document.getElementById("select-social-active-user");
        if (userSelect && userSelect.children.length === 0) {
            graph.users.forEach(u => {
                const opt = document.createElement("option");
                opt.value = u;
                opt.textContent = `@${u} (${getUserProfile(u).name})`;
                if (u === this.activeUser) opt.selected = true;
                userSelect.appendChild(opt);
            });
        }

        if (this.currentMode === "instagram") {
            await this.renderInstagram(graph);
        } else {
            await this.renderFacebook(graph);
        }
    }

    // ==================== INSTAGRAM VIEW ====================
    async renderInstagram(graph) {
        const me = this.activeUser;
        const myProfile = getUserProfile(me);
        const myFriends = graph.friends[me] || [];
        const myFollows = graph.follows[me] || [];

        // 1. Render Stories (Direct friends with gradient rings)
        const storiesContainer = document.getElementById("ig-stories-container");
        if (storiesContainer) {
            if (myFriends.length === 0) {
                storiesContainer.innerHTML = `
                    <div class="text-xs text-slate-400 py-3 px-4">
                        No active stories. Add friends to populate your Instagram stories bar!
                    </div>
                `;
            } else {
                storiesContainer.innerHTML = myFriends.map(f => {
                    const prof = getUserProfile(f);
                    return `
                        <div class="flex flex-col items-center gap-1 shrink-0 cursor-pointer group" onclick="window.socialDemo.showProfileModal('${f}')">
                            <div class="p-0.5 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 group-hover:scale-105 transition">
                                <div class="p-0.5 bg-slate-900 rounded-full">
                                    <img src="${prof.avatar}" class="w-14 h-14 rounded-full object-cover" alt="${f}">
                                </div>
                            </div>
                            <span class="text-[11px] text-slate-300 font-medium truncate w-16 text-center">@${f}</span>
                        </div>
                    `;
                }).join("");
            }
        }

        // 2. Render Feed Posts (from friends or self)
        const feedContainer = document.getElementById("ig-feed-container");
        if (feedContainer) {
            const visibleAuthors = new Set([...myFriends, me]);
            const relevantPosts = SOCIAL_POSTS.filter(p => visibleAuthors.has(p.author));

            if (relevantPosts.length === 0) {
                feedContainer.innerHTML = `
                    <div class="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
                        <div class="text-3xl">📸</div>
                        <div class="text-sm font-semibold text-white">No Posts in Your Network Yet</div>
                        <div class="text-xs text-slate-400">Connect with more people or accept follow requests to see their posts here!</div>
                    </div>
                `;
            } else {
                feedContainer.innerHTML = relevantPosts.map(post => {
                    const authorProf = getUserProfile(post.author);
                    const commentsHtml = post.comments.map(c => `
                        <div class="text-xs text-slate-300">
                            <span class="font-bold text-white mr-1.5 cursor-pointer hover:underline" onclick="window.socialDemo.showProfileModal('${c.user}')">@${c.user}</span>
                            <span>${c.text}</span>
                        </div>
                    `).join("");

                    return `
                        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl mb-6">
                            <!-- Post Header -->
                            <div class="p-3.5 flex items-center justify-between border-b border-slate-800/80">
                                <div class="flex items-center gap-3 cursor-pointer" onclick="window.socialDemo.showProfileModal('${post.author}')">
                                    <img src="${authorProf.avatar}" class="w-9 h-9 rounded-full object-cover border border-slate-700" alt="${post.author}">
                                    <div>
                                        <div class="text-xs font-bold text-white hover:underline flex items-center gap-1">
                                            <span>${authorProf.name}</span>
                                            <span class="text-slate-400 font-normal">(@${post.author})</span>
                                        </div>
                                        <div class="text-[10px] text-slate-400">${authorProf.location} • ${post.timeAgo}</div>
                                    </div>
                                </div>
                                <button class="text-slate-400 hover:text-white text-sm">•••</button>
                            </div>

                            <!-- Post Media -->
                            <div class="relative bg-slate-950 flex items-center justify-center max-h-[460px] overflow-hidden">
                                <img src="${post.image}" class="w-full h-auto object-cover" alt="Post">
                            </div>

                            <!-- Actions & Caption -->
                            <div class="p-4 space-y-2.5">
                                <div class="flex items-center justify-between text-lg text-slate-200">
                                    <div class="flex items-center gap-4">
                                        <button class="hover:text-pink-500 transition" onclick="this.classList.toggle('text-pink-500'); this.innerHTML = this.classList.contains('text-pink-500') ? '❤️' : '🤍'">🤍</button>
                                        <button class="hover:text-sky-400 transition">💬</button>
                                        <button class="hover:text-indigo-400 transition">↗️</button>
                                    </div>
                                    <button class="hover:text-amber-400 transition">🔖</button>
                                </div>

                                <div class="text-xs font-bold text-white">${post.likes} likes</div>

                                <div class="text-xs text-slate-200">
                                    <span class="font-bold text-white mr-1.5 cursor-pointer hover:underline" onclick="window.socialDemo.showProfileModal('${post.author}')">@${post.author}</span>
                                    <span>${post.caption}</span>
                                </div>

                                ${post.comments.length > 0 ? `
                                    <div class="pt-1 space-y-1 border-t border-slate-800/50">
                                        ${commentsHtml}
                                    </div>
                                ` : ""}
                            </div>
                        </div>
                    `;
                }).join("");
            }
        }

        // 3. Instagram Right Sidebar: Active user + "Suggested for you" (PYMK Algorithm)
        const myCardEl = document.getElementById("ig-my-profile-card");
        if (myCardEl) {
            myCardEl.innerHTML = `
                <div class="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div class="flex items-center gap-3">
                        <img src="${myProfile.avatar}" class="w-12 h-12 rounded-full object-cover border-2 border-indigo-500" alt="${me}">
                        <div>
                            <div class="text-sm font-bold text-white">@${me}</div>
                            <div class="text-xs text-slate-400">${myProfile.name}</div>
                            <div class="text-[10px] text-indigo-400">${myFriends.length} friends • ${myFollows.length} following</div>
                        </div>
                    </div>
                    <span class="text-xs text-indigo-400 font-semibold cursor-pointer hover:underline"
                          onclick="document.getElementById('select-social-active-user').focus()">Switch</span>
                </div>
            `;
        }

        // Suggested for you (Algorithm 4: PYMK)
        const pymkContainer = document.getElementById("ig-suggested-list");
        if (pymkContainer) {
            const suggestions = await window.engine.getSuggestions(me, 5);

            if (suggestions.length === 0) {
                pymkContainer.innerHTML = `
                    <div class="text-xs text-slate-500 italic p-3">No new friend recommendations at this time.</div>
                `;
            } else {
                pymkContainer.innerHTML = suggestions.map(s => {
                    const prof = getUserProfile(s.name);
                    const alreadyRequested = (graph.follows[me] || []).includes(s.name);
                    const incomingRequest = (graph.follows[s.name] || []).includes(me);

                    let btnText = "Follow";
                    let btnClass = "text-indigo-400 hover:text-indigo-300";

                    if (alreadyRequested) {
                        btnText = "Requested";
                        btnClass = "text-slate-500 cursor-default";
                    }

                    return `
                        <div class="flex items-center justify-between py-2 text-xs">
                            <div class="flex items-center gap-2.5 cursor-pointer" onclick="window.socialDemo.showProfileModal('${s.name}')">
                                <img src="${prof.avatar}" class="w-9 h-9 rounded-full object-cover border border-slate-700" alt="${s.name}">
                                <div>
                                    <div class="font-bold text-white hover:underline flex items-center gap-1">
                                        <span>@${s.name}</span>
                                        ${incomingRequest ? `<span class="px-1 py-0.2 rounded text-[9px] bg-pink-950 text-pink-300 border border-pink-800">Follows you</span>` : ""}
                                    </div>
                                    <div class="text-[11px] text-slate-400 truncate w-36">
                                        Followed by ${s.mutualFriends[0] || "others"} ${s.mutualCount > 1 ? `+ ${s.mutualCount - 1} more` : ""}
                                    </div>
                                </div>
                            </div>
                            <button onclick="window.socialDemo.handleIgFollow('${me}', '${s.name}')"
                                    class="font-bold text-xs ${btnClass} transition">
                                ${btnText}
                            </button>
                        </div>
                    `;
                }).join("");
            }
        }
    }

    // ==================== FACEBOOK VIEW ====================
    async renderFacebook(graph) {
        const me = this.activeUser;
        const myProfile = getUserProfile(me);
        const myFriends = graph.friends[me] || [];

        // 1. Facebook Left Sidebar
        const leftSidebar = document.getElementById("fb-left-sidebar");
        if (leftSidebar) {
            // Find active community for me
            const communities = await window.engine.getCommunities();
            const myComm = communities.find(c => c.members.includes(me));
            const commTitle = myComm ? (myComm.id === 1 ? "Tech & Product Network" : "Berkeley Research Lab") : "General Network";

            leftSidebar.innerHTML = `
                <div class="space-y-1 text-xs">
                    <div class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-800/60 cursor-pointer">
                        <img src="${myProfile.avatar}" class="w-9 h-9 rounded-full object-cover border border-blue-500" alt="${me}">
                        <div>
                            <div class="font-bold text-white text-sm">${myProfile.name}</div>
                            <div class="text-slate-400 text-[11px]">@${me}</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-800/60 cursor-pointer text-slate-300">
                        <span class="text-lg">👥</span>
                        <div class="flex items-center justify-between w-full">
                            <span>Friends</span>
                            <span class="text-blue-400 font-bold">${myFriends.length}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-800/60 cursor-pointer text-slate-300">
                        <span class="text-lg">🏛️</span>
                        <div>
                            <div class="font-medium text-white">${commTitle}</div>
                            <div class="text-[10px] text-slate-400">Community #${myComm ? myComm.id : 1} (${myComm ? myComm.size : 0} members)</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-800/60 cursor-pointer text-slate-300">
                        <span class="text-lg">🔖</span>
                        <span>Saved Collections</span>
                    </div>
                    <div class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-800/60 cursor-pointer text-slate-300">
                        <span class="text-lg">⚡</span>
                        <span>Degrees of Separation Lab</span>
                    </div>
                </div>
            `;
        }

        // 2. Facebook PYMK Carousel / Grid
        const pymkGrid = document.getElementById("fb-pymk-grid");
        if (pymkGrid) {
            const suggestions = await window.engine.getSuggestions(me, 4);

            if (suggestions.length === 0) {
                pymkGrid.innerHTML = `
                    <div class="col-span-full p-4 rounded-xl bg-slate-900/60 text-center text-xs text-slate-400">
                        No new recommendations in your connected cluster.
                    </div>
                `;
            } else {
                pymkGrid.innerHTML = suggestions.map(s => {
                    const prof = getUserProfile(s.name);
                    return `
                        <div class="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col justify-between shadow-md">
                            <img src="${prof.avatar}" class="w-full h-32 object-cover" alt="${s.name}">
                            <div class="p-3 flex-1 flex flex-col justify-between space-y-2">
                                <div>
                                    <div class="text-xs font-bold text-white truncate">${prof.name}</div>
                                    <div class="text-[11px] text-blue-400 font-medium">
                                        👥 ${s.mutualCount} mutual friends
                                    </div>
                                    <div class="text-[10px] text-slate-400 truncate">
                                        ${s.mutualFriends.join(", ")}
                                    </div>
                                </div>
                                <div class="space-y-1.5 pt-1">
                                    <button onclick="window.socialDemo.handleFbAddFriend('${me}', '${s.name}')"
                                            class="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition flex items-center justify-center gap-1">
                                        <span>+ Add Friend</span>
                                    </button>
                                    <button onclick="this.closest('.rounded-xl').remove()"
                                            class="w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition">
                                        Remove
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join("");
            }
        }

        // 3. Facebook Center Feed
        const feedContainer = document.getElementById("fb-feed-container");
        if (feedContainer) {
            const visibleAuthors = new Set([...myFriends, me]);
            const relevantPosts = SOCIAL_POSTS.filter(p => visibleAuthors.has(p.author));

            feedContainer.innerHTML = relevantPosts.map(post => {
                const authorProf = getUserProfile(post.author);
                return `
                    <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 mb-4 shadow-lg space-y-3">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-3 cursor-pointer" onclick="window.socialDemo.showProfileModal('${post.author}')">
                                <img src="${authorProf.avatar}" class="w-10 h-10 rounded-full object-cover border border-slate-700" alt="${post.author}">
                                <div>
                                    <div class="text-xs font-bold text-white hover:underline">${authorProf.name}</div>
                                    <div class="text-[10px] text-slate-400">${post.timeAgo} • 🌐 Public</div>
                                </div>
                            </div>
                            <span class="text-slate-400 cursor-pointer">•••</span>
                        </div>

                        <div class="text-xs text-slate-200">${post.caption}</div>

                        <div class="rounded-lg overflow-hidden max-h-80 bg-slate-950 flex items-center justify-center">
                            <img src="${post.image}" class="w-full h-auto object-cover" alt="Post">
                        </div>

                        <div class="flex items-center justify-between text-xs text-slate-400 py-1 border-b border-slate-800">
                            <span>👍 ❤️ ${post.likes}</span>
                            <span>${post.comments.length} comments</span>
                        </div>

                        <div class="grid grid-cols-3 gap-1 pt-1 text-xs text-slate-300 font-semibold text-center">
                            <button class="py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-center gap-1.5 transition">
                                <span>👍</span> <span>Like</span>
                            </button>
                            <button class="py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-center gap-1.5 transition">
                                <span>💬</span> <span>Comment</span>
                            </button>
                            <button class="py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-center gap-1.5 transition">
                                <span>↗️</span> <span>Share</span>
                            </button>
                        </div>
                    </div>
                `;
            }).join("");
        }

        // 4. Facebook Right Sidebar: Friend Requests & Path Finder
        const rightSidebar = document.getElementById("fb-right-sidebar");
        if (rightSidebar) {
            // Check incoming requests (people who follow activeUser, but are not mutual friends yet)
            const incomingRequests = [];
            for (const [sender, fList] of Object.entries(graph.follows)) {
                if (fList.includes(me) && !myFriends.includes(sender)) {
                    incomingRequests.push(sender);
                }
            }

            const reqHtml = incomingRequests.map(reqUser => {
                const reqProf = getUserProfile(reqUser);
                return `
                    <div class="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                        <div class="flex items-center gap-2.5">
                            <img src="${reqProf.avatar}" class="w-9 h-9 rounded-full object-cover" alt="${reqUser}">
                            <div>
                                <div class="text-xs font-bold text-white">${reqProf.name}</div>
                                <div class="text-[10px] text-pink-400 font-mono">Sent you a follow request</div>
                            </div>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="window.socialDemo.handleFbConfirmRequest('${reqUser}', '${me}')"
                                    class="flex-1 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition">
                                Confirm
                            </button>
                            <button onclick="this.closest('.p-3').remove()"
                                    class="flex-1 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition">
                                Delete
                            </button>
                        </div>
                    </div>
                `;
            }).join("");

            // Contacts list
            const contactsHtml = myFriends.map(f => {
                const prof = getUserProfile(f);
                return `
                    <div class="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-800/60 cursor-pointer" onclick="window.socialDemo.showProfileModal('${f}')">
                        <div class="relative">
                            <img src="${prof.avatar}" class="w-7 h-7 rounded-full object-cover" alt="${f}">
                            <span class="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-slate-900"></span>
                        </div>
                        <span class="text-xs text-slate-200 font-medium">${prof.name}</span>
                    </div>
                `;
            }).join("");

            rightSidebar.innerHTML = `
                <div class="space-y-4">
                    <!-- Requests -->
                    <div>
                        <div class="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                            <span>Friend Requests</span>
                            <span class="text-blue-400">${incomingRequests.length}</span>
                        </div>
                        <div class="space-y-2">
                            ${reqHtml || `<div class="text-xs text-slate-500 italic">No incoming friend requests.</div>`}
                        </div>
                    </div>

                    <!-- Degrees of Separation Quick Tool -->
                    <div class="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                        <div class="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>🔍</span> <span>How You Connect</span>
                        </div>
                        <div class="text-[11px] text-slate-400">Discover degrees of separation between you and anyone:</div>
                        <div class="flex gap-1.5">
                            <select id="select-fb-inspect-target" class="flex-1 bg-slate-800 text-white text-xs rounded-lg px-2 py-1 border border-slate-700">
                                ${graph.users.filter(u => u !== me).map(u => `<option value="${u}">@${u}</option>`).join("")}
                            </select>
                            <button onclick="window.socialDemo.handleFbInspectPath()"
                                    class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition">
                                Path
                            </button>
                        </div>
                        <div id="fb-inspect-path-result" class="text-xs"></div>
                    </div>

                    <!-- Online Contacts -->
                    <div>
                        <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Contacts (${myFriends.length})
                        </div>
                        <div class="space-y-1">
                            ${contactsHtml || `<div class="text-xs text-slate-500 italic">No friends connected yet.</div>`}
                        </div>
                    </div>
                </div>
            `;
        }
    }

    // ==================== INTERACTION HANDLERS ====================

    async handleIgFollow(from, to) {
        const graph = await window.engine.getGraph();
        const incoming = (graph.follows[to] || []).includes(from);

        await window.engine.follow(from, to);

        if (incoming) {
            // Symmetric condition met!
            await window.engine.acceptSymmetricPairs();
            alert(`🎉 It's a Match! Both @${from} and @${to} followed each other.\n\nAlgorithm 7 (Symmetric Resolver) upgraded this connection into a mutual friendship!`);
        } else {
            alert(`Sent follow request to @${to}.\nIn the social graph, this created a directed edge: ${from} -> ${to}`);
        }

        await this.render();
    }

    async handleFbAddFriend(from, to) {
        await window.engine.addFriend(from, to);
        alert(`🤝 Added @${to} as a friend! Mutual undirected edge created: ${from} <-> ${to}`);
        await this.render();
    }

    async handleFbConfirmRequest(from, to) {
        // Adding friend removes one-way tension and creates mutual edge
        await window.engine.addFriend(from, to);
        alert(`✅ Accepted friend request from @${from}! You are now mutual friends on the graph.`);
        await this.render();
    }

    async handleFbInspectPath() {
        const target = document.getElementById("select-fb-inspect-target").value;
        const resEl = document.getElementById("fb-inspect-path-result");
        if (!target || !resEl) return;

        const pathData = await window.engine.getShortestPath(this.activeUser, target);
        if (!pathData.found) {
            resEl.innerHTML = `<span class="text-red-400">No mutual path exists (different cluster).</span>`;
        } else {
            resEl.innerHTML = `
                <div class="p-2 rounded bg-slate-800/80 border border-blue-900/60 text-blue-300 font-mono text-[11px] mt-1 space-y-1">
                    <div class="font-bold text-white">${pathData.degrees} Degrees of Separation:</div>
                    <div class="truncate">${pathData.path.join(" ➔ ")}</div>
                </div>
            `;
        }
    }

    async showProfileModal(userId) {
        const profile = getUserProfile(userId);
        const graph = await window.engine.getGraph();
        if (!graph) return;

        const friends = graph.friends[userId] || [];
        const follows = graph.follows[userId] || [];
        const isSelf = userId === this.activeUser;

        // Calculate degrees of separation from active user
        const pathData = await window.engine.getShortestPath(this.activeUser, userId);
        const sepText = isSelf
            ? "Your own profile"
            : (pathData.found
                ? `${pathData.degrees} hop${pathData.degrees > 1 ? "s" : ""} away (${pathData.path.join(" ➔ ")})`
                : "Disconnected community");

        const modalHtml = `
            <div id="social-profile-modal-backdrop" class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl space-y-4 p-6">
                    <div class="flex items-start justify-between">
                        <div class="flex items-center gap-4">
                            <img src="${profile.avatar}" class="w-16 h-16 rounded-full object-cover border-2 border-indigo-500 shadow-md" alt="${userId}">
                            <div>
                                <div class="text-lg font-bold text-white">${profile.name}</div>
                                <div class="text-xs text-indigo-400 font-mono">@${userId}</div>
                                <div class="text-[11px] text-slate-400">${profile.role}</div>
                            </div>
                        </div>
                        <button onclick="document.getElementById('social-profile-modal-backdrop').remove()"
                                class="text-slate-400 hover:text-white text-lg font-bold">✕</button>
                    </div>

                    <div class="grid grid-cols-3 gap-2 py-3 border-y border-slate-800 text-center">
                        <div>
                            <div class="text-base font-bold text-white">${profile.postsCount}</div>
                            <div class="text-[11px] text-slate-400">Posts</div>
                        </div>
                        <div>
                            <div class="text-base font-bold text-white">${friends.length}</div>
                            <div class="text-[11px] text-slate-400">Friends/Followers</div>
                        </div>
                        <div>
                            <div class="text-base font-bold text-white">${follows.length}</div>
                            <div class="text-[11px] text-slate-400">Following</div>
                        </div>
                    </div>

                    <div class="text-xs text-slate-300">
                        ${profile.bio}
                    </div>

                    <!-- Degrees of Separation Badge -->
                    <div class="p-3 rounded-xl bg-slate-950/80 border border-indigo-950 text-xs space-y-1">
                        <div class="text-slate-400 flex items-center justify-between">
                            <span class="font-bold text-indigo-400">Network Distance from You:</span>
                            <span class="text-[11px] text-slate-500 font-mono">${isSelf ? "0" : pathData.degrees} Degree</span>
                        </div>
                        <div class="text-slate-200 text-[11px] font-mono break-all">
                            ${sepText}
                        </div>
                    </div>

                    <div class="pt-2 flex gap-2">
                        ${!isSelf ? `
                            <button onclick="window.socialDemo.handleIgFollow('${this.activeUser}', '${userId}'); document.getElementById('social-profile-modal-backdrop').remove();"
                                    class="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition">
                                Follow
                            </button>
                            <button onclick="window.socialDemo.handleFbAddFriend('${this.activeUser}', '${userId}'); document.getElementById('social-profile-modal-backdrop').remove();"
                                    class="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition">
                                Add Friend
                            </button>
                        ` : `
                            <button onclick="document.getElementById('social-profile-modal-backdrop').remove()"
                                    class="w-full py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">
                                Close
                            </button>
                        `}
                    </div>
                </div>
            </div>
        `;

        const existing = document.getElementById("social-profile-modal-backdrop");
        if (existing) existing.remove();

        document.body.insertAdjacentHTML("beforeend", modalHtml);
    }
}

window.SocialDemo = SocialDemo;
