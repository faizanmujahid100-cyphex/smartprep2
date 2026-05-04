import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { hash } from 'bcryptjs'
import 'dotenv/config'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({
  adapter,
  log: ['query', 'error', 'warn'],
})

async function main() {
  console.log('Starting database seeding...')

  const adminPassword = await hash('Admin@1234', 12)
  const teacherPassword = await hash('Teacher@1234', 12)
  const studentPassword = await hash('Student@1234', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@smartprep.com' },
    update: {},
    create: { email: 'admin@smartprep.com', passwordHash: adminPassword, name: 'Admin User', role: 'ADMIN', points: 0, isActive: true }
  })
  console.log('✓ Created admin user:', admin.email)

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@smartprep.com' },
    update: {},
    create: { email: 'teacher@smartprep.com', passwordHash: teacherPassword, name: 'Teacher User', role: 'TEACHER', points: 50, isActive: true }
  })
  console.log('✓ Created teacher user:', teacher.email)

  const student = await prisma.user.upsert({
    where: { email: 'student@smartprep.com' },
    update: {},
    create: { email: 'student@smartprep.com', passwordHash: studentPassword, name: 'Student User', role: 'STUDENT', points: 100, isActive: true }
  })
  console.log('✓ Created student user:', student.email)

  // ── Subjects ──────────────────────────────────────────────────────────────

  const dataStructures = await prisma.subject.upsert({
    where: { name: 'Data Structures' },
    update: {},
    create: { name: 'Data Structures', courseCode: 'CS201', description: 'Fundamental data structures and algorithms' }
  })

  const oop = await prisma.subject.upsert({
    where: { name: 'Object Oriented Programming' },
    update: {},
    create: { name: 'Object Oriented Programming', courseCode: 'CS202', description: 'OOP concepts and design patterns' }
  })

  const databases = await prisma.subject.upsert({
    where: { name: 'Database Systems' },
    update: {},
    create: { name: 'Database Systems', courseCode: 'CS301', description: 'Database design, SQL, and DBMS' }
  })
  console.log('✓ Created subjects')

  // ── Topics ────────────────────────────────────────────────────────────────

  const arrays = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: dataStructures.id, name: 'Arrays' } },
    update: {},
    create: { subjectId: dataStructures.id, name: 'Arrays', description: 'Fixed-size sequential collection of elements', sequenceNumber: 1 }
  })

  const linkedLists = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: dataStructures.id, name: 'Linked Lists' } },
    update: {},
    create: { subjectId: dataStructures.id, name: 'Linked Lists', description: 'Linear structure with nodes and pointers', sequenceNumber: 2 }
  })

  const trees = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: dataStructures.id, name: 'Trees' } },
    update: {},
    create: { subjectId: dataStructures.id, name: 'Trees', description: 'Hierarchical data structure', sequenceNumber: 3 }
  })

  const classesObjects = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: oop.id, name: 'Classes and Objects' } },
    update: {},
    create: { subjectId: oop.id, name: 'Classes and Objects', description: 'Fundamental OOP building blocks', sequenceNumber: 1 }
  })

  const inheritancePolymorphism = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: oop.id, name: 'Inheritance and Polymorphism' } },
    update: {},
    create: { subjectId: oop.id, name: 'Inheritance and Polymorphism', description: 'Reusability and flexibility', sequenceNumber: 2 }
  })

  const encapsulationAbstraction = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: oop.id, name: 'Encapsulation and Abstraction' } },
    update: {},
    create: { subjectId: oop.id, name: 'Encapsulation and Abstraction', description: 'Data hiding principles', sequenceNumber: 3 }
  })

  const constructorsDestructors = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: oop.id, name: 'Constructors and Destructors' } },
    update: {},
    create: { subjectId: oop.id, name: 'Constructors and Destructors', description: 'Object lifecycle management', sequenceNumber: 4 }
  })

  const operatorOverloading = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: oop.id, name: 'Operator Overloading' } },
    update: {},
    create: { subjectId: oop.id, name: 'Operator Overloading', description: 'Custom operator behavior', sequenceNumber: 5 }
  })

  const erDiagrams = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: databases.id, name: 'ER Diagrams' } },
    update: {},
    create: { subjectId: databases.id, name: 'ER Diagrams', description: 'Entity-Relationship modeling', sequenceNumber: 1 }
  })

  const normalization = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: databases.id, name: 'Normalization' } },
    update: {},
    create: { subjectId: databases.id, name: 'Normalization', description: 'Database normal forms', sequenceNumber: 2 }
  })

  const sqlQueries = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: databases.id, name: 'SQL Queries' } },
    update: {},
    create: { subjectId: databases.id, name: 'SQL Queries', description: 'Writing and optimizing SQL', sequenceNumber: 3 }
  })

  const transactionsAcid = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: databases.id, name: 'Transactions and ACID' } },
    update: {},
    create: { subjectId: databases.id, name: 'Transactions and ACID', description: 'Transaction management', sequenceNumber: 4 }
  })

  const indexingOptimization = await prisma.topic.upsert({
    where: { subjectId_name: { subjectId: databases.id, name: 'Indexing and Optimization' } },
    update: {},
    create: { subjectId: databases.id, name: 'Indexing and Optimization', description: 'Query optimization', sequenceNumber: 5 }
  })
  console.log('✓ Created all topics')

  // ── 20 Sample MCQ Questions ───────────────────────────────────────────────

  type QuestionSeed = {
    text: string
    difficulty: 'EASY' | 'MEDIUM' | 'HARD'
    topicId: string
    marks: number
    options: { text: string; isCorrect: boolean }[]
  }

  const questions: QuestionSeed[] = [
    // Arrays — 5 questions (EASY & MEDIUM)
    {
      text: 'What is the time complexity of accessing an element by index in an array?',
      difficulty: 'EASY', topicId: arrays.id, marks: 2,
      options: [
        { text: 'O(1)', isCorrect: true },
        { text: 'O(n)', isCorrect: false },
        { text: 'O(log n)', isCorrect: false },
        { text: 'O(n²)', isCorrect: false },
      ]
    },
    {
      text: 'Which of the following is NOT a characteristic of arrays?',
      difficulty: 'EASY', topicId: arrays.id, marks: 2,
      options: [
        { text: 'Dynamic size', isCorrect: true },
        { text: 'Contiguous memory allocation', isCorrect: false },
        { text: 'Random access', isCorrect: false },
        { text: 'Fixed-size storage', isCorrect: false },
      ]
    },
    {
      text: 'What is the worst-case time complexity of linear search in an array of n elements?',
      difficulty: 'EASY', topicId: arrays.id, marks: 2,
      options: [
        { text: 'O(n)', isCorrect: true },
        { text: 'O(1)', isCorrect: false },
        { text: 'O(log n)', isCorrect: false },
        { text: 'O(n log n)', isCorrect: false },
      ]
    },
    {
      text: 'What is the space complexity for storing n elements in a one-dimensional array?',
      difficulty: 'MEDIUM', topicId: arrays.id, marks: 2,
      options: [
        { text: 'O(n)', isCorrect: true },
        { text: 'O(1)', isCorrect: false },
        { text: 'O(n²)', isCorrect: false },
        { text: 'O(log n)', isCorrect: false },
      ]
    },
    {
      text: 'Which sorting algorithm has the best average-case performance for arrays?',
      difficulty: 'MEDIUM', topicId: arrays.id, marks: 2,
      options: [
        { text: 'Quick Sort — O(n log n)', isCorrect: true },
        { text: 'Bubble Sort — O(n²)', isCorrect: false },
        { text: 'Selection Sort — O(n²)', isCorrect: false },
        { text: 'Insertion Sort — O(n²)', isCorrect: false },
      ]
    },

    // Linked Lists — 5 questions (MEDIUM)
    {
      text: 'What is the time complexity of inserting a node at the beginning of a singly linked list?',
      difficulty: 'MEDIUM', topicId: linkedLists.id, marks: 2,
      options: [
        { text: 'O(1)', isCorrect: true },
        { text: 'O(n)', isCorrect: false },
        { text: 'O(log n)', isCorrect: false },
        { text: 'O(n²)', isCorrect: false },
      ]
    },
    {
      text: 'In a doubly linked list, each node contains:',
      difficulty: 'MEDIUM', topicId: linkedLists.id, marks: 2,
      options: [
        { text: 'Data, next pointer, and previous pointer', isCorrect: true },
        { text: 'Data and one pointer only', isCorrect: false },
        { text: 'Data and two next pointers', isCorrect: false },
        { text: 'Only pointers, no data', isCorrect: false },
      ]
    },
    {
      text: 'Which operation is more efficient in a linked list compared to an array?',
      difficulty: 'MEDIUM', topicId: linkedLists.id, marks: 2,
      options: [
        { text: 'Insertion and deletion', isCorrect: true },
        { text: 'Random access', isCorrect: false },
        { text: 'Binary search', isCorrect: false },
        { text: 'Index-based retrieval', isCorrect: false },
      ]
    },
    {
      text: 'What does the last node in a singly linked list contain as its next pointer?',
      difficulty: 'MEDIUM', topicId: linkedLists.id, marks: 2,
      options: [
        { text: 'NULL', isCorrect: true },
        { text: 'Address of head node', isCorrect: false },
        { text: 'Address of previous node', isCorrect: false },
        { text: 'Address of itself', isCorrect: false },
      ]
    },
    {
      text: 'Which data structure is used to implement a circular linked list?',
      difficulty: 'MEDIUM', topicId: linkedLists.id, marks: 2,
      options: [
        { text: 'Last node points to the first node', isCorrect: true },
        { text: 'First node points to itself', isCorrect: false },
        { text: 'Every node points to head', isCorrect: false },
        { text: 'Last node stores a count', isCorrect: false },
      ]
    },

    // Classes and Objects — 5 questions (EASY)
    {
      text: 'What is a class in Object-Oriented Programming?',
      difficulty: 'EASY', topicId: classesObjects.id, marks: 2,
      options: [
        { text: 'A blueprint for creating objects', isCorrect: true },
        { text: 'An instance of an object', isCorrect: false },
        { text: 'A function that returns objects', isCorrect: false },
        { text: 'A variable that stores data', isCorrect: false },
      ]
    },
    {
      text: 'Which keyword is used to create an instance of a class in C++?',
      difficulty: 'EASY', topicId: classesObjects.id, marks: 2,
      options: [
        { text: 'new', isCorrect: true },
        { text: 'create', isCorrect: false },
        { text: 'instance', isCorrect: false },
        { text: 'make', isCorrect: false },
      ]
    },
    {
      text: 'What is an object in OOP?',
      difficulty: 'EASY', topicId: classesObjects.id, marks: 2,
      options: [
        { text: 'An instance of a class', isCorrect: true },
        { text: 'A function definition', isCorrect: false },
        { text: 'A data type', isCorrect: false },
        { text: 'A loop construct', isCorrect: false },
      ]
    },
    {
      text: 'Which of the following is a member of a class?',
      difficulty: 'EASY', topicId: classesObjects.id, marks: 2,
      options: [
        { text: 'Both attributes and methods', isCorrect: true },
        { text: 'Only attributes', isCorrect: false },
        { text: 'Only methods', isCorrect: false },
        { text: 'Neither attributes nor methods', isCorrect: false },
      ]
    },
    {
      text: 'In C++, what access modifier makes class members accessible from outside the class?',
      difficulty: 'EASY', topicId: classesObjects.id, marks: 2,
      options: [
        { text: 'public', isCorrect: true },
        { text: 'private', isCorrect: false },
        { text: 'protected', isCorrect: false },
        { text: 'internal', isCorrect: false },
      ]
    },

    // SQL Queries — 5 questions (MEDIUM)
    {
      text: 'Which SQL clause is used to filter rows based on a condition?',
      difficulty: 'MEDIUM', topicId: sqlQueries.id, marks: 2,
      options: [
        { text: 'WHERE', isCorrect: true },
        { text: 'HAVING', isCorrect: false },
        { text: 'FILTER', isCorrect: false },
        { text: 'SELECT', isCorrect: false },
      ]
    },
    {
      text: 'What does SELECT DISTINCT do in SQL?',
      difficulty: 'MEDIUM', topicId: sqlQueries.id, marks: 2,
      options: [
        { text: 'Returns only unique values', isCorrect: true },
        { text: 'Selects all columns', isCorrect: false },
        { text: 'Removes the table', isCorrect: false },
        { text: 'Sorts results in ascending order', isCorrect: false },
      ]
    },
    {
      text: 'Which JOIN returns all rows from both tables, even if there is no match?',
      difficulty: 'MEDIUM', topicId: sqlQueries.id, marks: 2,
      options: [
        { text: 'FULL OUTER JOIN', isCorrect: true },
        { text: 'INNER JOIN', isCorrect: false },
        { text: 'LEFT JOIN', isCorrect: false },
        { text: 'CROSS JOIN', isCorrect: false },
      ]
    },
    {
      text: 'What is the correct SQL syntax to get the number of rows in a table called "students"?',
      difficulty: 'MEDIUM', topicId: sqlQueries.id, marks: 2,
      options: [
        { text: 'SELECT COUNT(*) FROM students;', isCorrect: true },
        { text: 'SELECT ROWS FROM students;', isCorrect: false },
        { text: 'COUNT students;', isCorrect: false },
        { text: 'SELECT LENGTH(students);', isCorrect: false },
      ]
    },
    {
      text: 'Which SQL aggregate function returns the highest value in a column?',
      difficulty: 'MEDIUM', topicId: sqlQueries.id, marks: 2,
      options: [
        { text: 'MAX()', isCorrect: true },
        { text: 'TOP()', isCorrect: false },
        { text: 'HIGHEST()', isCorrect: false },
        { text: 'UPPER()', isCorrect: false },
      ]
    },
  ]

  let qCreated = 0
  const createdQuestions: { id: string; topicId: string }[] = []

  for (const [index, q] of questions.entries()) {
    // Use a deterministic unique text to allow upsert-like behavior
    const existing = await prisma.question.findFirst({
      where: { text: q.text, topicId: q.topicId },
      select: { id: true, topicId: true }
    })

    let questionId: string
    if (existing) {
      questionId = existing.id
    } else {
      const created = await prisma.question.create({
        data: {
          topicId: q.topicId,
          teacherId: teacher.id,
          text: q.text,
          type: 'MCQ',
          difficulty: q.difficulty,
          marks: q.marks,
          source: 'DATABASE',
          isApproved: true,
          options: {
            create: q.options.map((opt, seq) => ({
              optionText: opt.text,
              isCorrect: opt.isCorrect,
              sequence: seq + 1,
            }))
          }
        }
      })
      questionId = created.id
      qCreated++
    }
    createdQuestions.push({ id: questionId, topicId: q.topicId })
    process.stdout.write(`\r  Questions created: ${index + 1}/${questions.length}`)
  }
  console.log(`\n✓ Seeded ${qCreated} new MCQ questions (${questions.length - qCreated} already existed)`)

  // ── SHORT_ANSWER questions for Arrays ─────────────────────────────────────
  const shortAnswerQuestions = [
    { text: 'Explain the difference between arrays and linked lists.', topicId: arrays.id, marks: 5 },
    { text: 'What is the time complexity of binary search on a sorted array?', topicId: arrays.id, marks: 5 },
    { text: 'Define a two-dimensional array and give an example.', topicId: arrays.id, marks: 5 },
    { text: 'What are the advantages of using arrays over individual variables?', topicId: arrays.id, marks: 5 },
    { text: 'Explain array traversal with an example.', topicId: arrays.id, marks: 5 },
  ]

  let shortCreated = 0
  for (const q of shortAnswerQuestions) {
    const existing = await prisma.question.findFirst({ where: { text: q.text, topicId: q.topicId } })
    if (!existing) {
      await prisma.question.create({
        data: {
          topicId: q.topicId, teacherId: teacher.id, text: q.text,
          type: 'SHORT_ANSWER', difficulty: 'MEDIUM', marks: q.marks,
          source: 'DATABASE', isApproved: true,
        }
      })
      shortCreated++
    }
  }
  console.log(`✓ Seeded ${shortCreated} new SHORT_ANSWER questions`)

  // ── LONG_ANSWER questions for Arrays ──────────────────────────────────────
  const longAnswerQuestions = [
    { text: 'Explain array operations (insertion, deletion, traversal) with examples and time complexity.', topicId: arrays.id, marks: 10 },
    { text: 'Compare and contrast static and dynamic arrays. When would you use each?', topicId: arrays.id, marks: 10 },
    { text: 'Write an algorithm to find the second largest element in an array. Explain step by step.', topicId: arrays.id, marks: 10 },
  ]

  let longCreated = 0
  for (const q of longAnswerQuestions) {
    const existing = await prisma.question.findFirst({ where: { text: q.text, topicId: q.topicId } })
    if (!existing) {
      await prisma.question.create({
        data: {
          topicId: q.topicId, teacherId: teacher.id, text: q.text,
          type: 'LONG_ANSWER', difficulty: 'MEDIUM', marks: q.marks,
          source: 'DATABASE', isApproved: true,
        }
      })
      longCreated++
    }
  }
  console.log(`✓ Seeded ${longCreated} new LONG_ANSWER questions`)

  // ── SHORT_ANSWER + LONG_ANSWER for remaining topics ───────────────────────
  const extraShortLong: { text: string; topicId: string; marks: number; type: 'SHORT_ANSWER' | 'LONG_ANSWER' }[] = [
    // Linked Lists — SHORT
    { text: 'What is a singly linked list? How does it differ from an array?', topicId: linkedLists.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Explain the concept of a node in a linked list.', topicId: linkedLists.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is the time complexity of inserting at the head of a linked list?', topicId: linkedLists.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'How do you detect a cycle in a linked list?', topicId: linkedLists.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is a doubly linked list and what are its advantages?', topicId: linkedLists.id, marks: 5, type: 'SHORT_ANSWER' },
    // Linked Lists — LONG
    { text: 'Explain insertion, deletion, and traversal operations on a singly linked list with algorithms and time complexity.', topicId: linkedLists.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Compare singly, doubly, and circular linked lists. When would you use each?', topicId: linkedLists.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Write an algorithm to reverse a linked list. Explain each step with an example.', topicId: linkedLists.id, marks: 10, type: 'LONG_ANSWER' },
    // Trees — SHORT
    { text: 'Define a binary tree and state its properties.', topicId: trees.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is the difference between a binary tree and a binary search tree?', topicId: trees.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Explain in-order traversal of a binary tree.', topicId: trees.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is the height of a tree and how is it calculated?', topicId: trees.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is a balanced binary tree? Give an example.', topicId: trees.id, marks: 5, type: 'SHORT_ANSWER' },
    // Trees — LONG
    { text: 'Explain the three tree traversal methods (in-order, pre-order, post-order) with examples and use cases.', topicId: trees.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Describe AVL trees. How do rotations maintain balance? Explain with diagrams.', topicId: trees.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Compare binary search trees and heaps. Describe insertion and deletion in a BST with time complexity.', topicId: trees.id, marks: 10, type: 'LONG_ANSWER' },
    // Classes and Objects — SHORT
    { text: 'What is a class? How is it different from an object?', topicId: classesObjects.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Define instance variables and class variables with examples.', topicId: classesObjects.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is a constructor and when is it called?', topicId: classesObjects.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Explain the concept of member functions in a class.', topicId: classesObjects.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What does the keyword "this" refer to inside a class method?', topicId: classesObjects.id, marks: 5, type: 'SHORT_ANSWER' },
    // Classes and Objects — LONG
    { text: 'Explain the concept of classes and objects in OOP. Illustrate with a real-world example including attributes and methods.', topicId: classesObjects.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Discuss access specifiers (public, private, protected) and their role in class design with examples.', topicId: classesObjects.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Design a class hierarchy for a university system. Identify classes, attributes, and relationships.', topicId: classesObjects.id, marks: 10, type: 'LONG_ANSWER' },
    // Inheritance and Polymorphism — SHORT
    { text: 'Define inheritance and explain its types in OOP.', topicId: inheritancePolymorphism.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is method overriding? Give a brief example.', topicId: inheritancePolymorphism.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Explain the difference between compile-time and run-time polymorphism.', topicId: inheritancePolymorphism.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is a virtual function and why is it used?', topicId: inheritancePolymorphism.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is the diamond problem in multiple inheritance?', topicId: inheritancePolymorphism.id, marks: 5, type: 'SHORT_ANSWER' },
    // Inheritance and Polymorphism — LONG
    { text: 'Explain single, multiple, and multilevel inheritance with examples and discuss advantages and pitfalls.', topicId: inheritancePolymorphism.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Discuss polymorphism in OOP. Compare method overloading and overriding with detailed examples.', topicId: inheritancePolymorphism.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Explain abstract classes and interfaces. When would you prefer one over the other?', topicId: inheritancePolymorphism.id, marks: 10, type: 'LONG_ANSWER' },
    // Encapsulation and Abstraction — SHORT
    { text: 'Define encapsulation and explain why it is important in OOP.', topicId: encapsulationAbstraction.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What is data hiding and how does encapsulation achieve it?', topicId: encapsulationAbstraction.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Explain the difference between abstraction and encapsulation.', topicId: encapsulationAbstraction.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'What are getter and setter methods? Why are they used?', topicId: encapsulationAbstraction.id, marks: 5, type: 'SHORT_ANSWER' },
    { text: 'Give a real-world example that illustrates abstraction.', topicId: encapsulationAbstraction.id, marks: 5, type: 'SHORT_ANSWER' },
    // Encapsulation and Abstraction — LONG
    { text: 'Explain encapsulation in OOP with a practical example. How does it improve code maintainability?', topicId: encapsulationAbstraction.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'Discuss abstraction as an OOP principle. How do abstract classes and interfaces support abstraction?', topicId: encapsulationAbstraction.id, marks: 10, type: 'LONG_ANSWER' },
    { text: 'How do encapsulation and abstraction together contribute to software design quality? Provide examples.', topicId: encapsulationAbstraction.id, marks: 10, type: 'LONG_ANSWER' },
  ]

  // All topic variables already declared above; use them directly
  if (constructorsDestructors) {
    extraShortLong.push(
      { text: 'What is a constructor? How does it differ from a regular method?', topicId: constructorsDestructors.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a destructor? When is it called?', topicId: constructorsDestructors.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain default and parameterized constructors with examples.', topicId: constructorsDestructors.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a copy constructor? When is it needed?', topicId: constructorsDestructors.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What happens if you do not define a destructor in C++?', topicId: constructorsDestructors.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain all types of constructors (default, parameterized, copy) with code examples and use cases.', topicId: constructorsDestructors.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss constructors and destructors in the context of memory management. What problems arise without proper destructors?', topicId: constructorsDestructors.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Explain constructor overloading. How does it increase flexibility in object creation?', topicId: constructorsDestructors.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (operatorOverloading) {
    extraShortLong.push(
      { text: 'What is operator overloading in C++? Give a simple example.', topicId: operatorOverloading.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Which operators cannot be overloaded in C++?', topicId: operatorOverloading.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain how the + operator can be overloaded for a complex number class.', topicId: operatorOverloading.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is the difference between unary and binary operator overloading?', topicId: operatorOverloading.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Can the assignment operator (=) be overloaded? Explain briefly.', topicId: operatorOverloading.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain operator overloading in C++ with at least two examples. Discuss rules and restrictions.', topicId: operatorOverloading.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Implement a Matrix class in C++ with overloaded + and * operators. Explain each step.', topicId: operatorOverloading.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss friend functions in the context of operator overloading. When are they necessary?', topicId: operatorOverloading.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (erDiagrams) {
    extraShortLong.push(
      { text: 'What is an ER diagram? Name its main components.', topicId: erDiagrams.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Differentiate between a strong entity and a weak entity.', topicId: erDiagrams.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a relationship set in an ER diagram?', topicId: erDiagrams.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain cardinality ratios in ER diagrams with examples.', topicId: erDiagrams.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What are participation constraints in ER modeling?', topicId: erDiagrams.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Design an ER diagram for a library management system. Identify all entities, attributes, and relationships.', topicId: erDiagrams.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Explain the process of converting an ER diagram to relational tables. Illustrate with an example.', topicId: erDiagrams.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss extended ER features including generalization, specialization, and aggregation with examples.', topicId: erDiagrams.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (normalization) {
    extraShortLong.push(
      { text: 'What is normalization in databases? Why is it important?', topicId: normalization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Define functional dependency with an example.', topicId: normalization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is first normal form (1NF)? State its conditions.', topicId: normalization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the concept of a primary key in the context of normalization.', topicId: normalization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What anomalies does normalization help to avoid?', topicId: normalization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain 1NF, 2NF, and 3NF with examples showing how each step removes anomalies.', topicId: normalization.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss BCNF and when it is preferred over 3NF. Provide an example where 3NF is not sufficient.', topicId: normalization.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Explain denormalization. When and why would you denormalize a database?', topicId: normalization.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (sqlQueries) {
    extraShortLong.push(
      { text: 'What is the difference between WHERE and HAVING clauses in SQL?', topicId: sqlQueries.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the purpose of the GROUP BY clause in SQL.', topicId: sqlQueries.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a subquery? Give a simple example.', topicId: sqlQueries.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the difference between INNER JOIN and LEFT JOIN.', topicId: sqlQueries.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What are aggregate functions in SQL? List three examples.', topicId: sqlQueries.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Write SQL queries to create a Students table, insert five records, and retrieve students with GPA above 3.5. Explain each statement.', topicId: sqlQueries.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Explain different types of JOINs in SQL (INNER, LEFT, RIGHT, FULL OUTER) with examples and result sets.', topicId: sqlQueries.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss correlated subqueries vs nested subqueries. When would you use each? Provide examples.', topicId: sqlQueries.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (transactionsAcid) {
    extraShortLong.push(
      { text: 'What is a database transaction? Give a real-world example.', topicId: transactionsAcid.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What does ACID stand for in database systems?', topicId: transactionsAcid.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the atomicity property of transactions.', topicId: transactionsAcid.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a dirty read? How does isolation prevent it?', topicId: transactionsAcid.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is the difference between COMMIT and ROLLBACK?', topicId: transactionsAcid.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the four ACID properties of database transactions with real-world examples for each.', topicId: transactionsAcid.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss concurrency control in databases. Explain problems like dirty reads, phantom reads, and non-repeatable reads.', topicId: transactionsAcid.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Compare optimistic and pessimistic concurrency control. When is each approach appropriate?', topicId: transactionsAcid.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }
  if (indexingOptimization) {
    extraShortLong.push(
      { text: 'What is a database index and why is it used?', topicId: indexingOptimization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain the difference between clustered and non-clustered indexes.', topicId: indexingOptimization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is query optimization in a DBMS?', topicId: indexingOptimization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is the cost of over-indexing a database table?', topicId: indexingOptimization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'What is a B-tree index? How does it speed up searches?', topicId: indexingOptimization.id, marks: 5, type: 'SHORT_ANSWER' },
      { text: 'Explain different types of indexes (single-column, composite, unique, full-text) with use cases and trade-offs.', topicId: indexingOptimization.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Discuss query optimization techniques in SQL. How does the query planner decide the execution plan?', topicId: indexingOptimization.id, marks: 10, type: 'LONG_ANSWER' },
      { text: 'Explain B-tree and hash indexing strategies. Compare their performance characteristics for different query types.', topicId: indexingOptimization.id, marks: 10, type: 'LONG_ANSWER' },
    )
  }

  let extraCreated = 0
  for (const q of extraShortLong) {
    const existing = await prisma.question.findFirst({ where: { text: q.text, topicId: q.topicId } })
    if (!existing) {
      await prisma.question.create({
        data: {
          topicId: q.topicId, teacherId: teacher.id, text: q.text,
          type: q.type, difficulty: 'MEDIUM', marks: q.marks,
          source: 'DATABASE', isApproved: true,
        }
      })
      extraCreated++
    }
  }
  console.log(`✓ Seeded ${extraCreated} extra SHORT/LONG questions for remaining topics`)

  // ── Sample Published Paper ────────────────────────────────────────────────

  const existingPaper = await prisma.questionPaper.findFirst({
    where: { title: 'CS Sample Mid Term' }
  })

  if (!existingPaper) {
    // Pick 10 questions from Arrays + Linked Lists topics
    const paperQuestions = createdQuestions
      .filter((q) => q.topicId === arrays.id || q.topicId === linkedLists.id)
      .slice(0, 10)

    if (paperQuestions.length >= 2) {
      const paper = await prisma.questionPaper.create({
        data: {
          title: 'CS Sample Mid Term',
          createdBy: teacher.id,
          totalMarks: 20,
          durationMinutes: 60,
          totalQuestions: paperQuestions.length,
          mixDbPercentage: 100,
          mixAiPercentage: 0,
          mixPastPaperPercentage: 0,
          isPublished: true,
          items: {
            create: paperQuestions.map((q, i) => ({
              questionId: q.id,
              sequenceNumber: i + 1,
              marks: 2,
            }))
          }
        }
      })
      console.log('✓ Created sample paper:', paper.title, `(${paperQuestions.length} questions, published)`)
    } else {
      console.log('⚠ Not enough DS questions to create sample paper')
    }
  } else {
    console.log('✓ Sample paper already exists:', existingPaper.title)
  }

  console.log('\n✅ Database seeding completed successfully!')
  console.log('\nDemo credentials:')
  console.log('  Admin:   admin@smartprep.com   / Admin@1234')
  console.log('  Teacher: teacher@smartprep.com / Teacher@1234')
  console.log('  Student: student@smartprep.com / Student@1234')
}

main()
  .then(async () => { await prisma.$disconnect() })
  .catch(async (e) => { console.error('Seeding error:', e); await prisma.$disconnect(); process.exit(1) })
