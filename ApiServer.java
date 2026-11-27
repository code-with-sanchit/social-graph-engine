import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/**
 * ApiServer: Lightweight HTTP REST & Static Server for SocialGraph Engine.
 * Built entirely with standard Java SE libraries (com.sun.net.httpserver).
 * Exposes existing SocialGraph and NetworkAlgorithms methods without adding
 * any new backend features.
 */
public class ApiServer {

    private static int PORT = 8088;
    private static final SocialGraph g = new SocialGraph();
    private static final String STATIC_DIR = "dashboard";

    public static void main(String[] args) throws IOException {
        if (args.length > 0) {
            try {
                PORT = Integer.parseInt(args[0]);
            } catch (Exception ignored) {}
        }
        loadSampleData();

        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

        // API Handler
        server.createContext("/api/", new ApiHandler());

        // Static Files Handler
        server.createContext("/", new StaticFileHandler());

        server.setExecutor(null); // default executor
        server.start();

        System.out.println("=================================================");
        System.out.println("🚀 Social Graph Engine API Server Started!");
        System.out.println("📡 Server running at: http://localhost:" + PORT);
        System.out.println("🌐 Dashboard UI at:   http://localhost:" + PORT + "/index.html");
        System.out.println("Press Ctrl+C to stop.");
        System.out.println("=================================================");
    }

    public static void loadSampleData() {
        g.friends.clear();
        g.follows.clear();

        String[] people = {"alice", "bob", "carol", "dave", "eve", "frank", "grace",
                           "heidi", "ivan", "judy", "ken", "liam", "mia"};
        for (String p : people) g.addUser(p);

        String[][] friendships = {
            {"alice", "bob"}, {"alice", "carol"}, {"alice", "dave"}, {"bob", "carol"},
            {"bob", "eve"}, {"carol", "frank"}, {"dave", "frank"}, {"eve", "grace"},
            {"frank", "grace"}, {"grace", "heidi"}, {"heidi", "ivan"}, {"ivan", "judy"},
            {"ken", "liam"}, {"liam", "mia"}, {"ken", "mia"}
        };
        for (String[] f : friendships) g.addFriend(f[0], f[1]);

        g.follow("alice", "eve");  g.follow("eve", "alice");
        g.follow("bob", "frank");  g.follow("frank", "bob");
        g.follow("carol", "grace");
        g.follow("dave", "mia");
    }

    // ==================== REST API HANDLER ====================
    static class ApiHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            addCorsHeaders(exchange);

            String method = exchange.getRequestMethod().toUpperCase();
            if ("OPTIONS".equals(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            URI uri = exchange.getRequestURI();
            String path = uri.getPath();
            Map<String, String> query = parseQuery(uri.getQuery());
            String body = readBody(exchange);

            try {
                String responseJson = "";
                int statusCode = 200;

                if (path.equals("/api/status")) {
                    responseJson = "{\"status\":\"online\",\"users\":" + g.friends.size() +
                                   ",\"friendships\":" + countFriendships() +
                                   ",\"backend\":\"Java SE 21 In-Memory Engine\"}";

                } else if (path.equals("/api/graph")) {
                    responseJson = serializeGraph();

                } else if (path.equals("/api/users")) {
                    if ("GET".equals(method)) {
                        responseJson = serializeUsers();
                    } else if ("POST".equals(method)) {
                        String name = extractString(body, "name");
                        if (name == null || name.isBlank()) {
                            statusCode = 400;
                            responseJson = "{\"error\":\"Missing or empty user name\"}";
                        } else {
                            name = name.toLowerCase().trim();
                            boolean added = g.addUser(name);
                            responseJson = "{\"success\":" + added + ",\"name\":\"" + escapeJson(name) + "\"}";
                        }
                    } else if ("DELETE".equals(method)) {
                        String name = query.getOrDefault("name", extractString(body, "name"));
                        if (name == null || !g.hasUser(name.toLowerCase().trim())) {
                            statusCode = 404;
                            responseJson = "{\"error\":\"User not found\"}";
                        } else {
                            name = name.toLowerCase().trim();
                            g.removeUser(name);
                            responseJson = "{\"success\":true,\"removed\":\"" + escapeJson(name) + "\"}";
                        }
                    }

                } else if (path.equals("/api/friends")) {
                    if ("POST".equals(method)) {
                        String a = extractString(body, "userA");
                        String b = extractString(body, "userB");
                        if (a != null) a = a.toLowerCase().trim();
                        if (b != null) b = b.toLowerCase().trim();
                        if (a == null || b == null || !g.hasUser(a) || !g.hasUser(b) || a.equals(b)) {
                            statusCode = 400;
                            responseJson = "{\"error\":\"Invalid user names provided\"}";
                        } else {
                            g.addFriend(a, b);
                            responseJson = "{\"success\":true,\"userA\":\"" + escapeJson(a) + "\",\"userB\":\"" + escapeJson(b) + "\"}";
                        }
                    } else if ("DELETE".equals(method)) {
                        String a = query.getOrDefault("userA", extractString(body, "userA"));
                        String b = query.getOrDefault("userB", extractString(body, "userB"));
                        if (a != null) a = a.toLowerCase().trim();
                        if (b != null) b = b.toLowerCase().trim();
                        if (a == null || b == null || !g.hasUser(a) || !g.hasUser(b)) {
                            statusCode = 400;
                            responseJson = "{\"error\":\"Invalid user names provided\"}";
                        } else {
                            g.removeFriend(a, b);
                            responseJson = "{\"success\":true,\"removedFriendship\":[\"" + escapeJson(a) + "\",\"" + escapeJson(b) + "\"]}";
                        }
                    }

                } else if (path.equals("/api/follow")) {
                    if ("POST".equals(method)) {
                        String from = extractString(body, "from");
                        String to = extractString(body, "to");
                        if (from != null) from = from.toLowerCase().trim();
                        if (to != null) to = to.toLowerCase().trim();
                        if (from == null || to == null || !g.hasUser(from) || !g.hasUser(to) || from.equals(to)) {
                            statusCode = 400;
                            responseJson = "{\"error\":\"Invalid user names for follow request\"}";
                        } else {
                            g.follow(from, to);
                            responseJson = "{\"success\":true,\"from\":\"" + escapeJson(from) + "\",\"to\":\"" + escapeJson(to) + "\"}";
                        }
                    }

                } else if (path.equals("/api/symmetric")) {
                    if ("POST".equals(method)) {
                        List<String> pairs = NetworkAlgorithms.acceptSymmetricPairs(g);
                        StringBuilder sb = new StringBuilder("{\"success\":true,\"pairs\":[");
                        for (int i = 0; i < pairs.size(); i++) {
                            if (i > 0) sb.append(",");
                            sb.append("\"").append(escapeJson(pairs.get(i))).append("\"");
                        }
                        sb.append("]}");
                        responseJson = sb.toString();
                    }

                } else if (path.equals("/api/shortest-path")) {
                    String from = query.get("from");
                    String to = query.get("to");
                    if (from != null) from = from.toLowerCase().trim();
                    if (to != null) to = to.toLowerCase().trim();
                    if (from == null || to == null || !g.hasUser(from) || !g.hasUser(to)) {
                        statusCode = 400;
                        responseJson = "{\"error\":\"Invalid users for shortest path\"}";
                    } else {
                        List<String> pathList = NetworkAlgorithms.shortestPath(g, from, to);
                        if (pathList == null) {
                            responseJson = "{\"found\":false,\"degrees\":-1,\"path\":[]}";
                        } else {
                            StringBuilder sb = new StringBuilder("{\"found\":true,\"degrees\":")
                                .append(pathList.size() - 1)
                                .append(",\"path\":[");
                            for (int i = 0; i < pathList.size(); i++) {
                                if (i > 0) sb.append(",");
                                sb.append("\"").append(escapeJson(pathList.get(i))).append("\"");
                            }
                            sb.append("]}");
                            responseJson = sb.toString();
                        }
                    }

                } else if (path.equals("/api/suggestions")) {
                    String user = query.get("user");
                    int k = 5;
                    try {
                        if (query.containsKey("k")) k = Integer.parseInt(query.get("k"));
                    } catch (Exception ignored) {}
                    if (user != null) user = user.toLowerCase().trim();
                    if (user == null || !g.hasUser(user)) {
                        statusCode = 400;
                        responseJson = "{\"error\":\"User not found\"}";
                    } else {
                        List<String> list = NetworkAlgorithms.suggestFriends(g, user, k);
                        // Also compute structured recommendations
                        HashMap<String, Integer> dist = NetworkAlgorithms.distances(g, user);
                        StringBuilder sb = new StringBuilder("{\"user\":\"").append(escapeJson(user)).append("\",\"suggestions\":[");
                        boolean first = true;
                        for (String item : list) {
                            String targetName = item.split(" ")[0];
                            int mutualCount = NetworkAlgorithms.mutualFriends(g, user, targetName).size();
                            HashSet<String> mutualSet = NetworkAlgorithms.mutualFriends(g, user, targetName);
                            if (!first) sb.append(",");
                            first = false;
                            sb.append("{\"name\":\"").append(escapeJson(targetName))
                              .append("\",\"text\":\"").append(escapeJson(item))
                              .append("\",\"mutualCount\":").append(mutualCount)
                              .append(",\"mutualFriends\":[");
                            int mIdx = 0;
                            for (String m : mutualSet) {
                                if (mIdx++ > 0) sb.append(",");
                                sb.append("\"").append(escapeJson(m)).append("\"");
                            }
                            sb.append("]}");
                        }
                        sb.append("]}");
                        responseJson = sb.toString();
                    }

                } else if (path.equals("/api/influencers")) {
                    int k = 5;
                    try {
                        if (query.containsKey("k")) k = Integer.parseInt(query.get("k"));
                    } catch (Exception ignored) {}
                    List<String> list = NetworkAlgorithms.mostConnected(g, k);
                    StringBuilder sb = new StringBuilder("{\"k\":").append(k).append(",\"influencers\":[");
                    for (int i = 0; i < list.size(); i++) {
                        if (i > 0) sb.append(",");
                        String item = list.get(i);
                        String name = item.split(" ")[0];
                        int count = g.friends.containsKey(name) ? g.friends.get(name).size() : 0;
                        sb.append("{\"rank\":").append(i + 1)
                          .append(",\"name\":\"").append(escapeJson(name))
                          .append("\",\"degree\":").append(count)
                          .append(",\"text\":\"").append(escapeJson(item)).append("\"}");
                    }
                    sb.append("]}");
                    responseJson = sb.toString();

                } else if (path.equals("/api/distances")) {
                    String user = query.get("user");
                    if (user != null) user = user.toLowerCase().trim();
                    if (user == null || !g.hasUser(user)) {
                        statusCode = 400;
                        responseJson = "{\"error\":\"User not found\"}";
                    } else {
                        HashMap<String, Integer> dist = NetworkAlgorithms.distances(g, user);
                        int max = dist.isEmpty() ? 0 : Collections.max(dist.values());
                        StringBuilder sb = new StringBuilder("{\"user\":\"").append(escapeJson(user))
                            .append("\",\"maxDistance\":").append(max)
                            .append(",\"totalReach\":").append(dist.size() - 1)
                            .append(",\"byDegree\":{");
                        for (int level = 1; level <= max; level++) {
                            if (level > 1) sb.append(",");
                            sb.append("\"").append(level).append("\":[");
                            List<String> people = new ArrayList<>();
                            for (String p : dist.keySet()) if (dist.get(p) == level) people.add(p);
                            Collections.sort(people);
                            for (int i = 0; i < people.size(); i++) {
                                if (i > 0) sb.append(",");
                                sb.append("\"").append(escapeJson(people.get(i))).append("\"");
                            }
                            sb.append("]");
                        }
                        sb.append("},\"distances\":{");
                        int dIdx = 0;
                        for (Map.Entry<String, Integer> entry : dist.entrySet()) {
                            if (dIdx++ > 0) sb.append(",");
                            sb.append("\"").append(escapeJson(entry.getKey())).append("\":").append(entry.getValue());
                        }
                        sb.append("}}");
                        responseJson = sb.toString();
                    }

                } else if (path.equals("/api/communities")) {
                    List<List<String>> groups = NetworkAlgorithms.friendGroups(g);
                    StringBuilder sb = new StringBuilder("{\"count\":").append(groups.size()).append(",\"communities\":[");
                    for (int i = 0; i < groups.size(); i++) {
                        if (i > 0) sb.append(",");
                        List<String> group = groups.get(i);
                        sb.append("{\"id\":").append(i + 1)
                          .append(",\"size\":").append(group.size())
                          .append(",\"members\":[");
                        for (int j = 0; j < group.size(); j++) {
                            if (j > 0) sb.append(",");
                            sb.append("\"").append(escapeJson(group.get(j))).append("\"");
                        }
                        sb.append("]}");
                    }
                    sb.append("]}");
                    responseJson = sb.toString();

                } else if (path.equals("/api/mutual")) {
                    String a = query.get("userA");
                    String b = query.get("userB");
                    if (a != null) a = a.toLowerCase().trim();
                    if (b != null) b = b.toLowerCase().trim();
                    if (a == null || b == null || !g.hasUser(a) || !g.hasUser(b)) {
                        statusCode = 400;
                        responseJson = "{\"error\":\"Invalid users\"}";
                    } else {
                        HashSet<String> m = NetworkAlgorithms.mutualFriends(g, a, b);
                        List<String> sorted = new ArrayList<>(m);
                        Collections.sort(sorted);
                        StringBuilder sb = new StringBuilder("{\"userA\":\"").append(escapeJson(a))
                            .append("\",\"userB\":\"").append(escapeJson(b))
                            .append("\",\"count\":").append(sorted.size())
                            .append(",\"mutualFriends\":[");
                        for (int i = 0; i < sorted.size(); i++) {
                            if (i > 0) sb.append(",");
                            sb.append("\"").append(escapeJson(sorted.get(i))).append("\"");
                        }
                        sb.append("]}");
                        responseJson = sb.toString();
                    }

                } else if (path.equals("/api/reset")) {
                    loadSampleData();
                    responseJson = "{\"success\":true,\"message\":\"Sample topology reloaded\"}";

                } else {
                    statusCode = 404;
                    responseJson = "{\"error\":\"Endpoint not found: " + escapeJson(path) + "\"}";
                }

                byte[] bytes = responseJson.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
                exchange.sendResponseHeaders(statusCode, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }

            } catch (Exception ex) {
                ex.printStackTrace();
                String err = "{\"error\":\"" + escapeJson(ex.getMessage() == null ? "Internal server error" : ex.getMessage()) + "\"}";
                byte[] bytes = err.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
                exchange.sendResponseHeaders(500, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }
        }
    }

    // ==================== STATIC FILE HANDLER ====================
    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            addCorsHeaders(exchange);
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/") || path.isBlank()) {
                path = "/index.html";
            }

            // prevent directory traversal
            Path baseDir = Paths.get(STATIC_DIR).toAbsolutePath().normalize();
            Path resolved = baseDir.resolve(path.startsWith("/") ? path.substring(1) : path).normalize();

            if (!resolved.startsWith(baseDir) || !Files.exists(resolved) || Files.isDirectory(resolved)) {
                // If not found in dashboard, try fallback or 404
                String msg = "404 Not Found: " + path;
                byte[] b = msg.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "text/plain");
                exchange.sendResponseHeaders(404, b.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(b);
                }
                return;
            }

            String contentType = getMimeType(resolved.toString());
            byte[] fileBytes = Files.readAllBytes(resolved);
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.sendResponseHeaders(200, fileBytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(fileBytes);
            }
        }

        private String getMimeType(String filename) {
            if (filename.endsWith(".html")) return "text/html; charset=UTF-8";
            if (filename.endsWith(".css")) return "text/css; charset=UTF-8";
            if (filename.endsWith(".js")) return "application/javascript; charset=UTF-8";
            if (filename.endsWith(".json")) return "application/json; charset=UTF-8";
            if (filename.endsWith(".png")) return "image/png";
            if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) return "image/jpeg";
            if (filename.endsWith(".svg")) return "image/svg+xml";
            if (filename.endsWith(".ico")) return "image/x-icon";
            return "application/octet-stream";
        }
    }

    // ==================== SERIALIZATION HELPERS ====================
    private static int countFriendships() {
        int edges = 0;
        for (HashSet<String> f : g.friends.values()) {
            edges += f.size();
        }
        return edges / 2; // undirected
    }

    private static String serializeUsers() {
        List<String> users = new ArrayList<>(g.friends.keySet());
        Collections.sort(users);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < users.size(); i++) {
            if (i > 0) sb.append(",");
            String u = users.get(i);
            int friendCount = g.friends.get(u).size();
            int followCount = g.follows.containsKey(u) ? g.follows.get(u).size() : 0;
            sb.append("{\"name\":\"").append(escapeJson(u))
              .append("\",\"friends\":").append(friendCount)
              .append(",\"follows\":").append(followCount).append("}");
        }
        sb.append("]");
        return sb.toString();
    }

    private static String serializeGraph() {
        List<String> users = new ArrayList<>(g.friends.keySet());
        Collections.sort(users);

        StringBuilder sb = new StringBuilder("{");
        sb.append("\"users\":[");
        for (int i = 0; i < users.size(); i++) {
            if (i > 0) sb.append(",");
            sb.append("\"").append(escapeJson(users.get(i))).append("\"");
        }
        sb.append("],\"friends\":{");
        int uIdx = 0;
        for (String u : users) {
            if (uIdx++ > 0) sb.append(",");
            sb.append("\"").append(escapeJson(u)).append("\":[");
            List<String> flist = new ArrayList<>(g.friends.get(u));
            Collections.sort(flist);
            for (int j = 0; j < flist.size(); j++) {
                if (j > 0) sb.append(",");
                sb.append("\"").append(escapeJson(flist.get(j))).append("\"");
            }
            sb.append("]");
        }
        sb.append("},\"follows\":{");
        int foIdx = 0;
        for (String u : users) {
            if (foIdx++ > 0) sb.append(",");
            sb.append("\"").append(escapeJson(u)).append("\":[");
            HashSet<String> fset = g.follows.get(u);
            if (fset != null) {
                List<String> folist = new ArrayList<>(fset);
                Collections.sort(folist);
                for (int j = 0; j < folist.size(); j++) {
                    if (j > 0) sb.append(",");
                    sb.append("\"").append(escapeJson(folist.get(j))).append("\"");
                }
            }
            sb.append("]");
        }
        sb.append("}}");
        return sb.toString();
    }

    private static void addCorsHeaders(HttpExchange exchange) {
        Headers headers = exchange.getResponseHeaders();
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private static Map<String, String> parseQuery(String query) {
        Map<String, String> map = new HashMap<>();
        if (query == null || query.isBlank()) return map;
        String[] pairs = query.split("&");
        for (String pair : pairs) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2) {
                map.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8),
                        URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
            } else if (kv.length == 1) {
                map.put(URLDecoder.decode(kv[0], StandardCharsets.UTF_8), "");
            }
        }
        return map;
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        try (InputStream is = exchange.getRequestBody()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static String extractString(String json, String key) {
        if (json == null) return null;
        String pattern = "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile(pattern).matcher(json);
        if (m.find()) return m.group(1);
        return null;
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\b", "\\b")
                .replace("\f", "\\f")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}
