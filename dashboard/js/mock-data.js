/**
 * mock-data.js
 * Rich user profiles, avatars, bios, and simulated social posts
 * for the 13 seed users of the Social Graph Engine.
 */

const USER_PROFILES = {
    alice: {
        name: "Alice Johnson",
        handle: "alice",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
        role: "Product Designer @ Figma",
        location: "San Francisco, CA",
        bio: "Designing interfaces with craft & love ✨ | Photography & Coffee ☕ | Tech & Design Enthusiast",
        postsCount: 42,
        cluster: 1
    },
    bob: {
        name: "Bob Smith",
        handle: "bob",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
        role: "Senior Software Engineer @ Stripe",
        location: "Seattle, WA",
        bio: "Distributed systems, graph algorithms, and rust 🦀 | Mountain hiking enthusiast 🏔️",
        postsCount: 68,
        cluster: 1
    },
    carol: {
        name: "Carol Danvers",
        handle: "carol",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        role: "Data Scientist @ DeepMind",
        location: "New York, NY",
        bio: "Finding signal in the noise 📊 | AI & Graph Neural Networks | Marathon runner 🏃‍♀️",
        postsCount: 31,
        cluster: 1
    },
    dave: {
        name: "Dave Miller",
        handle: "dave",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
        role: "Full-Stack Dev & Indie Hacker",
        location: "Austin, TX",
        bio: "Building micro-SaaS in public 🚀 | Podcaster | Coffee -> Code -> Repeat",
        postsCount: 89,
        cluster: 1
    },
    eve: {
        name: "Eve Adams",
        handle: "eve",
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
        role: "Cybersecurity Analyst",
        location: "Boston, MA",
        bio: "Ethical hacking, privacy, zero-trust architectures 🛡️ | Vinyl records collector 🎵",
        postsCount: 54,
        cluster: 1
    },
    frank: {
        name: "Frank Castle",
        handle: "frank",
        avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
        role: "DevOps Architect @ AWS",
        location: "Chicago, IL",
        bio: "Kubernetes, cloud infrastructure & CI/CD pipelines ☁️ | Mechanical keyboards nerd",
        postsCount: 37,
        cluster: 1
    },
    grace: {
        name: "Grace Hopper",
        handle: "grace",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
        role: "Computer Scientist & Mentor",
        location: "San Jose, CA",
        bio: "Compilers, language design, teaching the next generation of engineers 💡",
        postsCount: 115,
        cluster: 1
    },
    heidi: {
        name: "Heidi Klum",
        handle: "heidi",
        avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80",
        role: "Creative Director & UX Lead",
        location: "Los Angeles, CA",
        bio: "Art direction, 3D animations & brand storytelling 🎨 | Living creatively",
        postsCount: 76,
        cluster: 1
    },
    ivan: {
        name: "Ivan Drago",
        handle: "ivan",
        avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
        role: "Fitness Coach & Tech Consultant",
        location: "Miami, FL",
        bio: "Health tech, wearable metrics, relentless discipline ⚡",
        postsCount: 63,
        cluster: 1
    },
    judy: {
        name: "Judy Alvarez",
        handle: "judy",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
        role: "Frontend Engineer & UI Dev",
        location: "San Diego, CA",
        bio: "Crafting silky-smooth web animations & generative art 🌸 | React & Tailwind",
        postsCount: 48,
        cluster: 1
    },
    ken: {
        name: "Ken Thompson",
        handle: "ken",
        avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80",
        role: "Systems Architect & Unix Pioneer",
        location: "Berkeley, CA",
        bio: "C, Unix, Go, and minimal operating systems. Simplicity is a prerequisite for reliability.",
        postsCount: 22,
        cluster: 2
    },
    liam: {
        name: "Liam Neeson",
        handle: "liam",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
        role: "Research Scientist @ Quantum Lab",
        location: "Vancouver, BC",
        bio: "Quantum algorithms, linear algebra, graph theory. Searching for fundamental patterns 🌌",
        postsCount: 39,
        cluster: 2
    },
    mia: {
        name: "Mia Wallace",
        handle: "mia",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
        role: "Journalist & Tech Writer",
        location: "Toronto, ON",
        bio: "Covering decentralized networks, digital identity & emerging culture 📝",
        postsCount: 95,
        cluster: 2
    }
};

const SOCIAL_POSTS = [
    {
        id: "post_1",
        author: "bob",
        image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&auto=format&fit=crop&q=80",
        caption: "Early morning hike up Mount Rainier. The view from 6,000 ft clears the mind before another week of coding! 🏔️🌲 #hiking #nature #pnw",
        likes: 142,
        timeAgo: "2 hours ago",
        comments: [
            { user: "alice", text: "Stunning view Bob! Which trail did you take?" },
            { user: "carol", text: "Incredible lighting! Need to visit next month." }
        ]
    },
    {
        id: "post_2",
        author: "alice",
        image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80",
        caption: "Refreshed my design workspace setup! Dual 4K displays, mechanical keyboard, and plenty of plants for good vibes ✨ #workspace #design #minimalism",
        likes: 218,
        timeAgo: "4 hours ago",
        comments: [
            { user: "dave", text: "Clean setup! Where did you get that monitor stand?" },
            { user: "bob", text: "Love the warm lighting, productivity +100." }
        ]
    },
    {
        id: "post_3",
        author: "carol",
        image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80",
        caption: "Graph traversal visualized in real-time. BFS exploring 100k nodes in milliseconds. Computer science is art! 🌐💡 #algorithms #graphs #cs",
        likes: 310,
        timeAgo: "7 hours ago",
        comments: [
            { user: "grace", text: "Beautiful representation Carol. Clean separation of concerns!" },
            { user: "frank", text: "The predecessor map reconstruction is so elegant." }
        ]
    },
    {
        id: "post_4",
        author: "grace",
        image: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80",
        caption: "Mentoring junior engineers at the annual university hackathon. The enthusiasm and creativity here is inspiring! 🎓💻 #mentorship #tech #future",
        likes: 456,
        timeAgo: "12 hours ago",
        comments: [
            { user: "heidi", text: "You're a true inspiration Grace! ❤️" },
            { user: "alice", text: "Thank you for always paving the way!" }
        ]
    },
    {
        id: "post_5",
        author: "mia",
        image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80",
        caption: "Just published my deep dive on graph-based recommendation systems: How Instagram and Facebook predict your next connection. Link in bio! 📰🔍",
        likes: 184,
        timeAgo: "1 day ago",
        comments: [
            { user: "liam", text: "Super well explained Mia, loved the heap ranking section." },
            { user: "ken", text: "Solid analysis of network topology." }
        ]
    },
    {
        id: "post_6",
        author: "dave",
        image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80",
        caption: "Midnight coding session powered by cold brew and Lo-Fi beats. Shipping feature 1.0 tomorrow morning! ☕🚀 #indiehackers #buildinpublic",
        likes: 95,
        timeAgo: "1 day ago",
        comments: [
            { user: "frank", text: "Don't forget to push to staging first haha!" }
        ]
    }
];

// Helper to get or generate profile
function getUserProfile(handle) {
    const key = handle.toLowerCase();
    if (USER_PROFILES[key]) return USER_PROFILES[key];
    // Dynamic fallback for newly added users
    const capitalized = key.charAt(0).toUpperCase() + key.slice(1);
    const colors = ["#6366f1", "#ec4899", "#8b5cf6", "#10b981", "#f59e0b", "#3b82f6"];
    const hash = key.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const color = colors[hash % colors.length];
    return {
        name: capitalized + " (New User)",
        handle: key,
        avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(key)}&backgroundColor=e2e8f0`,
        fallbackColor: color,
        role: "Network Member",
        location: "Global",
        bio: `Connected member in the Social Graph Engine. Exploring connections and friend recommendations.`,
        postsCount: 1,
        cluster: 1
    };
}
