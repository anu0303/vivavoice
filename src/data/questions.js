// Question bank for VivaVoice.
// Each question has "keyPoints": the ideas a good spoken answer must cover.
// Each key point lists "variants": different ways a student might say it.
// If the spoken answer contains ANY variant, that key point counts as covered.

export const SUBJECTS = [
  { id: 'java', name: 'Java & OOP', icon: 'language-java', tint: '#E9F0FB', color: '#2F64B5' },
  { id: 'dbms', name: 'DBMS', icon: 'database', tint: '#EEE9FA', color: '#6A47B8' },
  { id: 'ds', name: 'Data Structures', icon: 'file-tree', tint: '#E3F2EC', color: '#1F8A5B' },
  { id: 'os', name: 'Operating Systems', icon: 'chip', tint: '#FCEDE3', color: '#C0601F' },
  { id: 'cn', name: 'Computer Networks', icon: 'lan', tint: '#E2F1F5', color: '#1E7D93' },
  { id: 'mad', name: 'Mobile App Dev', icon: 'cellphone', tint: '#FBE8EE', color: '#B83A62' },
  { id: 'hr', name: 'Interview & HR', icon: 'account-tie', tint: '#EDEFF3', color: '#3F4C63' },
];

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

// Questions the student writes themselves live under this subject.
export const CUSTOM_SUBJECT = { id: 'custom', name: 'My questions', icon: 'pencil-box-outline', tint: '#FBF1D0', color: '#9A6B00' };

export const QUESTIONS = [
  // ---------------- Java & OOP ----------------
  {
    id: 'java1',
    subject: 'java',
    topic: 'OOP concepts',
    difficulty: 'Easy',
    question: 'What is polymorphism?',
    keyPoints: [
      { label: 'Means "many forms"', variants: ['many forms', 'multiple forms', 'more than one form'] },
      { label: 'Method overloading (compile time)', variants: ['overloading', 'compile time', 'static polymorphism'] },
      { label: 'Method overriding (runtime)', variants: ['overriding', 'run time', 'runtime', 'dynamic polymorphism'] },
      { label: 'Same name, different behaviour', variants: ['same name', 'same method', 'different behaviour', 'different behavior', 'different implementation'] },
    ],
    modelAnswer:
      'Polymorphism means "many forms": the same method name behaves differently in different situations. Java supports compile-time polymorphism through method overloading and runtime polymorphism through method overriding.',
  },
  {
    id: 'java2',
    subject: 'java',
    topic: 'OOP concepts',
    difficulty: 'Medium',
    question: 'What is the difference between an abstract class and an interface?',
    keyPoints: [
      { label: 'Abstract class can have concrete methods', variants: ['concrete method', 'method body', 'implemented method', 'normal method', 'non abstract'] },
      { label: 'Interface supports multiple inheritance', variants: ['multiple inheritance', 'implement multiple', 'more than one interface', 'multiple interfaces'] },
      { label: 'Abstract class can have constructors / state', variants: ['constructor', 'instance variable', 'state', 'fields'] },
      { label: 'Keywords extends vs implements', variants: ['extends', 'implements'] },
    ],
    modelAnswer:
      'An abstract class can have both abstract and concrete methods, constructors and instance variables, and a class extends only one. An interface defines a contract; a class implements it, and a class can implement multiple interfaces, which gives multiple inheritance of type.',
  },
  {
    id: 'java3',
    subject: 'java',
    topic: 'OOP concepts',
    difficulty: 'Easy',
    question: 'What is encapsulation?',
    keyPoints: [
      { label: 'Wrapping data and methods together', variants: ['wrapping', 'binding', 'bundling', 'data and methods', 'single unit'] },
      { label: 'Data hiding using private', variants: ['private', 'data hiding', 'hide', 'hiding'] },
      { label: 'Access through getters and setters', variants: ['getter', 'setter', 'get and set', 'public methods'] },
    ],
    modelAnswer:
      'Encapsulation is wrapping data and the methods that work on it into a single unit, a class. Fields are made private to hide data, and access is given through public getter and setter methods.',
  },
  {
    id: 'java4',
    subject: 'java',
    topic: 'Exceptions',
    difficulty: 'Medium',
    question: 'What is exception handling in Java?',
    keyPoints: [
      { label: 'Handles runtime errors', variants: ['runtime error', 'run time error', 'abnormal', 'error'] },
      { label: 'try and catch blocks', variants: ['try', 'catch'] },
      { label: 'finally block', variants: ['finally'] },
      { label: 'throw / throws', variants: ['throw', 'throws'] },
      { label: 'Checked vs unchecked', variants: ['checked', 'unchecked'] },
    ],
    modelAnswer:
      'Exception handling manages runtime errors so the program does not stop abruptly. Code that may fail goes in a try block, errors are handled in catch, cleanup goes in finally, and throw or throws are used to raise or declare exceptions. Exceptions are checked or unchecked.',
  },
  {
    id: 'java5',
    subject: 'java',
    topic: 'OOP concepts',
    difficulty: 'Easy',
    question: 'What is inheritance?',
    keyPoints: [
      { label: 'Child class acquires parent properties', variants: ['acquire', 'inherit', 'child class', 'subclass', 'derived class'] },
      { label: 'Code reusability', variants: ['reuse', 'reusability', 'reusable'] },
      { label: 'Uses extends keyword', variants: ['extends'] },
      { label: 'Types: single, multilevel, hierarchical', variants: ['single', 'multilevel', 'multi level', 'hierarchical'] },
    ],
    modelAnswer:
      'Inheritance lets a child class acquire the properties and methods of a parent class using the extends keyword. It promotes code reusability. Java supports single, multilevel and hierarchical inheritance for classes.',
  },

  // ---------------- DBMS ----------------
  {
    id: 'dbms1',
    subject: 'dbms',
    topic: 'Database design',
    difficulty: 'Medium',
    question: 'What is normalization?',
    keyPoints: [
      { label: 'Organising data to reduce redundancy', variants: ['redundancy', 'duplicate', 'duplication', 'repetition'] },
      { label: 'Avoids anomalies', variants: ['anomaly', 'anomalies', 'insertion', 'deletion', 'update'] },
      { label: 'Normal forms: 1NF, 2NF, 3NF, BCNF', variants: ['1nf', '2nf', '3nf', 'first normal', 'second normal', 'third normal', 'bcnf', 'normal form'] },
      { label: 'Splitting tables', variants: ['divide', 'split', 'decompos', 'smaller tables'] },
    ],
    modelAnswer:
      'Normalization is organising data in a database to reduce redundancy and avoid insertion, update and deletion anomalies. Large tables are decomposed into smaller related tables following normal forms such as 1NF, 2NF, 3NF and BCNF.',
  },
  {
    id: 'dbms2',
    subject: 'dbms',
    topic: 'Database design',
    difficulty: 'Easy',
    question: 'What is the difference between a primary key and a foreign key?',
    keyPoints: [
      { label: 'Primary key uniquely identifies a row', variants: ['unique', 'uniquely', 'identif'] },
      { label: 'Primary key cannot be null', variants: ['not null', 'cannot be null', 'no null', 'null'] },
      { label: 'Foreign key refers to another table', variants: ['another table', 'other table', 'refer', 'reference'] },
      { label: 'Maintains referential integrity / relationship', variants: ['referential integrity', 'relationship', 'link', 'integrity'] },
    ],
    modelAnswer:
      'A primary key uniquely identifies each row and cannot be null. A foreign key is a column that refers to the primary key of another table, creating a relationship and maintaining referential integrity.',
  },
  {
    id: 'dbms3',
    subject: 'dbms',
    topic: 'Transactions',
    difficulty: 'Medium',
    question: 'What are ACID properties?',
    keyPoints: [
      { label: 'Atomicity', variants: ['atomicity', 'atomic', 'all or nothing'] },
      { label: 'Consistency', variants: ['consistency', 'consistent'] },
      { label: 'Isolation', variants: ['isolation', 'isolated'] },
      { label: 'Durability', variants: ['durability', 'durable', 'permanent'] },
      { label: 'Related to transactions', variants: ['transaction'] },
    ],
    modelAnswer:
      'ACID properties ensure reliable transactions: Atomicity (all or nothing), Consistency (database moves from one valid state to another), Isolation (concurrent transactions do not interfere) and Durability (committed changes are permanent).',
  },
  {
    id: 'dbms4',
    subject: 'dbms',
    topic: 'SQL',
    difficulty: 'Medium',
    question: 'What is a join in SQL? Name its types.',
    keyPoints: [
      { label: 'Combines rows from two or more tables', variants: ['combine', 'two tables', 'multiple tables', 'more tables'] },
      { label: 'Based on a related / common column', variants: ['common column', 'related column', 'condition', 'matching'] },
      { label: 'Inner join', variants: ['inner'] },
      { label: 'Outer joins: left, right, full', variants: ['left', 'right', 'full', 'outer'] },
    ],
    modelAnswer:
      'A join combines rows from two or more tables based on a related column. Types are inner join (matching rows only), left, right and full outer joins, plus cross join and self join.',
  },
  {
    id: 'dbms5',
    subject: 'dbms',
    topic: 'SQL',
    difficulty: 'Hard',
    question: 'What is the difference between DELETE, TRUNCATE and DROP?',
    keyPoints: [
      { label: 'DELETE removes selected rows (WHERE)', variants: ['where', 'specific rows', 'selected rows', 'particular rows'] },
      { label: 'TRUNCATE removes all rows, keeps structure', variants: ['all rows', 'all the rows', 'structure remains', 'keeps the structure', 'keep structure'] },
      { label: 'DROP removes the whole table', variants: ['whole table', 'entire table', 'table itself', 'structure also', 'removes the table'] },
      { label: 'DELETE can be rolled back (DML vs DDL)', variants: ['rollback', 'roll back', 'dml', 'ddl'] },
    ],
    modelAnswer:
      'DELETE is a DML command that removes selected rows using WHERE and can be rolled back. TRUNCATE is DDL; it removes all rows quickly but keeps the table structure. DROP removes the entire table, including its structure.',
  },

  // ---------------- Data Structures ----------------
  {
    id: 'ds1',
    subject: 'ds',
    topic: 'Linear structures',
    difficulty: 'Easy',
    question: 'What is the difference between a stack and a queue?',
    keyPoints: [
      { label: 'Stack is LIFO', variants: ['lifo', 'last in first out'] },
      { label: 'Queue is FIFO', variants: ['fifo', 'first in first out'] },
      { label: 'Stack operations push and pop', variants: ['push', 'pop'] },
      { label: 'Queue operations enqueue and dequeue', variants: ['enqueue', 'dequeue', 'front', 'rear'] },
    ],
    modelAnswer:
      'A stack follows LIFO, last in first out, with push and pop at the top. A queue follows FIFO, first in first out, inserting at the rear (enqueue) and removing from the front (dequeue).',
  },
  {
    id: 'ds2',
    subject: 'ds',
    topic: 'Trees',
    difficulty: 'Medium',
    question: 'What is a binary search tree?',
    keyPoints: [
      { label: 'Each node has at most two children', variants: ['two children', 'two child', 'at most two', 'binary tree'] },
      { label: 'Left subtree has smaller values', variants: ['left', 'smaller', 'less'] },
      { label: 'Right subtree has larger values', variants: ['right', 'greater', 'larger', 'bigger'] },
      { label: 'Search in O(log n)', variants: ['log n', 'logarithmic', 'fast search', 'efficient search'] },
    ],
    modelAnswer:
      'A binary search tree is a binary tree where each node has at most two children; values in the left subtree are smaller and values in the right subtree are larger. This allows searching, insertion and deletion in O(log n) on average.',
  },
  {
    id: 'ds3',
    subject: 'ds',
    topic: 'Linear structures',
    difficulty: 'Easy',
    question: 'What is the difference between an array and a linked list?',
    keyPoints: [
      { label: 'Array uses contiguous memory', variants: ['contiguous', 'continuous', 'consecutive'] },
      { label: 'Linked list uses nodes with pointers', variants: ['node', 'pointer', 'address', 'link'] },
      { label: 'Array has fixed size, list is dynamic', variants: ['fixed size', 'dynamic', 'static'] },
      { label: 'Array gives direct / random access', variants: ['random access', 'direct access', 'index'] },
    ],
    modelAnswer:
      'An array stores elements in contiguous memory with a fixed size and allows random access by index. A linked list stores elements in nodes connected by pointers; it is dynamic in size and makes insertion and deletion easy but needs sequential access.',
  },
  {
    id: 'ds4',
    subject: 'ds',
    topic: 'Algorithms',
    difficulty: 'Medium',
    question: 'What is time complexity? Give an example.',
    keyPoints: [
      { label: 'Measures time taken as input grows', variants: ['input size', 'input grows', 'size of input', 'amount of time', 'running time'] },
      { label: 'Big O notation', variants: ['big o', 'o of', 'notation'] },
      { label: 'Example such as O(n) or O(log n)', variants: ['o n', 'log n', 'n square', 'n squared', 'linear', 'constant', 'quadratic'] },
      { label: 'Best, average, worst case', variants: ['worst case', 'best case', 'average case'] },
    ],
    modelAnswer:
      'Time complexity measures how the running time of an algorithm grows with the input size, usually written in Big O notation. For example, linear search is O(n) and binary search is O(log n). We usually analyse the worst case.',
  },
  {
    id: 'ds5',
    subject: 'ds',
    topic: 'Hashing',
    difficulty: 'Hard',
    question: 'What is hashing?',
    keyPoints: [
      { label: 'Maps keys to index using a hash function', variants: ['hash function', 'maps', 'index', 'key'] },
      { label: 'Fast search, O(1) on average', variants: ['constant time', 'o 1', 'fast', 'quick'] },
      { label: 'Collisions can occur', variants: ['collision'] },
      { label: 'Collision handling: chaining / open addressing', variants: ['chaining', 'open addressing', 'linear probing', 'probing'] },
    ],
    modelAnswer:
      'Hashing maps keys to positions in a table using a hash function, giving O(1) average search time. When two keys map to the same index it is a collision, handled by chaining or open addressing such as linear probing.',
  },

  // ---------------- Operating Systems ----------------
  {
    id: 'os1',
    subject: 'os',
    topic: 'Deadlocks & sync',
    difficulty: 'Medium',
    question: 'What is a deadlock?',
    keyPoints: [
      { label: 'Processes waiting for each other forever', variants: ['waiting', 'wait for each other', 'blocked', 'forever', 'indefinitely'] },
      { label: 'Mutual exclusion', variants: ['mutual exclusion'] },
      { label: 'Hold and wait', variants: ['hold and wait'] },
      { label: 'No preemption', variants: ['no preemption', 'non preemption', 'preemption'] },
      { label: 'Circular wait', variants: ['circular wait', 'circular'] },
    ],
    modelAnswer:
      'A deadlock is a situation where processes wait for each other\'s resources forever. It needs four conditions together: mutual exclusion, hold and wait, no preemption and circular wait.',
  },
  {
    id: 'os2',
    subject: 'os',
    topic: 'Processes',
    difficulty: 'Easy',
    question: 'What is the difference between a process and a thread?',
    keyPoints: [
      { label: 'Process is a program in execution', variants: ['program in execution', 'executing program', 'running program'] },
      { label: 'Thread is a lightweight process', variants: ['lightweight', 'light weight'] },
      { label: 'Threads share memory of the process', variants: ['share', 'shared memory', 'same memory', 'same address space'] },
      { label: 'Processes have separate memory', variants: ['separate memory', 'own memory', 'own address space', 'independent'] },
    ],
    modelAnswer:
      'A process is a program in execution with its own separate memory. A thread is a lightweight unit inside a process; threads of the same process share its memory, so creating and switching threads is faster.',
  },
  {
    id: 'os3',
    subject: 'os',
    topic: 'Memory',
    difficulty: 'Hard',
    question: 'What is virtual memory?',
    keyPoints: [
      { label: 'Uses disk as an extension of RAM', variants: ['disk', 'secondary storage', 'hard disk', 'extension of ram'] },
      { label: 'Run programs larger than physical memory', variants: ['larger than', 'bigger than', 'more than physical'] },
      { label: 'Paging / page table', variants: ['paging', 'page', 'pages'] },
      { label: 'Page fault / swapping', variants: ['page fault', 'swap', 'swapping'] },
    ],
    modelAnswer:
      'Virtual memory lets a computer run programs larger than its physical RAM by using part of the disk as an extension of memory. It is implemented with paging; when a needed page is not in RAM, a page fault occurs and the page is swapped in.',
  },
  {
    id: 'os4',
    subject: 'os',
    topic: 'Processes',
    difficulty: 'Medium',
    question: 'What are CPU scheduling algorithms? Name a few.',
    keyPoints: [
      { label: 'Decides which process gets the CPU', variants: ['which process', 'cpu', 'order'] },
      { label: 'FCFS', variants: ['fcfs', 'first come first serve', 'first come first served'] },
      { label: 'SJF', variants: ['sjf', 'shortest job'] },
      { label: 'Round Robin', variants: ['round robin', 'time quantum', 'time slice'] },
      { label: 'Priority scheduling', variants: ['priority'] },
    ],
    modelAnswer:
      'CPU scheduling algorithms decide which ready process gets the CPU next. Common ones are FCFS (first come first served), SJF (shortest job first), Round Robin with a time quantum, and priority scheduling.',
  },
  {
    id: 'os5',
    subject: 'os',
    topic: 'Deadlocks & sync',
    difficulty: 'Hard',
    question: 'What is a semaphore?',
    keyPoints: [
      { label: 'Synchronization tool / variable', variants: ['synchroni', 'variable', 'integer'] },
      { label: 'wait and signal operations (P and V)', variants: ['wait', 'signal', 'p and v'] },
      { label: 'Binary and counting semaphores', variants: ['binary', 'counting'] },
      { label: 'Solves critical section problem', variants: ['critical section', 'mutual exclusion', 'race condition'] },
    ],
    modelAnswer:
      'A semaphore is an integer variable used for process synchronization, accessed through wait (P) and signal (V) operations. It can be binary or counting and is used to solve the critical section problem and avoid race conditions.',
  },

  // ---------------- Computer Networks ----------------
  {
    id: 'cn1',
    subject: 'cn',
    topic: 'Protocols',
    difficulty: 'Easy',
    question: 'What is the difference between TCP and UDP?',
    keyPoints: [
      { label: 'TCP is connection-oriented', variants: ['connection oriented', 'connection based', 'handshake'] },
      { label: 'UDP is connectionless', variants: ['connectionless', 'connection less', 'no connection'] },
      { label: 'TCP is reliable, UDP is not', variants: ['reliable', 'guarantee', 'acknowledg'] },
      { label: 'UDP is faster (streaming, gaming)', variants: ['faster', 'fast', 'streaming', 'gaming', 'video'] },
    ],
    modelAnswer:
      'TCP is connection-oriented and reliable: it uses a three-way handshake, acknowledgements and ordering. UDP is connectionless and does not guarantee delivery, which makes it faster and suitable for streaming, gaming and voice calls.',
  },
  {
    id: 'cn2',
    subject: 'cn',
    topic: 'Models',
    difficulty: 'Medium',
    question: 'Explain the OSI model.',
    keyPoints: [
      { label: 'Seven layers', variants: ['seven', '7 layer', '7 layers'] },
      { label: 'Physical, data link, network', variants: ['physical', 'data link', 'network layer'] },
      { label: 'Transport, session', variants: ['transport', 'session'] },
      { label: 'Presentation, application', variants: ['presentation', 'application'] },
    ],
    modelAnswer:
      'The OSI model is a seven-layer reference model for network communication: physical, data link, network, transport, session, presentation and application. Each layer provides services to the layer above it.',
  },
  {
    id: 'cn3',
    subject: 'cn',
    topic: 'Addressing',
    difficulty: 'Easy',
    question: 'What is an IP address?',
    keyPoints: [
      { label: 'Unique address of a device on a network', variants: ['unique', 'identif', 'device', 'address of'] },
      { label: 'IPv4 is 32-bit', variants: ['ipv4', 'ip v4', '32 bit'] },
      { label: 'IPv6 is 128-bit', variants: ['ipv6', 'ip v6', '128 bit'] },
      { label: 'Public / private or static / dynamic', variants: ['public', 'private', 'static', 'dynamic'] },
    ],
    modelAnswer:
      'An IP address uniquely identifies a device on a network. IPv4 addresses are 32-bit and IPv6 addresses are 128-bit. Addresses can be public or private, and static or dynamically assigned by DHCP.',
  },
  {
    id: 'cn4',
    subject: 'cn',
    topic: 'Addressing',
    difficulty: 'Medium',
    question: 'What is DNS?',
    keyPoints: [
      { label: 'Domain Name System', variants: ['domain name system', 'domain name'] },
      { label: 'Converts domain names to IP addresses', variants: ['ip address', 'converts', 'translate', 'resolve', 'maps'] },
      { label: 'Like a phonebook of the internet', variants: ['phonebook', 'phone book', 'directory'] },
      { label: 'Works through DNS servers', variants: ['server', 'resolver'] },
    ],
    modelAnswer:
      'DNS, the Domain Name System, translates human-readable domain names like google.com into IP addresses. It works like the phonebook of the internet, using a hierarchy of DNS servers and resolvers.',
  },
  {
    id: 'cn5',
    subject: 'cn',
    topic: 'Protocols',
    difficulty: 'Easy',
    question: 'What is the difference between HTTP and HTTPS?',
    keyPoints: [
      { label: 'HTTPS is secure / encrypted', variants: ['secure', 'encrypt', 'encryption'] },
      { label: 'Uses SSL / TLS', variants: ['ssl', 'tls', 'certificate'] },
      { label: 'Ports 80 and 443', variants: ['80', '443', 'port'] },
      { label: 'Protects data like passwords', variants: ['password', 'sensitive', 'data protection', 'protect'] },
    ],
    modelAnswer:
      'HTTP sends data as plain text on port 80. HTTPS is the secure version: it encrypts data using SSL/TLS certificates and uses port 443, protecting sensitive data such as passwords and payment details.',
  },

  // ---------------- Mobile App Development ----------------
  {
    id: 'mad1',
    subject: 'mad',
    topic: 'Android',
    difficulty: 'Medium',
    question: 'What is the Android activity lifecycle?',
    keyPoints: [
      { label: 'onCreate', variants: ['oncreate', 'on create'] },
      { label: 'onStart / onResume', variants: ['onstart', 'on start', 'onresume', 'on resume'] },
      { label: 'onPause / onStop', variants: ['onpause', 'on pause', 'onstop', 'on stop'] },
      { label: 'onDestroy', variants: ['ondestroy', 'on destroy'] },
    ],
    modelAnswer:
      'An activity moves through lifecycle callbacks: onCreate when it is created, onStart and onResume when it becomes visible and interactive, onPause and onStop when the user leaves, and onDestroy when it is removed. onRestart is called when it comes back from stopped.',
  },
  {
    id: 'mad2',
    subject: 'mad',
    topic: 'React Native',
    difficulty: 'Easy',
    question: 'What is React Native?',
    keyPoints: [
      { label: 'Framework by Meta / Facebook', variants: ['meta', 'facebook'] },
      { label: 'Uses JavaScript and React', variants: ['javascript', 'react', 'js'] },
      { label: 'Cross-platform: Android and iOS', variants: ['cross platform', 'android and ios', 'both platforms', 'ios'] },
      { label: 'Renders native components', variants: ['native component', 'native ui', 'native'] },
    ],
    modelAnswer:
      'React Native is an open-source framework by Meta for building mobile apps using JavaScript and React. One codebase runs on both Android and iOS, and it renders real native UI components.',
  },
  {
    id: 'mad3',
    subject: 'mad',
    topic: 'Android',
    difficulty: 'Medium',
    question: 'What is an Intent in Android?',
    keyPoints: [
      { label: 'Message to request an action', variants: ['message', 'request', 'action', 'messaging object'] },
      { label: 'Starts activities or services', variants: ['start activity', 'start an activity', 'another activity', 'service', 'navigate'] },
      { label: 'Explicit intent', variants: ['explicit'] },
      { label: 'Implicit intent', variants: ['implicit'] },
    ],
    modelAnswer:
      'An Intent is a messaging object used to request an action from another component, such as starting an activity or service. Explicit intents name the target component; implicit intents describe an action, like opening a web page, and Android finds an app to handle it.',
  },
  {
    id: 'mad4',
    subject: 'mad',
    topic: 'Backend',
    difficulty: 'Easy',
    question: 'What is Firebase and why is it used in mobile apps?',
    keyPoints: [
      { label: 'Backend-as-a-service by Google', variants: ['google', 'backend as a service', 'baas', 'backend'] },
      { label: 'Authentication', variants: ['authentication', 'login', 'sign in'] },
      { label: 'Realtime / Firestore database', variants: ['firestore', 'database', 'realtime'] },
      { label: 'Other services: hosting, storage, notifications', variants: ['storage', 'hosting', 'notification', 'cloud messaging', 'analytics'] },
    ],
    modelAnswer:
      'Firebase is Google\'s backend-as-a-service platform. Mobile apps use it for authentication, Cloud Firestore or the Realtime Database, file storage, push notifications through Cloud Messaging and analytics, without managing their own server.',
  },
  {
    id: 'mad5',
    subject: 'mad',
    topic: 'React Native',
    difficulty: 'Hard',
    question: 'What is the difference between state and props in React Native?',
    keyPoints: [
      { label: 'Props are passed from parent', variants: ['parent', 'passed', 'pass'] },
      { label: 'Props are read-only', variants: ['read only', 'immutable', 'cannot change', 'cannot be changed'] },
      { label: 'State is managed inside the component', variants: ['inside', 'within', 'internal', 'own data'] },
      { label: 'Changing state re-renders (useState)', variants: ['re render', 'rerender', 'usestate', 'use state', 'update'] },
    ],
    modelAnswer:
      'Props are passed from a parent component to a child and are read-only for the child. State is data managed inside the component itself, usually with useState; when state changes, the component re-renders.',
  },
  // ---------------- Interview & HR (placement practice) ----------------
  {
    id: 'hr1',
    subject: 'hr',
    topic: 'Introduction',
    difficulty: 'Easy',
    question: 'Tell me about yourself.',
    keyPoints: [
      { label: 'Your name and current course', variants: ['my name', 'pursuing', 'studying', 'mca', 'bca', 'b tech', 'btech', 'degree', 'final year', 'student'] },
      { label: 'Key technical skills', variants: ['skills', 'skilled', 'java', 'python', 'react', 'sql', 'programming', 'development'] },
      { label: 'A project or experience', variants: ['project', 'internship', 'experience', 'built', 'developed', 'worked on'] },
      { label: 'Career goal', variants: ['goal', 'aim', 'looking for', 'want to', 'career', 'aspire', 'opportunity'] },
    ],
    modelAnswer:
      "I'm Priya, a final-year MCA student. My main skills are Java, SQL and React Native. For my semester project I built a mobile app that helps students practise vivas, using Firebase for login and data. I'm looking for a role as a software developer where I can keep building products people use.",
  },
  {
    id: 'hr2',
    subject: 'hr',
    topic: 'Self-assessment',
    difficulty: 'Medium',
    question: 'What are your strengths and weaknesses?',
    keyPoints: [
      { label: 'A clear strength', variants: ['strength', 'good at', 'strong'] },
      { label: 'An example that proves it', variants: ['for example', 'for instance', 'when i', 'once', 'example'] },
      { label: 'An honest weakness', variants: ['weakness', 'weak', 'struggle', 'improve', 'not good'] },
      { label: 'How you are improving it', variants: ['working on', 'improving', 'learning', 'practising', 'practicing', 'started'] },
    ],
    modelAnswer:
      'My strength is problem solving. For example, in our project I fixed a sync bug by working through the logs step by step. A weakness is public speaking, so I am working on it by practising answers out loud every day.',
  },
  {
    id: 'hr3',
    subject: 'hr',
    topic: 'Motivation',
    difficulty: 'Medium',
    question: 'Why should we hire you?',
    keyPoints: [
      { label: 'Relevant skills for the role', variants: ['skills', 'skill', 'knowledge', 'experience'] },
      { label: 'Proof from a project or result', variants: ['project', 'built', 'developed', 'achieved', 'result'] },
      { label: 'Fit with the company', variants: ['your company', 'this company', 'your team', 'organisation', 'organization', 'culture'] },
      { label: 'Willingness to learn', variants: ['learn', 'learner', 'grow', 'adapt', 'quick'] },
    ],
    modelAnswer:
      'I have the skills this role needs, Java, SQL and mobile development, and I have proved them by building and shipping a working app. I fit your team because I enjoy collaboration, and I learn quickly when I face something new.',
  },
  {
    id: 'hr4',
    subject: 'hr',
    topic: 'Motivation',
    difficulty: 'Easy',
    question: 'Where do you see yourself in five years?',
    keyPoints: [
      { label: 'Growth in skills', variants: ['grow', 'growth', 'expert', 'skills', 'learn'] },
      { label: 'Higher responsibility', variants: ['lead', 'senior', 'responsibility', 'responsibilities', 'manage'] },
      { label: 'Commitment to the company', variants: ['this company', 'with the company', 'organisation', 'organization', 'grow with', 'your team'] },
    ],
    modelAnswer:
      'In five years I see myself as a senior developer who has grown deep skills in mobile and backend development, leading small features and mentoring juniors, while growing with this company.',
  },
  {
    id: 'hr5',
    subject: 'hr',
    topic: 'Projects',
    difficulty: 'Hard',
    question: 'Explain your final-year project.',
    keyPoints: [
      { label: 'The problem it solves', variants: ['problem', 'solve', 'solves', 'issue', 'helps'] },
      { label: 'Who the users are', variants: ['users', 'students', 'customers', 'people', 'used by'] },
      { label: 'Technologies used', variants: ['react', 'java', 'firebase', 'sql', 'python', 'android', 'technology', 'technologies'] },
      { label: 'Your role in the team', variants: ['my role', 'i worked', 'i built', 'i developed', 'i was responsible', 'i handled'] },
      { label: 'Result or what you learned', variants: ['result', 'learned', 'learnt', 'outcome', 'achieved'] },
    ],
    modelAnswer:
      'Our project, VivaVoice, solves a problem students face in vivas: knowing answers but not being able to say them. Students practise by speaking and get key-point feedback. We used React Native, Firebase and Android speech recognition. I built the scoring logic and the practice screens, and I learned how to design offline-first apps.',
  },
];

export function getSubject(subjectId) {
  if (subjectId === CUSTOM_SUBJECT.id) return CUSTOM_SUBJECT;
  return SUBJECTS.find((s) => s.id === subjectId) || CUSTOM_SUBJECT;
}
