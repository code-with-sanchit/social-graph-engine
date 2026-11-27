/**
 * graph-visualizer.js
 * Interactive HTML5 Canvas Force-Directed Network Graph Visualizer.
 * Supports node dragging, panning, zooming, community coloring,
 * directed follow arrows, and shortest-path BFS glowing traversal.
 */

class GraphVisualizer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext("2d");

        this.nodes = new Map(); // id -> { id, x, y, vx, vy, radius, cluster, label }
        this.links = []; // [ { source, target, type: 'friend'|'follow', directed: bool } ]
        this.highlightPath = []; // [ "alice", "bob", ... ]

        // Interaction state
        this.panX = 0;
        this.panY = 0;
        this.zoom = 1.0;
        this.isDragging = false;
        this.draggedNode = null;
        this.hoveredNode = null;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        this.isPanning = false;
        this.physicsEnabled = true;
        this.showFollowRequests = true;

        this.clusterColors = [
            "#6366f1", // Indigo
            "#10b981", // Emerald
            "#f59e0b", // Amber
            "#ec4899", // Pink
            "#06b6d4", // Cyan
            "#8b5cf6"  // Violet
        ];

        this.initEvents();
        this.resize();
        this.startSimulation();
    }

    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.displayWidth = rect.width;
        this.displayHeight = rect.height;
    }

    initEvents() {
        window.addEventListener("resize", () => this.resize());

        this.canvas.addEventListener("mousedown", (e) => this.onMouseDown(e));
        window.addEventListener("mousemove", (e) => this.onMouseMove(e));
        window.addEventListener("mouseup", (e) => this.onMouseUp(e));
        this.canvas.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });

        // Touch support
        this.canvas.addEventListener("touchstart", (e) => {
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                this.onMouseDown({
                    clientX: touch.clientX,
                    clientY: touch.clientY,
                    shiftKey: false
                });
            }
        });
        window.addEventListener("touchmove", (e) => {
            if (e.touches.length === 1 && (this.isDragging || this.isPanning)) {
                const touch = e.touches[0];
                this.onMouseMove({
                    clientX: touch.clientX,
                    clientY: touch.clientY
                });
            }
        });
        window.addEventListener("touchend", () => this.onMouseUp());
    }

    screenToWorld(screenX, screenY) {
        return {
            x: (screenX - this.displayWidth / 2 - this.panX) / this.zoom,
            y: (screenY - this.displayHeight / 2 - this.panY) / this.zoom
        };
    }

    worldToScreen(worldX, worldY) {
        return {
            x: worldX * this.zoom + this.displayWidth / 2 + this.panX,
            y: worldY * this.zoom + this.displayHeight / 2 + this.panY
        };
    }

    findNodeAt(screenX, screenY) {
        const { x, y } = this.screenToWorld(screenX, screenY);
        for (const node of this.nodes.values()) {
            const dx = node.x - x;
            const dy = node.y - y;
            if (Math.sqrt(dx * dx + dy * dy) <= node.radius + 6) {
                return node;
            }
        }
        return null;
    }

    onMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        this.lastMouseX = mouseX;
        this.lastMouseY = mouseY;

        const node = this.findNodeAt(mouseX, mouseY);
        if (node) {
            this.isDragging = true;
            this.draggedNode = node;
            node.isFixed = true;

            // Trigger inspector on node select
            if (window.selectUserForInspection) {
                window.selectUserForInspection(node.id);
            }
        } else {
            this.isPanning = true;
        }
    }

    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const dx = mouseX - this.lastMouseX;
        const dy = mouseY - this.lastMouseY;

        if (this.isDragging && this.draggedNode) {
            this.draggedNode.x += dx / this.zoom;
            this.draggedNode.y += dy / this.zoom;
            this.draggedNode.vx = 0;
            this.draggedNode.vy = 0;
        } else if (this.isPanning) {
            this.panX += dx;
            this.panY += dy;
        } else {
            const hit = this.findNodeAt(mouseX, mouseY);
            if (hit !== this.hoveredNode) {
                this.hoveredNode = hit;
                this.canvas.style.cursor = hit ? "pointer" : "default";
            }
        }

        this.lastMouseX = mouseX;
        this.lastMouseY = mouseY;
    }

    onMouseUp() {
        if (this.draggedNode) {
            this.draggedNode.isFixed = false;
        }
        this.isDragging = false;
        this.draggedNode = null;
        this.isPanning = false;
    }

    onWheel(e) {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
        const newZoom = Math.max(0.25, Math.min(3.5, this.zoom * zoomFactor));
        this.zoom = newZoom;
    }

    fitToScreen() {
        if (this.nodes.size === 0) return;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const n of this.nodes.values()) {
            if (n.x < minX) minX = n.x;
            if (n.x > maxX) maxX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.y > maxY) maxY = n.y;
        }
        const width = maxX - minX + 160;
        const height = maxY - minY + 160;
        const scaleX = this.displayWidth / width;
        const scaleY = this.displayHeight / height;
        this.zoom = Math.max(0.4, Math.min(1.2, Math.min(scaleX, scaleY)));
        this.panX = 0;
        this.panY = 0;
    }

    setHighlightPath(path) {
        this.highlightPath = path && path.length > 0 ? path : [];
    }

    clearHighlightPath() {
        this.highlightPath = [];
    }

    updateData(graph, communities) {
        if (!graph || !graph.users) return;

        // Map communities
        const clusterMap = new Map();
        if (communities && Array.isArray(communities)) {
            communities.forEach((comm, idx) => {
                comm.members.forEach(member => clusterMap.set(member, idx % this.clusterColors.length));
            });
        }

        // Add or update nodes
        const activeUserIds = new Set(graph.users);
        for (const id of activeUserIds) {
            const friendsList = graph.friends[id] || [];
            const friendCount = friendsList.length;
            const cluster = clusterMap.has(id) ? clusterMap.get(id) : 0;
            const radius = Math.max(20, Math.min(36, 18 + friendCount * 2.2));

            if (!this.nodes.has(id)) {
                // Initialize node in circle layout
                const angle = (this.nodes.size / (graph.users.length || 1)) * Math.PI * 2;
                const dist = 180 + (cluster * 60);
                this.nodes.set(id, {
                    id,
                    label: id,
                    x: Math.cos(angle) * dist + (cluster === 1 ? 160 : -160),
                    y: Math.sin(angle) * dist,
                    vx: 0,
                    vy: 0,
                    radius,
                    cluster,
                    degree: friendCount,
                    isFixed: false
                });
            } else {
                const node = this.nodes.get(id);
                node.cluster = cluster;
                node.degree = friendCount;
                node.radius = radius;
            }
        }

        // Remove deleted nodes
        for (const id of this.nodes.keys()) {
            if (!activeUserIds.has(id)) {
                this.nodes.delete(id);
            }
        }

        // Reconstruct links
        this.links = [];
        const seenFriendEdges = new Set();

        for (const u of graph.users) {
            const flist = graph.friends[u] || [];
            for (const f of flist) {
                const edgeKey = u < f ? `${u}--${f}` : `${f}--${u}`;
                if (!seenFriendEdges.has(edgeKey)) {
                    seenFriendEdges.add(edgeKey);
                    this.links.push({
                        source: u,
                        target: f,
                        type: "friend",
                        directed: false
                    });
                }
            }

            // Follow requests
            const folist = graph.follows[u] || [];
            for (const target of folist) {
                // Only show if not already friends
                if (!flist.includes(target)) {
                    this.links.push({
                        source: u,
                        target: target,
                        type: "follow",
                        directed: true
                    });
                }
            }
        }
    }

    startSimulation() {
        const step = () => {
            if (this.physicsEnabled) {
                this.updatePhysics();
            }
            this.render();
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    updatePhysics() {
        const nodes = Array.from(this.nodes.values());
        const kRepulsion = 4200;
        const kSpring = 0.038;
        const idealLength = 110;
        const damping = 0.86;

        // Repulsion between all nodes
        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                let dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 1) dist = 1;

                const force = kRepulsion / (dist * dist);
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;

                if (!a.isFixed) {
                    a.vx -= fx;
                    a.vy -= fy;
                }
                if (!b.isFixed) {
                    b.vx += fx;
                    b.vy += fy;
                }
            }

            // Gravitational pull to center
            if (!a.isFixed) {
                a.vx -= a.x * 0.0018;
                a.vy -= a.y * 0.0018;
            }
        }

        // Spring attraction for links
        for (const link of this.links) {
            if (link.type === "follow" && !this.showFollowRequests) continue;
            const a = this.nodes.get(link.source);
            const b = this.nodes.get(link.target);
            if (!a || !b) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const force = (dist - idealLength) * kSpring * (link.type === "follow" ? 0.4 : 1.0);
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;

            if (!a.isFixed) {
                a.vx += fx;
                a.vy += fy;
            }
            if (!b.isFixed) {
                b.vx -= fx;
                b.vy -= fy;
            }
        }

        // Apply velocities
        for (const node of nodes) {
            if (!node.isFixed) {
                node.vx *= damping;
                node.vy *= damping;
                node.x += node.vx;
                node.y += node.vy;
            }
        }
    }

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);

        // Draw background grid
        this.drawGrid(ctx);

        // Draw links
        this.drawLinks(ctx);

        // Draw nodes
        this.drawNodes(ctx);
    }

    drawGrid(ctx) {
        ctx.save();
        const gridSize = 40 * this.zoom;
        const offsetX = (this.displayWidth / 2 + this.panX) % gridSize;
        const offsetY = (this.displayHeight / 2 + this.panY) % gridSize;

        ctx.strokeStyle = "rgba(255, 255, 255, 0.028)";
        ctx.lineWidth = 1;

        ctx.beginPath();
        for (let x = offsetX; x < this.displayWidth; x += gridSize) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.displayHeight);
        }
        for (let y = offsetY; y < this.displayHeight; y += gridSize) {
            ctx.moveTo(0, y);
            ctx.lineTo(this.displayWidth, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    isLinkInPath(u, v) {
        if (!this.highlightPath || this.highlightPath.length < 2) return false;
        for (let i = 0; i < this.highlightPath.length - 1; i++) {
            const p1 = this.highlightPath[i];
            const p2 = this.highlightPath[i + 1];
            if ((p1 === u && p2 === v) || (p1 === v && p2 === u)) return true;
        }
        return false;
    }

    drawLinks(ctx) {
        const time = Date.now() * 0.003;

        for (const link of this.links) {
            if (link.type === "follow" && !this.showFollowRequests) continue;

            const a = this.nodes.get(link.source);
            const b = this.nodes.get(link.target);
            if (!a || !b) continue;

            const p1 = this.worldToScreen(a.x, a.y);
            const p2 = this.worldToScreen(b.x, b.y);

            const isPath = this.isLinkInPath(link.source, link.target);
            const isHovered = this.hoveredNode &&
                (this.hoveredNode.id === link.source || this.hoveredNode.id === link.target);

            ctx.save();

            if (isPath) {
                // Neon glowing highlighted shortest path
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 4 * this.zoom;
                ctx.shadowColor = "#38bdf8";
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                // Animated pulse particle along the path
                const t = (Math.sin(time * 2) + 1) / 2;
                const px = p1.x + (p2.x - p1.x) * t;
                const py = p1.y + (p2.y - p1.y) * t;
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(px, py, 4 * this.zoom, 0, Math.PI * 2);
                ctx.fill();

            } else if (link.type === "follow") {
                // Directed follow request edge (dashed with arrow)
                ctx.strokeStyle = isHovered ? "#ec4899" : "rgba(236, 72, 153, 0.65)";
                ctx.lineWidth = (isHovered ? 2.5 : 1.6) * this.zoom;
                ctx.setLineDash([5 * this.zoom, 4 * this.zoom]);

                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
                ctx.setLineDash([]);

                // Draw arrow at midpoint
                this.drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, isHovered ? "#f43f5e" : "#ec4899");

            } else {
                // Standard friendship edge
                ctx.strokeStyle = isHovered
                    ? "#818cf8"
                    : "rgba(148, 163, 184, 0.22)";
                ctx.lineWidth = (isHovered ? 2.8 : 1.4) * this.zoom;

                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
            }

            ctx.restore();
        }
    }

    drawArrow(ctx, x1, y1, x2, y2, color) {
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const arrowLength = 9 * this.zoom;

        ctx.save();
        ctx.fillStyle = color;
        ctx.translate(midX, midY);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-arrowLength, -arrowLength * 0.45);
        ctx.lineTo(-arrowLength * 0.65, 0);
        ctx.lineTo(-arrowLength, arrowLength * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    drawNodes(ctx) {
        for (const node of this.nodes.values()) {
            const screenPos = this.worldToScreen(node.x, node.y);
            const radius = node.radius * this.zoom;

            const isHovered = this.hoveredNode && this.hoveredNode.id === node.id;
            const pathIdx = this.highlightPath.indexOf(node.id);
            const isInPath = pathIdx !== -1;
            const color = this.clusterColors[node.cluster % this.clusterColors.length] || "#6366f1";

            ctx.save();

            // Glow effect
            if (isInPath) {
                ctx.shadowColor = "#38bdf8";
                ctx.shadowBlur = 20;
            } else if (isHovered) {
                ctx.shadowColor = color;
                ctx.shadowBlur = 18;
            }

            // Outer ring
            ctx.beginPath();
            ctx.arc(screenPos.x, screenPos.y, radius + (isHovered || isInPath ? 4 : 2), 0, Math.PI * 2);
            ctx.strokeStyle = isInPath ? "#38bdf8" : (isHovered ? "#ffffff" : color);
            ctx.lineWidth = (isInPath ? 3.5 : 2.0) * this.zoom;
            ctx.stroke();

            // Node Circle Fill
            const grad = ctx.createRadialGradient(
                screenPos.x - radius * 0.3, screenPos.y - radius * 0.3, radius * 0.1,
                screenPos.x, screenPos.y, radius
            );
            grad.addColorStop(0, isInPath ? "#0284c7" : color);
            grad.addColorStop(1, isInPath ? "#0369a1" : "#0f172a");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(screenPos.x, screenPos.y, radius, 0, Math.PI * 2);
            ctx.fill();

            // Label (User Name)
            ctx.fillStyle = "#ffffff";
            ctx.font = `600 ${Math.max(10, Math.round(11 * this.zoom))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.shadowBlur = 0;
            ctx.fillText(node.label, screenPos.x, screenPos.y);

            // Path Hop Index Badge (e.g., [1], [2], [3])
            if (isInPath) {
                const badgeRadius = 9 * this.zoom;
                const bx = screenPos.x + radius * 0.72;
                const by = screenPos.y - radius * 0.72;

                ctx.beginPath();
                ctx.arc(bx, by, badgeRadius, 0, Math.PI * 2);
                ctx.fillStyle = "#38bdf8";
                ctx.fill();
                ctx.strokeStyle = "#0f172a";
                ctx.lineWidth = 1.5;
                ctx.stroke();

                ctx.fillStyle = "#0f172a";
                ctx.font = `bold ${Math.max(9, Math.round(9 * this.zoom))}px sans-serif`;
                ctx.fillText(String(pathIdx), bx, by);
            }

            // Degree badge (friend count)
            if (!isInPath && radius > 14) {
                const bx = screenPos.x + radius * 0.72;
                const by = screenPos.y + radius * 0.72;
                ctx.beginPath();
                ctx.arc(bx, by, 7 * this.zoom, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(30, 41, 59, 0.95)";
                ctx.fill();
                ctx.strokeStyle = color;
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.fillStyle = "#cbd5e1";
                ctx.font = `${Math.max(8, Math.round(8 * this.zoom))}px sans-serif`;
                ctx.fillText(String(node.degree), bx, by);
            }

            ctx.restore();
        }
    }
}

window.GraphVisualizer = GraphVisualizer;
