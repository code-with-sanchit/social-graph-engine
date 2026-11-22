import java.util.*;

// All the smart parts of the project live here. Every method is static.
public class NetworkAlgorithms {

    // 1. MUTUAL FRIENDS (HashSet): common items of two sets
    static HashSet<String> mutualFriends(SocialGraph g, String a, String b) {
        HashSet<String> result = new HashSet<>(g.friends.get(a));
        result.retainAll(g.friends.get(b));   // keep only what is in both sets
        return result;
    }
}
