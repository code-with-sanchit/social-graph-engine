import java.util.*;

// This class only STORES the network. It has no fancy algorithms.
public class SocialGraph {

    // person -> set of friends. Friendship is two-way (undirected graph).
    HashMap<String, HashSet<String>> friends = new HashMap<>();

    // person -> set of people they sent a request to. This is one-way (directed).
    HashMap<String, HashSet<String>> follows = new HashMap<>();

    boolean hasUser(String name) {
        return friends.containsKey(name);
    }

    boolean addUser(String name) {
        if (hasUser(name)) return false;
        friends.put(name, new HashSet<>());
        follows.put(name, new HashSet<>());
        return true;
    }

    void removeUser(String name) {
        for (String f : friends.get(name)) {
            friends.get(f).remove(name);   // remove name from every friend's list
        }
        for (HashSet<String> set : follows.values()) {
            set.remove(name);              // remove name from every follow list
        }
        friends.remove(name);
        follows.remove(name);
    }

    void addFriend(String a, String b) {
        friends.get(a).add(b);
        friends.get(b).add(a);
    }

    void removeFriend(String a, String b) {
        friends.get(a).remove(b);
        friends.get(b).remove(a);
    }

    void follow(String a, String b) {
        follows.get(a).add(b);
    }
}
