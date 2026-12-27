"""
Comprehensive B.Tech Curriculum Catalog:
10 core B.Tech courses with multi-topic syllabi, definitions, ASCII flowcharts/diagrams,
worked examples, and exam-ready study notes.
"""

BTECH_COURSES = [
    {
        "code": "CS201",
        "title": "Data Structures & Algorithms",
        "description": "Linear and non-linear data structures, asymptotic complexity, trees, graphs, sorting, and dynamic programming.",
        "topics": [
            {
                "name": "Asymptotic Analysis & Recursion",
                "description": "Big-O, Omega, Theta notations, recurrence relations, and Master Theorem.",
                "material_title": "Complete Guide: Asymptotic Complexity & Master Theorem",
                "material_text": (
                    "1. FORMAL DEFINITIONS\n"
                    "- Big-O (O): Upper bound on worst-case growth rate. f(n) = O(g(n)) if f(n) <= c*g(n) for n >= n0.\n"
                    "- Big-Omega (Ω): Lower bound on best-case growth rate.\n"
                    "- Big-Theta (Θ): Tight bound where f(n) is bounded both above and below by g(n).\n\n"
                    "2. COMPLEXITY HIERARCHY (FASTEST TO SLOWEST)\n"
                    "O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n) < O(n!)\n\n"
                    "3. FLOWCHART: CHOOSING MASTER THEOREM CASE (T(n) = aT(n/b) + f(n))\n"
                    "   [Compute n^(log_b a)]\n"
                    "           |\n"
                    "           +---> f(n) < n^(log_b a)  ---> Case 1: T(n) = Θ(n^(log_b a))\n"
                    "           |\n"
                    "           +---> f(n) == n^(log_b a) ---> Case 2: T(n) = Θ(n^(log_b a) * log n)\n"
                    "           |\n"
                    "           +---> f(n) > n^(log_b a)  ---> Case 3: T(n) = Θ(f(n)) (regularity holds)\n\n"
                    "4. WORKED EXAMPLE\n"
                    "Merge Sort: T(n) = 2T(n/2) + O(n). Here a=2, b=2 => n^(log_2 2) = n^1 = n. Matches Case 2 => Θ(n log n)."
                ),
            },
            {
                "name": "Trees, BST & AVL Rotations",
                "description": "Binary Search Trees, traversals, height balancing, and LL/RR/LR/RL rotations.",
                "material_title": "Trees, BST Operations & AVL Balancing Diagrams",
                "material_text": (
                    "1. BINARY SEARCH TREE (BST) INVARIANT\n"
                    "For every node N: all keys in Left(N) < Key(N) < all keys in Right(N).\n\n"
                    "2. TREE TRAVERSAL FLOW\n"
                    "- Inorder (Left -> Root -> Right): Produces sorted order in a BST.\n"
                    "- Preorder (Root -> Left -> Right): Used to serialize/clone trees.\n"
                    "- Postorder (Left -> Right -> Root): Used for safe node deletion.\n\n"
                    "3. AVL TREE RIGHT ROTATION DIAGRAM (LL IMBALANCE)\n"
                    "       [30] (BF=+2)                   [20] (BF=0)\n"
                    "       /                              /        \\\n"
                    "     [20] (BF=+1)    == Right ==>  [10]        [30]\n"
                    "     /\n"
                    "   [10]\n\n"
                    "4. TIME COMPLEXITY SUMMARY\n"
                    "- Unbalanced BST worst-case search/insert: O(n)\n"
                    "- AVL / Red-Black Tree guaranteed search/insert/delete: O(log n)"
                ),
            },
            {
                "name": "Graph Algorithms (BFS, DFS & Dijkstra)",
                "description": "Graph representations, shortest paths, and minimum spanning trees.",
                "material_title": "Graph Traversals & Dijkstra Shortest Path Architecture",
                "material_text": (
                    "1. GRAPH REPRESENTATIONS\n"
                    "- Adjacency Matrix: O(V^2) space, O(1) edge lookup (best for dense graphs).\n"
                    "- Adjacency List: O(V + E) space (best for sparse graphs).\n\n"
                    "2. BFS vs DFS COMPARISON\n"
                    "BFS (Uses Queue)  --> Level-order traversal, unweighted shortest path.\n"
                    "DFS (Uses Stack)  --> Cycle detection, topological sort, strongly connected components.\n\n"
                    "3. DIJKSTRA'S ALGORITHM FLOWCHART\n"
                    "  [Init dist[src]=0, others=INF] -> [Push (0, src) to Min-Heap]\n"
                    "                 |\n"
                    "                 v\n"
                    "  [Pop min vertex u] -> [For each neighbor v: if dist[u]+w(u,v) < dist[v]]\n"
                    "                 |                           |\n"
                    "                 |                    [Update dist[v] & push to Heap]\n"
                    "                 +<--------------------------+\n"
                    "                 v\n"
                    "  [Heap empty -> Return shortest distances] (Complexity: O((V + E) log V))"
                ),
            },
        ],
    },
    {
        "code": "CS301",
        "title": "Database Management Systems",
        "description": "ER modeling, relational algebra, SQL, normalization (1NF–BCNF), indexing, and ACID transactions.",
        "topics": [
            {
                "name": "Normalization & Keys",
                "description": "Functional dependencies, 1NF, 2NF, 3NF, BCNF, and lossless join decomposition.",
                "material_title": "Complete Normalization Guide (1NF to BCNF)",
                "material_text": (
                    "1. KEY DEFINITIONS\n"
                    "- Superkey: Set of attributes that uniquely identifies a tuple.\n"
                    "- Candidate Key: Minimal superkey (no proper subset is a superkey).\n"
                    "- Primary Key: Chosen candidate key; cannot contain NULL.\n\n"
                    "2. NORMALIZATION PROGRESSION FLOWCHART\n"
                    "  [Unnormalized] --(Atomic values, no repeating groups)--> [1NF]\n"
                    "       [1NF]     --(Remove partial dependencies)-----------> [2NF]\n"
                    "       [2NF]     --(Remove transitive dependencies)--------> [3NF]\n"
                    "       [3NF]     --(Every determinant is a superkey)------> [BCNF]\n\n"
                    "3. WORKED EXAMPLE\n"
                    "Relation R(StudentID, CourseID, Instructor, Room) with FDs:\n"
                    "- (StudentID, CourseID) -> Instructor\n"
                    "- Instructor -> Room (Transitive dependency!)\n"
                    "Decomposition into 3NF: R1(StudentID, CourseID, Instructor) and R2(Instructor, Room)."
                ),
            },
            {
                "name": "SQL & Joins",
                "description": "DDL, DML, INNER/OUTER joins, GROUP BY, HAVING, and subqueries.",
                "material_title": "SQL Query Execution Pipeline & Join Diagrams",
                "material_text": (
                    "1. LOGICAL SQL EXECUTION ORDER\n"
                    "FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT\n\n"
                    "2. JOIN VENN DIAGRAM LOGIC\n"
                    "- INNER JOIN: Returns only rows with matching keys in BOTH Table A and Table B.\n"
                    "- LEFT JOIN: Returns ALL rows from Table A + matched rows from Table B (NULL if no match).\n"
                    "- FULL OUTER JOIN: Returns all rows from both tables.\n\n"
                    "3. WHERE vs HAVING\n"
                    "- WHERE filters individual rows BEFORE grouping.\n"
                    "- HAVING filters aggregated groups AFTER GROUP BY (e.g., HAVING COUNT(*) > 5)."
                ),
            },
            {
                "name": "ACID & Transactions",
                "description": "Atomicity, Consistency, Isolation, Durability, 2PL, and concurrency anomalies.",
                "material_title": "ACID Properties & Transaction State Diagram",
                "material_text": (
                    "1. ACID DEFINITIONS\n"
                    "- Atomicity: All operations succeed or all roll back (handled by Undo/Redo log).\n"
                    "- Consistency: Database moves from one valid state to another.\n"
                    "- Isolation: Concurrent transactions do not interfere.\n"
                    "- Durability: Committed data survives crashes.\n\n"
                    "2. TRANSACTION STATE DIAGRAM\n"
                    "  [Active] ---> [Partially Committed] ---> [Committed]\n"
                    "     |                    |\n"
                    "     v                    v\n"
                    "  [Failed] ---------> [Aborted / Rolled Back]\n\n"
                    "3. CONCURRENCY ANOMALIES\n"
                    "- Dirty Read: Reading uncommitted data from another transaction.\n"
                    "- Non-Repeatable Read: Same row read twice yields different values.\n"
                    "- Phantom Read: New rows appear in a re-executed range query."
                ),
            },
        ],
    },
    {
        "code": "CS302",
        "title": "Operating Systems",
        "description": "Process management, CPU scheduling, synchronization, deadlocks, memory paging, and file systems.",
        "topics": [
            {
                "name": "Process Scheduling & States",
                "description": "Process Control Block (PCB), context switching, FCFS, SJF, and Round Robin.",
                "material_title": "Process Lifecycle & CPU Scheduling Algorithms",
                "material_text": (
                    "1. PROCESS STATE TRANSITION DIAGRAM\n"
                    "  [New] --> [Ready] <===(Preemption / Quantum)=== [Running] --> [Terminated]\n"
                    "               ^                                      |\n"
                    "               |                                 (I/O Wait)\n"
                    "               +------------ [Waiting/Blocked] <------+\n\n"
                    "2. SCHEDULING ALGORITHMS\n"
                    "- FCFS: Non-preemptive; suffers from Convoy Effect.\n"
                    "- SJF / SRTF: Minimizes average waiting time (optimal, but requires burst prediction).\n"
                    "- Round Robin: Preemptive with time quantum q; ideal for time-sharing systems.\n\n"
                    "3. KEY FORMULAS\n"
                    "- Turnaround Time (TAT) = Completion Time - Arrival Time\n"
                    "- Waiting Time (WT) = Turnaround Time - Burst Time"
                ),
            },
            {
                "name": "Deadlocks & Banker's Algorithm",
                "description": "Coffman conditions, resource allocation graphs, prevention, and avoidance.",
                "material_title": "Deadlock Conditions & Recovery Strategies",
                "material_text": (
                    "1. FOUR COFFMAN CONDITIONS (ALL 4 MUST HOLD FOR DEADLOCK)\n"
                    "1) Mutual Exclusion  2) Hold and Wait  3) No Preemption  4) Circular Wait\n\n"
                    "2. DEADLOCK HANDLING FLOW\n"
                    "  [Prevention] --> Break at least one Coffman condition (e.g., ordered resource requests).\n"
                    "  [Avoidance]  --> Banker's Algorithm checks if system stays in a SAFE STATE.\n"
                    "  [Detection]  --> Wait-for graph cycle check + process termination/rollback.\n\n"
                    "3. BANKER'S SAFETY CHECK\n"
                    "Need[i] = Max[i] - Allocation[i]. A process can finish if Need[i] <= Available."
                ),
            },
            {
                "name": "Virtual Memory & Paging",
                "description": "Page tables, TLB, page faults, FIFO, LRU, and thrashing.",
                "material_title": "Virtual Address Translation & Page Replacement",
                "material_text": (
                    "1. PAGING HARDWARE FLOWCHART\n"
                    "  [CPU: Logical Address (Page # p | Offset d)]\n"
                    "           |\n"
                    "           +---> [Check TLB] --(Hit)--> [Frame f + Offset d -> Physical Memory]\n"
                    "                     |\n"
                    "                   (Miss)\n"
                    "                     v\n"
                    "           [Lookup Page Table] --(Invalid Bit)--> [Page Fault Trap -> Load from Disk]\n\n"
                    "2. PAGE REPLACEMENT\n"
                    "- FIFO: Simple queue; suffers from Belady's Anomaly.\n"
                    "- LRU (Least Recently Used): Replaces page unused for longest time; stack algorithm (no Belady's Anomaly).\n"
                    "- Effective Access Time (EAT) = (1 - p) * ma + p * page_fault_time."
                ),
            },
        ],
    },
    {
        "code": "CS303",
        "title": "Computer Networks",
        "description": "OSI & TCP/IP models, switching, IPv4/CIDR subnetting, TCP congestion control, and application protocols.",
        "topics": [
            {
                "name": "OSI & TCP/IP Architecture",
                "description": "7-layer OSI stack, encapsulation, and protocols at each layer.",
                "material_title": "OSI 7-Layer Stack & Data Encapsulation Diagram",
                "material_text": (
                    "1. LAYERED ARCHITECTURE & PDU NAMES\n"
                    "  Layer 7: Application   (HTTP, DNS, SMTP)    --> Data\n"
                    "  Layer 6: Presentation  (TLS/SSL, JPEG)      --> Data\n"
                    "  Layer 5: Session       (RPC, NetBIOS)       --> Data\n"
                    "  Layer 4: Transport     (TCP, UDP)           --> Segment / Datagram\n"
                    "  Layer 3: Network       (IP, ICMP, OSPF)     --> Packet\n"
                    "  Layer 2: Data Link     (Ethernet, MAC, ARP) --> Frame\n"
                    "  Layer 1: Physical      (Fiber, RJ45, Wi-Fi) --> Bits\n\n"
                    "2. ENCAPSULATION FLOW\n"
                    "App Data -> [+TCP Header] -> [+IP Header] -> [+MAC Header/Trailer] -> Physical Wire."
                ),
            },
            {
                "name": "IPv4 Subnetting & Routing",
                "description": "CIDR notation, subnet masks, NAT, ARP, and Distance Vector vs Link State routing.",
                "material_title": "CIDR Subnetting Formulas & Routing Comparison",
                "material_text": (
                    "1. CIDR SUBNETTING FORMULAS\n"
                    "Given /n prefix:\n"
                    "- Host bits (h) = 32 - n\n"
                    "- Total IP addresses = 2^h\n"
                    "- Usable host IPs = 2^h - 2 (excluding Network ID & Broadcast)\n\n"
                    "2. WORKED EXAMPLE: 192.168.10.0/26\n"
                    "- h = 32 - 26 = 6 bits => 2^6 = 64 IPs per subnet (62 usable hosts).\n"
                    "- Subnet Mask: 255.255.255.192\n\n"
                    "3. ROUTING PROTOCOLS\n"
                    "- RIP (Distance Vector): Uses Bellman-Ford, metric = hop count (max 15).\n"
                    "- OSPF (Link State): Uses Dijkstra's SPF, metric = bandwidth cost."
                ),
            },
            {
                "name": "TCP 3-Way Handshake & Congestion Control",
                "description": "Connection establishment, flow control, Slow Start, and AIMD.",
                "material_title": "TCP Handshake & Congestion Window Dynamics",
                "material_text": (
                    "1. TCP 3-WAY HANDSHAKE DIAGRAM\n"
                    "  Client                         Server\n"
                    "    | -------- SYN (seq=x) -------> |\n"
                    "    | <-- SYN-ACK (seq=y, ack=x+1) -|\n"
                    "    | -------- ACK (ack=y+1) -----> |\n"
                    "    |      [Connection Established]   |\n\n"
                    "2. CONGESTION CONTROL PHASES\n"
                    "- Slow Start: cwnd doubles every RTT (exponential) until ssthresh.\n"
                    "- Congestion Avoidance (AIMD): cwnd increases by 1 MSS per RTT (linear).\n"
                    "- Packet Loss (3 Duplicate ACKs): Fast Retransmit & Fast Recovery (ssthresh = cwnd/2)."
                ),
            },
        ],
    },
    {
        "code": "CS304",
        "title": "Software Engineering & System Design",
        "description": "SDLC models, Agile/Scrum, SOLID principles, design patterns, and microservices architecture.",
        "topics": [
            {
                "name": "SDLC Models & Agile Scrum",
                "description": "Waterfall, Spiral, Agile Manifesto, sprints, and CI/CD pipelines.",
                "material_title": "SDLC Models & Agile Sprint Workflow",
                "material_text": (
                    "1. AGILE SCRUM WORKFLOW\n"
                    "  [Product Backlog] -> [Sprint Planning] -> [Sprint (1-4 weeks) + Daily Standup]\n"
                    "                                                      |\n"
                    "  [Sprint Retrospective] <-- [Sprint Review] <-- [Potentially Shippable Increment]\n\n"
                    "2. WATERFALL vs AGILE\n"
                    "- Waterfall: Sequential, rigid requirements, suited for safety-critical fixed-scope projects.\n"
                    "- Agile: Iterative, embraces changing requirements, continuous stakeholder feedback."
                ),
            },
            {
                "name": "SOLID Principles & Design Patterns",
                "description": "Single Responsibility, Open/Closed, Liskov, Interface Segregation, Dependency Inversion.",
                "material_title": "SOLID Principles & Creational/Behavioral Patterns",
                "material_text": (
                    "1. SOLID ACRONYM\n"
                    "- S: Single Responsibility Principle (one reason to change).\n"
                    "- O: Open/Closed Principle (open for extension, closed for modification).\n"
                    "- L: Liskov Substitution Principle (subtypes must be substitutable for base types).\n"
                    "- I: Interface Segregation Principle (prefer small, focused interfaces).\n"
                    "- D: Dependency Inversion Principle (depend on abstractions, not concretions).\n\n"
                    "2. KEY DESIGN PATTERNS\n"
                    "- Singleton: Single shared instance (e.g., DB connection pool).\n"
                    "- Factory: Encapsulates object creation logic.\n"
                    "- Observer: Event-driven pub/sub notifications."
                ),
            },
        ],
    },
    {
        "code": "AI301",
        "title": "Artificial Intelligence & Machine Learning",
        "description": "Search algorithms, supervised/unsupervised learning, gradient descent, neural networks, and evaluation metrics.",
        "topics": [
            {
                "name": "Supervised Learning & Regression",
                "description": "Linear/Logistic regression, cost functions, gradient descent, and overfitting.",
                "material_title": "Gradient Descent & Bias-Variance Tradeoff",
                "material_text": (
                    "1. LINEAR vs LOGISTIC REGRESSION\n"
                    "- Linear Regression: Predicts continuous values; uses Mean Squared Error (MSE).\n"
                    "- Logistic Regression: Predicts probabilities via Sigmoid σ(z) = 1 / (1 + e^-z); uses Binary Cross-Entropy.\n\n"
                    "2. GRADIENT DESCENT UPDATE RULE\n"
                    "  θ_new = θ_old - α * (∂J(θ) / ∂θ)   [where α = learning rate]\n\n"
                    "3. BIAS-VARIANCE TRADEOFF\n"
                    "- High Bias (Underfitting): Model too simple -> poor train & test accuracy.\n"
                    "- High Variance (Overfitting): Model memorizes noise -> great train, poor test accuracy.\n"
                    "- Fixes for Overfitting: L1/L2 Regularization, Dropout, Cross-Validation, More Data."
                ),
            },
            {
                "name": "Model Evaluation Metrics",
                "description": "Confusion matrix, Precision, Recall, F1-score, and ROC-AUC.",
                "material_title": "Confusion Matrix & Classification Metrics Guide",
                "material_text": (
                    "1. CONFUSION MATRIX\n"
                    "                  Predicted Positive   Predicted Negative\n"
                    "  Actual Positive        TP                   FN\n"
                    "  Actual Negative        FP                   TN\n\n"
                    "2. FORMULAS\n"
                    "- Accuracy  = (TP + TN) / (TP + TN + FP + FN)\n"
                    "- Precision = TP / (TP + FP)  [Important when False Positives are costly, e.g., spam]\n"
                    "- Recall    = TP / (TP + FN)  [Important when False Negatives are costly, e.g., cancer]\n"
                    "- F1-Score  = 2 * (Precision * Recall) / (Precision + Recall)"
                ),
            },
            {
                "name": "Neural Networks & Backpropagation",
                "description": "Perceptrons, activation functions (ReLU, Softmax), and backpropagation.",
                "material_title": "Multi-Layer Perceptron & Backpropagation Flow",
                "material_text": (
                    "1. FORWARD & BACKWARD PASS FLOWCHART\n"
                    "  [Input X] -> [Weighted Sum z = Wx + b] -> [Activation a = ReLU(z)] -> [Output y_hat]\n"
                    "      ^                                                                       |\n"
                    "      +------ [Update Weights: W -= α * ∂L/∂W] <--- [Chain Rule Gradients] <-- [Loss L(y, y_hat)]\n\n"
                    "2. ACTIVATION FUNCTIONS\n"
                    "- ReLU: f(x) = max(0, x) -> Prevents vanishing gradients in hidden layers.\n"
                    "- Softmax: Converts logits into a probability distribution for multi-class output."
                ),
            },
        ],
    },
    {
        "code": "CS305",
        "title": "Cloud Computing & DevOps",
        "description": "IaaS/PaaS/SaaS, virtualization vs containers, Docker, Kubernetes, and CI/CD automation.",
        "topics": [
            {
                "name": "Cloud Service Models & Virtualization",
                "description": "IaaS, PaaS, SaaS, Type-1/Type-2 hypervisors, and containerization.",
                "material_title": "Cloud Stack & VMs vs Containers Architecture",
                "material_text": (
                    "1. CLOUD RESPONSIBILITY MATRIX\n"
                    "- IaaS (AWS EC2): Provider manages Hardware/Virtualization; You manage OS, Runtime, App.\n"
                    "- PaaS (Heroku/App Engine): Provider manages OS & Runtime; You manage App & Data.\n"
                    "- SaaS (Gmail/Salesforce): Provider manages everything.\n\n"
                    "2. VM vs DOCKER CONTAINER DIAGRAM\n"
                    "  [VM]:        App A | Guest OS | Hypervisor | Host OS | Hardware\n"
                    "  [Container]: App A | Bins/Libs| Docker Engine | Host OS | Hardware\n"
                    "  (Containers share the Host OS kernel -> lightweight, millisecond startup)."
                ),
            },
            {
                "name": "CI/CD Pipelines & Kubernetes",
                "description": "Continuous Integration, Continuous Deployment, Pods, and Load Balancing.",
                "material_title": "Modern CI/CD & Kubernetes Pod Architecture",
                "material_text": (
                    "1. CI/CD PIPELINE FLOW\n"
                    "  [Git Push] -> [Build] -> [Automated Unit/Integration Tests] -> [Docker Image] -> [Deploy]\n\n"
                    "2. KUBERNETES CORE OBJECTS\n"
                    "- Pod: Smallest deployable unit (wraps 1+ containers).\n"
                    "- Deployment: Manages ReplicaSets and zero-downtime rolling updates.\n"
                    "- Service: Stable network endpoint & load balancer for Pods."
                ),
            },
        ],
    },
    {
        "code": "CS306",
        "title": "Cybersecurity & Cryptography",
        "description": "CIA triad, symmetric/asymmetric encryption, RSA, hashing, digital signatures, and OWASP Top 10.",
        "topics": [
            {
                "name": "Symmetric vs Asymmetric Cryptography",
                "description": "AES, RSA, Diffie-Hellman key exchange, and SHA-256 hashing.",
                "material_title": "Cryptography & Digital Signature Flowchart",
                "material_text": (
                    "1. SYMMETRIC (AES) vs ASYMMETRIC (RSA)\n"
                    "- Symmetric: Same secret key encrypts & decrypts. Very fast; used for bulk data.\n"
                    "- Asymmetric: Public key encrypts, Private key decrypts. Solves key distribution.\n\n"
                    "2. DIGITAL SIGNATURE FLOW (AUTHENTICITY + INTEGRITY)\n"
                    "  [Message] -> [Hash (SHA-256)] -> [Encrypt Hash with Sender PRIVATE Key] = Signature\n"
                    "  Verification: Receiver decrypts Signature with Sender PUBLIC Key & compares hashes."
                ),
            },
            {
                "name": "Web Security & OWASP Top 10",
                "description": "SQL Injection, XSS, CSRF, Broken Access Control, and JWT security.",
                "material_title": "OWASP Top 10 Vulnerabilities & Mitigations",
                "material_text": (
                    "1. CRITICAL WEB VULNERABILITIES\n"
                    "- SQL Injection (SQLi): Attacker injects SQL into inputs. Fix: Parameterized queries / ORM.\n"
                    "- Cross-Site Scripting (XSS): Malicious JS executes in victim's browser. Fix: Output escaping & CSP.\n"
                    "- Broken Access Control: User accesses unauthorized resources. Fix: Server-side RBAC checks on every route."
                ),
            },
        ],
    },
    {
        "code": "CS307",
        "title": "Compiler Design & Theory of Computation",
        "description": "DFA/NFA, regular expressions, lexical analysis, LL/LR parsing, and code optimization.",
        "topics": [
            {
                "name": "Finite Automata & Lexical Analysis",
                "description": "DFA, NFA, Regular Expressions, and tokenization.",
                "material_title": "Compiler Phases & Automata Conversion",
                "material_text": (
                    "1. 6 PHASES OF A COMPILER\n"
                    "  Source Code -> [1. Lexical Analyzer (Tokens)] -> [2. Syntax Analyzer (Parse Tree)]\n"
                    "              -> [3. Semantic Analyzer (Type Check)] -> [4. Intermediate Code (3-Address)]\n"
                    "              -> [5. Code Optimizer] -> [6. Target Code Generator] -> Machine Code\n\n"
                    "2. DFA vs NFA\n"
                    "- DFA: Exactly one transition per symbol from every state.\n"
                    "- NFA: Allows multiple transitions and ε-moves; convertible to DFA via Subset Construction."
                ),
            },
            {
                "name": "Parsing & Intermediate Code",
                "description": "Context-Free Grammars, LL(1), LR(1), and Three-Address Code.",
                "material_title": "Top-Down vs Bottom-Up Parsing & 3AC",
                "material_text": (
                    "1. PARSING CATEGORIES\n"
                    "- Top-Down (LL(1)): Starts from Start symbol S and derives input (Leftmost derivation). Must remove left recursion.\n"
                    "- Bottom-Up (LR / LALR): Shifts input tokens and reduces handles to S (Rightmost derivation in reverse).\n\n"
                    "2. THREE-ADDRESS CODE EXAMPLE\n"
                    "Expression: a = b + c * d\n"
                    "  t1 = c * d\n"
                    "  t2 = b + t1\n"
                    "  a  = t2"
                ),
            },
        ],
    },
    {
        "code": "EC201",
        "title": "Digital Logic & Computer Organization",
        "description": "Boolean algebra, K-Maps, combinational/sequential circuits, pipelining, and cache memory.",
        "topics": [
            {
                "name": "Boolean Algebra & K-Maps",
                "description": "Logic gates, De Morgan's laws, SOP/POS forms, and Karnaugh Map minimization.",
                "material_title": "Boolean Laws, Universal Gates & K-Map Rules",
                "material_text": (
                    "1. DE MORGAN'S LAWS\n"
                    "- (A + B)' = A' · B'\n"
                    "- (A · B)' = A' + B'\n\n"
                    "2. UNIVERSAL GATES\n"
                    "NAND and NOR are universal gates — any Boolean function can be built using only NAND or only NOR.\n\n"
                    "3. K-MAP MINIMIZATION RULES\n"
                    "- Group adjacent 1s in powers of 2 (1, 2, 4, 8, 16).\n"
                    "- Larger groups eliminate more variables. Wrap-around edges are adjacent."
                ),
            },
            {
                "name": "CPU Pipelining & Cache Memory",
                "description": "5-stage RISC pipeline, hazards, and Direct/Associative cache mapping.",
                "material_title": "5-Stage RISC Pipeline & Hazard Resolution",
                "material_text": (
                    "1. 5-STAGE RISC PIPELINE\n"
                    "  [IF: Instruction Fetch] -> [ID: Decode] -> [EX: Execute] -> [MEM: Memory] -> [WB: Write Back]\n\n"
                    "2. PIPELINE HAZARDS\n"
                    "- Structural Hazard: Hardware resource conflict.\n"
                    "- Data Hazard: Instruction depends on result of prior instruction (solved by Forwarding/Stalling).\n"
                    "- Control Hazard: Branch instructions (solved by Branch Prediction)."
                ),
            },
        ],
    },
]
