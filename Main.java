import java.util.*;

// Main only shows the menu and calls the other classes.
public class Main {

    static SocialGraph g = new SocialGraph();
    static Scanner sc = new Scanner(System.in);

    public static void main(String[] args) {
        System.out.println("=== SOCIAL NETWORK ENGINE ===");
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
}
