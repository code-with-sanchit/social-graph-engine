import java.util.*;

// This class only STORES the network. It has no fancy algorithms.
public class SocialGraph {

    // person -> set of friends. Friendship is two-way (undirected graph).
    HashMap<String, HashSet<String>> friends = new HashMap<>();

    // person -> set of people they sent a request to. This is one-way (directed).
    HashMap<String, HashSet<String>> follows = new HashMap<>();
}
