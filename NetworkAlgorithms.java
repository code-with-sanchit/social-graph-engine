import java.util.*;

// All the smart parts of the project live here. Every method is static.
public class NetworkAlgorithms {

    // 1. MUTUAL FRIENDS (HashSet): common items of two sets
    static HashSet<String> mutualFriends(SocialGraph g, String a, String b) {
        HashSet<String> result = new HashSet<>(g.friends.get(a));
        result.retainAll(g.friends.get(b));   // keep only what is in both sets
        return result;
    }

    // 2. BFS DISTANCES: how far is everyone from "start"?
    static HashMap<String, Integer> distances(SocialGraph g, String start) {
        HashMap<String, Integer> dist = new HashMap<>();
        Queue<String> queue = new LinkedList<>();
        dist.put(start, 0);
        queue.add(start);
        while (!queue.isEmpty()) {
            String cur = queue.remove();
            for (String f : g.friends.get(cur)) {
                if (!dist.containsKey(f)) {          // not visited yet
                    dist.put(f, dist.get(cur) + 1);
                    queue.add(f);
                }
            }
        }
        return dist;   // people we cannot reach are simply not in this map
    }

    // 3. DEGREES OF SEPARATION: BFS that remembers who we came from
    static List<String> shortestPath(SocialGraph g, String start, String end) {
        HashMap<String, String> parent = new HashMap<>();
        Queue<String> queue = new LinkedList<>();
        parent.put(start, null);
        queue.add(start);
        while (!queue.isEmpty()) {
            String cur = queue.remove();
            if (cur.equals(end)) break;
            for (String f : g.friends.get(cur)) {
                if (!parent.containsKey(f)) {
                    parent.put(f, cur);
                    queue.add(f);
                }
            }
        }
        if (!parent.containsKey(end)) return null;   // no connection at all

        LinkedList<String> path = new LinkedList<>();
        for (String p = end; p != null; p = parent.get(p)) {
            path.addFirst(p);                        // walk backwards from end to start
        }
        return path;   // degrees of separation = path.size() - 1
    }

    // 4. PEOPLE YOU MAY KNOW: BFS (distance 2) + HashSet (mutual count) + Heap (best first)
    static List<String> suggestFriends(SocialGraph g, String user, int k) {
        HashMap<String, Integer> dist = distances(g, user);
        HashMap<String, Integer> score = new HashMap<>();
        for (String p : dist.keySet()) {
            if (dist.get(p) == 2) {                  // friend of a friend, not yet a friend
                score.put(p, mutualFriends(g, user, p).size());
            }
        }
        // Max-heap: person with the most mutual friends comes out first
        PriorityQueue<String> heap = new PriorityQueue<>((x, y) -> {
            int diff = score.get(y) - score.get(x);
            return diff != 0 ? diff : x.compareTo(y);   // tie: alphabetical
        });
        heap.addAll(score.keySet());

        List<String> result = new ArrayList<>();
        while (!heap.isEmpty() && result.size() < k) {
            String p = heap.poll();
            result.add(p + " (" + score.get(p) + " mutual friends)");
        }
        return result;
    }

    // 5. MOST CONNECTED USERS: top k using a Min-Heap of size k
    static List<String> mostConnected(SocialGraph g, int k) {
        PriorityQueue<String> heap = new PriorityQueue<>((x, y) -> {
            int diff = g.friends.get(x).size() - g.friends.get(y).size();
            return diff != 0 ? diff : y.compareTo(x);
        });
        for (String p : g.friends.keySet()) {
            heap.add(p);
            if (heap.size() > k) heap.poll();        // throw away the weakest
        }
        LinkedList<String> result = new LinkedList<>();
        while (!heap.isEmpty()) {
            String p = heap.poll();
            result.addFirst(p + " (" + g.friends.get(p).size() + " friends)");
        }
        return result;
    }

    // 6. FRIEND GROUPS (connected components): run BFS from every unvisited person
    static List<List<String>> friendGroups(SocialGraph g) {
        HashSet<String> seen = new HashSet<>();
        List<List<String>> groups = new ArrayList<>();
        for (String p : new TreeSet<>(g.friends.keySet())) {
            if (seen.contains(p)) continue;
            List<String> group = new ArrayList<>(distances(g, p).keySet());
            Collections.sort(group);
            seen.addAll(group);
            groups.add(group);
        }
        return groups;
    }

    // 7. SYMMETRIC PAIRS: (a follows b) and (b follows a) => they become friends
    static List<String> acceptSymmetricPairs(SocialGraph g) {
        List<String> pairs = new ArrayList<>();
        for (String a : g.follows.keySet()) {
            for (String b : g.follows.get(a)) {
                // a < b makes sure each pair is counted only once
                if (a.compareTo(b) < 0 && g.follows.get(b).contains(a)) {
                    pairs.add(a + " <-> " + b);
                    g.addFriend(a, b);
                }
            }
        }
        Collections.sort(pairs);
        return pairs;
    }
}
