import java.util.*;

// Main only shows the menu and calls the other classes.
public class Main {

    static SocialGraph g = new SocialGraph();
    static Scanner sc = new Scanner(System.in);

    public static void main(String[] args) {
        loadSampleData();
        System.out.println("=== SOCIAL NETWORK ENGINE ===");

        while (true) {
            printMenu();
            String choice = ask("Your choice");

            if (choice.equals("0")) {
                System.out.println("Bye!");
                break;
            } else if (choice.equals("1")) {
                String n = ask("New user name");
                System.out.println(g.addUser(n) ? "Added " + n : "User already exists.");
            } else if (choice.equals("2")) {
                String a = ask("First user");
                String b = ask("Second user");
                if (checkTwoUsers(a, b)) {
                    g.addFriend(a, b);
                    System.out.println(a + " and " + b + " are now friends.");
                }
            } else if (choice.equals("3")) {
                String a = ask("First user");
                String b = ask("Second user");
                if (checkTwoUsers(a, b)) {
                    g.removeFriend(a, b);
                    System.out.println("Friendship removed.");
                }
            } else if (choice.equals("4")) {
                String n = ask("User to remove");
                if (checkUser(n)) {
                    g.removeUser(n);
                    System.out.println(n + " removed from the network.");
                }
            } else if (choice.equals("5")) {
                String a = ask("Who is sending the request");
                String b = ask("Send request to");
                if (checkTwoUsers(a, b)) {
                    g.follow(a, b);
                    System.out.println(a + " sent a request to " + b + ".");
                }
            } else if (choice.equals("6")) {
                List<String> pairs = NetworkAlgorithms.acceptSymmetricPairs(g);
                System.out.println(pairs.isEmpty() ? "No symmetric pairs found." : "Now friends:");
                for (String p : pairs) System.out.println("  " + p);
            } else if (choice.equals("7")) {
                String n = ask("User");
                if (checkUser(n)) {
                    System.out.println(n + "'s friends: " + new TreeSet<>(g.friends.get(n)));
                }
            } else if (choice.equals("8")) {
                String a = ask("First user");
                String b = ask("Second user");
                if (checkTwoUsers(a, b)) {
                    HashSet<String> m = NetworkAlgorithms.mutualFriends(g, a, b);
                    System.out.println("Mutual friends: " + new TreeSet<>(m));
                }
            } else if (choice.equals("9")) {
                String a = ask("From");
                String b = ask("To");
                if (checkTwoUsers(a, b)) {
                    List<String> path = NetworkAlgorithms.shortestPath(g, a, b);
                    if (path == null) {
                        System.out.println("No connection between them.");
                    } else {
                        System.out.println("Degrees of separation: " + (path.size() - 1));
                        System.out.println("Path: " + String.join(" -> ", path));
                    }
                }
            } else if (choice.equals("10")) {
                String n = ask("User");
                if (checkUser(n)) {
                    List<String> list = NetworkAlgorithms.suggestFriends(g, n, 5);
                    System.out.println(list.isEmpty() ? "No suggestions." : "People you may know:");
                    for (String s : list) System.out.println("  " + s);
                }
            } else if (choice.equals("11")) {
                int k = askNumber("How many top users");
                for (String s : NetworkAlgorithms.mostConnected(g, k)) System.out.println("  " + s);
            } else if (choice.equals("12")) {
                String n = ask("User");
                if (checkUser(n)) {
                    HashMap<String, Integer> dist = NetworkAlgorithms.distances(g, n);
                    int max = Collections.max(dist.values());
                    for (int level = 1; level <= max; level++) {
                        List<String> people = new ArrayList<>();
                        for (String p : dist.keySet()) if (dist.get(p) == level) people.add(p);
                        Collections.sort(people);
                        System.out.println("  Degree " + level + ": " + people);
                    }
                    System.out.println("  Total reach: " + (dist.size() - 1) + " people");
                }
            } else if (choice.equals("13")) {
                int number = 1;
                for (List<String> group : NetworkAlgorithms.friendGroups(g)) {
                    System.out.println("  Group " + number++ + ": " + group);
                }
            } else if (choice.equals("14")) {
                String prefix = ask("Search for");
                List<String> found = new ArrayList<>();
                for (String p : g.friends.keySet()) if (p.startsWith(prefix)) found.add(p);
                Collections.sort(found);
                System.out.println(found.isEmpty() ? "Nobody found." : "Found: " + found);
            } else if (choice.equals("15")) {
                for (String p : new TreeSet<>(g.friends.keySet())) {
                    System.out.println("  " + p + " (" + g.friends.get(p).size() + " friends)");
                }
            } else {
                System.out.println("Please choose a number from the menu.");
            }
        }
    }

    static void printMenu() {
        System.out.println("\n 1. Add user               9. Degrees of separation");
        System.out.println(" 2. Add friendship        10. People you may know");
        System.out.println(" 3. Remove friendship     11. Most connected users");
        System.out.println(" 4. Remove user           12. Network reach (by degree)");
        System.out.println(" 5. Send request          13. Friend groups");
        System.out.println(" 6. Accept symmetric      14. Search users");
        System.out.println("    pairs                 15. Show all users");
        System.out.println(" 7. Show friends           0. Exit");
        System.out.println(" 8. Mutual friends");
    }

    // ---------- small helper methods ----------

    static String ask(String question) {
        System.out.print(question + ": ");
        return sc.nextLine().trim().toLowerCase();
    }

    static int askNumber(String question) {
        try {
            return Integer.parseInt(ask(question));
        } catch (Exception e) {
            return 3;   // default if the input is not a number
        }
    }

    static boolean checkUser(String name) {
        if (g.hasUser(name)) return true;
        System.out.println("User '" + name + "' does not exist.");
        return false;
    }

    static boolean checkTwoUsers(String a, String b) {
        if (!checkUser(a) || !checkUser(b)) return false;
        if (a.equals(b)) {
            System.out.println("Both names are the same.");
            return false;
        }
        return true;
    }

    static void loadSampleData() {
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

        // requests: alice<->eve and bob<->frank are symmetric, the others are one-way
        g.follow("alice", "eve");  g.follow("eve", "alice");
        g.follow("bob", "frank");  g.follow("frank", "bob");
        g.follow("carol", "grace");
        g.follow("dave", "mia");
    }
}
