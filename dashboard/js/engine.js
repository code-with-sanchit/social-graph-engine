/**
 * engine.js
 * Dual-Mode Engine Adapter for the Social Graph Engine.
 *
 * Implements:
 * 1. Native JavaScript in-memory graph matching SocialGraph.java & NetworkAlgorithms.java
 * 2. Automatic detection & seamless sync with Java REST ApiServer (localhost:8080)
 * 3. Event-driven updates so UI components refresh reactively
 */

class LocalSocialGraph {
    constructor() {
        this.friends = new Map(); // user -> Set(friends)
        this.follows = new Map(); // user -> Set(outbound requests)
        this.loadSampleData();
    }

    hasUser(name) {
        return this.friends.has(name.toLowerCase());
    }

    addUser(name) {
        name = name.toLowerCase();
        if (this.hasUser(name)) return false;
        this.friends.set(name, new Set());
        this.follows.set(name, new Set());
        return true;
    }

    removeUser(name) {
        name = name.toLowerCase();
        if (!this.hasUser(name)) return false;
        const userFriends = this.friends.get(name);
        for (const f of userFriends) {
            this.friends.get(f).delete(name);
        }
        for (const [u, fSet] of this.follows.entries()) {
            fSet.delete(name);
        }
        this.friends.delete(name);
        this.follows.delete(name);
        return true;
    }

    addFriend(a, b) {
        a = a.toLowerCase();
        b = b.toLowerCase();
        if (!this.hasUser(a) || !this.hasUser(b) || a === b) return false;
        this.friends.get(a).add(b);
        this.friends.get(b).add(a);
        return true;
    }

    removeFriend(a, b) {
        a = a.toLowerCase();
        b = b.toLowerCase();
        if (!this.hasUser(a) || !this.hasUser(b)) return false;
        this.friends.get(a).delete(b);
        this.friends.get(b).delete(a);
        return true;
    }

    follow(a, b) {
        a = a.toLowerCase();
        b = b.toLowerCase();
        if (!this.hasUser(a) || !this.hasUser(b) || a === b) return false;
        this.follows.get(a).add(b);
        return true;
    }

    loadSampleData() {
        this.friends.clear();
        this.follows.clear();

        const people = ["alice", "bob", "carol", "dave", "eve", "frank", "grace",
                        "heidi", "ivan", "judy", "ken", "liam", "mia"];
        for (const p of people) this.addUser(p);

        const friendships = [
            ["alice", "bob"], ["alice", "carol"], ["alice", "dave"], ["bob", "carol"],
            ["bob", "eve"], ["carol", "frank"], ["dave", "frank"], ["eve", "grace"],
            ["frank", "grace"], ["grace", "heidi"], ["heidi", "ivan"], ["ivan", "judy"],
            ["ken", "liam"], ["liam", "mia"], ["ken", "mia"]
        ];
        for (const [a, b] of friendships) this.addFriend(a, b);

        this.follow("alice", "eve");
        this.follow("eve", "alice");
        this.follow("bob", "frank");
        this.follow("frank", "bob");
        this.follow("carol", "grace");
        this.follow("dave", "mia");
    }
}

class LocalNetworkAlgorithms {
    // 1. MUTUAL FRIENDS: Set intersection
    static mutualFriends(g, a, b) {
        a = a.toLowerCase();
        b = b.toLowerCase();
        if (!g.hasUser(a) || !g.hasUser(b)) return new Set();
        const setA = g.friends.get(a);
        const setB = g.friends.get(b);
        const result = new Set();
        for (const x of setA) {
            if (setB.has(x)) result.add(x);
        }
        return result;
    }

    // 2. BFS DISTANCES
    static distances(g, start) {
        start = start.toLowerCase();
        const dist = new Map();
        if (!g.hasUser(start)) return dist;

        const queue = [start];
        dist.set(start, 0);

        while (queue.length > 0) {
            const cur = queue.shift();
            for (const f of g.friends.get(cur)) {
                if (!dist.has(f)) {
                    dist.set(f, dist.get(cur) + 1);
                    queue.push(f);
                }
            }
        }
        return dist;
    }

    // 3. DEGREES OF SEPARATION: Shortest Path using BFS with predecessor map
    static shortestPath(g, start, end) {
        start = start.toLowerCase();
        end = end.toLowerCase();
        if (!g.hasUser(start) || !g.hasUser(end)) return null;
        if (start === end) return [start];

        const parent = new Map();
        const queue = [start];
        parent.set(start, null);

        while (queue.length > 0) {
            const cur = queue.shift();
            if (cur === end) break;
            for (const f of g.friends.get(cur)) {
                if (!parent.has(f)) {
                    parent.set(f, cur);
                    queue.push(f);
                }
            }
        }

        if (!parent.has(end)) return null;

        const path = [];
        let curr = end;
        while (curr !== null) {
            path.unshift(curr);
            curr = parent.get(curr);
        }
        return path;
    }

    // 4. PEOPLE YOU MAY KNOW (PYMK): Distance 2 + Mutual Count + Max-Heap ranking
    static suggestFriends(g, user, k = 5) {
        user = user.toLowerCase();
        if (!g.hasUser(user)) return [];
        const dist = this.distances(g, user);
        const candidates = [];

        for (const [p, d] of dist.entries()) {
            if (d === 2) {
                const mutual = this.mutualFriends(g, user, p);
                candidates.push({
                    name: p,
                    mutualCount: mutual.size,
                    mutualFriends: Array.from(mutual).sort()
                });
            }
        }

        // Sort descending by mutual count, then ascending alphabetically (Max-Heap order)
        candidates.sort((x, y) => {
            const diff = y.mutualCount - x.mutualCount;
            return diff !== 0 ? diff : x.name.localeCompare(y.name);
        });

        return candidates.slice(0, k);
    }

    // 5. MOST CONNECTED USERS: Top-K using Min-Heap simulation
    static mostConnected(g, k = 5) {
        const users = Array.from(g.friends.keys()).map(name => ({
            name,
            degree: g.friends.get(name).size
        }));

        users.sort((a, b) => {
            const diff = b.degree - a.degree;
            return diff !== 0 ? diff : a.name.localeCompare(b.name);
        });

        return users.slice(0, k).map((item, idx) => ({
            rank: idx + 1,
            name: item.name,
            degree: item.degree,
            text: `${item.name} (${item.degree} friends)`
        }));
    }

    // 6. FRIEND GROUPS: Connected components via multi-source BFS
    static friendGroups(g) {
        const seen = new Set();
        const groups = [];
        const allUsers = Array.from(g.friends.keys()).sort();

        for (const p of allUsers) {
            if (seen.has(p)) continue;
            const dist = this.distances(g, p);
            const group = Array.from(dist.keys()).sort();
            for (const item of group) seen.add(item);
            groups.push(group);
        }

        return groups.map((members, idx) => ({
            id: idx + 1,
            size: members.length,
            members
        }));
    }

    // 7. SYMMETRIC PAIRS: (A -> B) and (B -> A) => upgrade to mutual friendship
    static acceptSymmetricPairs(g) {
        const pairs = [];
        for (const [a, followSet] of g.follows.entries()) {
            for (const b of followSet) {
                if (a < b && g.follows.has(b) && g.follows.get(b).has(a)) {
                    pairs.push(`${a} <-> ${b}`);
                    g.addFriend(a, b);
                }
            }
        }
        pairs.sort();
        return pairs;
    }
}

class EngineAdapter {
    constructor() {
        this.localGraph = new LocalSocialGraph();
        this.apiBaseUrl = "http://localhost:8088/api";
        this.isBackendConnected = false;
        this.activePort = 8088;
        this.listeners = [];

        this.checkBackendConnection();
    }

    subscribe(fn) {
        this.listeners.push(fn);
        return () => {
            this.listeners = this.listeners.filter(l => l !== fn);
        };
    }

    notify() {
        for (const fn of this.listeners) {
            try { fn(); } catch (e) { console.error("Listener error:", e); }
        }
    }

    async checkBackendConnection() {
        const candidateUrls = [];
        if (window.location.protocol.startsWith("http")) {
            candidateUrls.push(`${window.location.origin}/api`);
        }
        candidateUrls.push("http://localhost:8088/api");
        candidateUrls.push("http://localhost:8080/api");

        for (const url of candidateUrls) {
            try {
                const res = await fetch(`${url}/status`, { signal: AbortSignal.timeout(1000) });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.backend && data.backend.includes("In-Memory")) {
                        this.apiBaseUrl = url;
                        this.isBackendConnected = true;
                        try {
                            const u = new URL(url);
                            this.activePort = u.port || 8088;
                        } catch (ignored) {}
                        console.log("Connected to Java REST API Backend at:", url, data);
                        this.notify();
                        return true;
                    }
                }
            } catch (e) {
                // candidate unreachable
            }
        }
        this.isBackendConnected = false;
        this.notify();
        return false;
    }

    // Returns unified graph representation
    async getGraph() {
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/graph`);
                if (res.ok) return await res.json();
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        // Local engine fallback
        const users = Array.from(this.localGraph.friends.keys()).sort();
        const friends = {};
        const follows = {};

        for (const u of users) {
            friends[u] = Array.from(this.localGraph.friends.get(u)).sort();
            follows[u] = this.localGraph.follows.has(u)
                ? Array.from(this.localGraph.follows.get(u)).sort()
                : [];
        }

        return { users, friends, follows };
    }

    async addUser(name) {
        name = name.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/users`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name })
                });
                const data = await res.json();
                this.notify();
                return data.success;
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const success = this.localGraph.addUser(name);
        this.notify();
        return success;
    }

    async removeUser(name) {
        name = name.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/users?name=${encodeURIComponent(name)}`, {
                    method: "DELETE"
                });
                const data = await res.json();
                this.notify();
                return data.success;
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const success = this.localGraph.removeUser(name);
        this.notify();
        return success;
    }

    async addFriend(a, b) {
        a = a.trim().toLowerCase();
        b = b.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/friends`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userA: a, userB: b })
                });
                const data = await res.json();
                this.notify();
                return data.success;
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const success = this.localGraph.addFriend(a, b);
        this.notify();
        return success;
    }

    async removeFriend(a, b) {
        a = a.trim().toLowerCase();
        b = b.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/friends?userA=${encodeURIComponent(a)}&userB=${encodeURIComponent(b)}`, {
                    method: "DELETE"
                });
                const data = await res.json();
                this.notify();
                return data.success;
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const success = this.localGraph.removeFriend(a, b);
        this.notify();
        return success;
    }

    async follow(from, to) {
        from = from.trim().toLowerCase();
        to = to.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/follow`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ from, to })
                });
                const data = await res.json();
                this.notify();
                return data.success;
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const success = this.localGraph.follow(from, to);
        this.notify();
        return success;
    }

    async acceptSymmetricPairs() {
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/symmetric`, { method: "POST" });
                const data = await res.json();
                this.notify();
                return data.pairs || [];
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const pairs = LocalNetworkAlgorithms.acceptSymmetricPairs(this.localGraph);
        this.notify();
        return pairs;
    }

    async getShortestPath(from, to) {
        from = from.trim().toLowerCase();
        to = to.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/shortest-path?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
                if (res.ok) return await res.json();
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const path = LocalNetworkAlgorithms.shortestPath(this.localGraph, from, to);
        if (!path) return { found: false, degrees: -1, path: [] };
        return { found: true, degrees: path.length - 1, path };
    }

    async getSuggestions(user, k = 5) {
        user = user.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/suggestions?user=${encodeURIComponent(user)}&k=${k}`);
                if (res.ok) {
                    const data = await res.json();
                    return data.suggestions || [];
                }
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        return LocalNetworkAlgorithms.suggestFriends(this.localGraph, user, k);
    }

    async getInfluencers(k = 5) {
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/influencers?k=${k}`);
                if (res.ok) {
                    const data = await res.json();
                    return data.influencers || [];
                }
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        return LocalNetworkAlgorithms.mostConnected(this.localGraph, k);
    }

    async getDistances(user) {
        user = user.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/distances?user=${encodeURIComponent(user)}`);
                if (res.ok) return await res.json();
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const distMap = LocalNetworkAlgorithms.distances(this.localGraph, user);
        const max = distMap.size > 0 ? Math.max(...distMap.values()) : 0;
        const byDegree = {};
        for (let level = 1; level <= max; level++) {
            byDegree[level] = [];
            for (const [p, d] of distMap.entries()) {
                if (d === level) byDegree[level].push(p);
            }
            byDegree[level].sort();
        }

        const distances = {};
        for (const [p, d] of distMap.entries()) distances[p] = d;

        return {
            user,
            maxDistance: max,
            totalReach: Math.max(0, distMap.size - 1),
            byDegree,
            distances
        };
    }

    async getCommunities() {
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/communities`);
                if (res.ok) {
                    const data = await res.json();
                    return data.communities || [];
                }
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        return LocalNetworkAlgorithms.friendGroups(this.localGraph);
    }

    async getMutualFriends(a, b) {
        a = a.trim().toLowerCase();
        b = b.trim().toLowerCase();
        if (this.isBackendConnected) {
            try {
                const res = await fetch(`${this.apiBaseUrl}/mutual?userA=${encodeURIComponent(a)}&userB=${encodeURIComponent(b)}`);
                if (res.ok) return await res.json();
            } catch (e) {
                this.isBackendConnected = false;
            }
        }

        const mutual = LocalNetworkAlgorithms.mutualFriends(this.localGraph, a, b);
        const sorted = Array.from(mutual).sort();
        return {
            userA: a,
            userB: b,
            count: sorted.length,
            mutualFriends: sorted
        };
    }

    async resetData() {
        if (this.isBackendConnected) {
            try {
                await fetch(`${this.apiBaseUrl}/reset`, { method: "POST" });
            } catch (e) {
                this.isBackendConnected = false;
            }
        }
        this.localGraph.loadSampleData();
        this.notify();
    }
}

// Global Engine singleton
window.engine = new EngineAdapter();
