import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { hashPassword } from "../lib/password";
import { assertLocalDatabase } from "./demo-guard";
import { db, postgresPool } from "./index";
import {
  academicYears,
  assignments,
  attachments,
  attendanceRecords,
  attendanceSessions,
  classComments,
  classes,
  classStudents,
  classSubjects,
  examQuestions,
  exams,
  posts,
  scheduleSlots,
  schoolAnnouncements,
  subjects,
  submissions,
  users,
} from "./schema";

async function upsertUser(input: {
  username: string;
  password: string;
  fullName: string;
  role: "admin" | "teacher" | "student";
  isCounselor?: boolean;
}) {
  const existing = await db.query.users.findFirst({
    where: eq(users.username, input.username),
  });

  if (existing) {
    const nextIsCounselor = input.isCounselor ?? existing.isCounselor;
    if (
      existing.fullName !== input.fullName ||
      existing.isCounselor !== nextIsCounselor
    ) {
      const [updated] = await db
        .update(users)
        .set({
          fullName: input.fullName,
          isCounselor: nextIsCounselor,
        })
        .where(eq(users.id, existing.id))
        .returning();

      return updated;
    }

    return existing;
  }

  const [created] = await db
    .insert(users)
    .values({
      username: input.username,
      passwordHash: hashPassword(input.password),
      fullName: input.fullName,
      role: input.role,
      isCounselor: input.isCounselor ?? false,
    })
    .returning();

  return created;
}

async function seed() {
  assertLocalDatabase(process.env.DATABASE_URL);

  console.log("Seeding First Bell database...");

  const adminUser = await upsertUser({
    username: "admin",
    password: "admin123",
    fullName: "School Administrator",
    role: "admin",
  });

  const teacherHendra = await upsertUser({
    username: "guru.hendra",
    password: "teacher123",
    fullName: "Mr. Hendra Wijaya",
    role: "teacher",
  });

  const teacherSari = await upsertUser({
    username: "guru.sari",
    password: "teacher123",
    fullName: "Ms. Sari Lestari",
    role: "teacher",
  });

  const teacherDiana = await upsertUser({
    username: "guru.diana",
    password: "teacher123",
    fullName: "Ms. Diana Putri",
    role: "teacher",
  });

  const teacherAgus = await upsertUser({
    username: "guru.agus",
    password: "teacher123",
    fullName: "Mr. Agus Santoso",
    role: "teacher",
  });

  const counselorRina = await upsertUser({
    username: "guru.bk",
    password: "teacher123",
    fullName: "Ms. Rina Kartika",
    role: "teacher",
    isCounselor: true,
  });

  const studentBima = await upsertUser({
    username: "260714",
    password: "student123",
    fullName: "Bima Pratama",
    role: "student",
  });

  const studentAlya = await upsertUser({
    username: "260701",
    password: "student123",
    fullName: "Alya Rahmawati",
    role: "student",
  });

  const studentDimas = await upsertUser({
    username: "260702",
    password: "student123",
    fullName: "Dimas Saputra",
    role: "student",
  });

  const studentNadia = await upsertUser({
    username: "260703",
    password: "student123",
    fullName: "Nadia Kusuma",
    role: "student",
  });

  let activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.name, "2026/2027 - Semester 1"),
  });

  if (!activeYear) {
    const [createdYear] = await db
      .insert(academicYears)
      .values({
        name: "2026/2027 - Semester 1",
        isActive: true,
      })
      .returning();
    activeYear = createdYear;
  }

  async function ensureClass(input: {
    name: string;
    gradeLevel: number;
    homeroomTeacherId: string;
  }) {
    const existingClass = await db.query.classes.findFirst({
      where: and(
        eq(classes.academicYearId, activeYear!.id),
        eq(classes.name, input.name),
      ),
    });

    if (existingClass) {
      return existingClass;
    }

    const [createdClass] = await db
      .insert(classes)
      .values({
        academicYearId: activeYear!.id,
        name: input.name,
        gradeLevel: input.gradeLevel,
        homeroomTeacherId: input.homeroomTeacherId,
      })
      .returning();

    return createdClass;
  }

  const class7A = await ensureClass({
    name: "7A",
    gradeLevel: 7,
    homeroomTeacherId: teacherSari.id,
  });

  const class7B = await ensureClass({
    name: "7B",
    gradeLevel: 7,
    homeroomTeacherId: teacherHendra.id,
  });

  const class7C = await ensureClass({
    name: "7C",
    gradeLevel: 7,
    homeroomTeacherId: teacherDiana.id,
  });

  async function ensureSubject(name: string, code: string) {
    const existingSubject = await db.query.subjects.findFirst({
      where: eq(subjects.code, code),
    });

    if (existingSubject) {
      return existingSubject;
    }

    const [createdSubject] = await db
      .insert(subjects)
      .values({ name, code })
      .returning();

    return createdSubject;
  }

  const mathSubject = await ensureSubject("Mathematics", "MATH");
  const scienceSubject = await ensureSubject("Natural Science (IPA)", "IPA");
  const englishSubject = await ensureSubject("English", "ENG");
  const indonesianSubject = await ensureSubject("Indonesian Language", "IND");

  const enrollments = [
    { classId: class7A.id, studentId: studentBima.id },
    { classId: class7A.id, studentId: studentAlya.id },
    { classId: class7A.id, studentId: studentDimas.id },
    { classId: class7B.id, studentId: studentNadia.id },
  ];

  for (const enrollment of enrollments) {
    await db.insert(classStudents).values(enrollment).onConflictDoNothing();
  }

  async function ensureClassSubject(
    classId: string,
    subjectId: string,
    teacherId: string,
  ) {
    const existingPair = await db.query.classSubjects.findFirst({
      where: and(
        eq(classSubjects.classId, classId),
        eq(classSubjects.subjectId, subjectId),
      ),
    });

    if (existingPair) {
      return existingPair;
    }

    const [createdPair] = await db
      .insert(classSubjects)
      .values({ classId, subjectId, teacherId })
      .returning();

    return createdPair;
  }

  const math7A = await ensureClassSubject(
    class7A.id,
    mathSubject.id,
    teacherHendra.id,
  );
  const science7A = await ensureClassSubject(
    class7A.id,
    scienceSubject.id,
    teacherSari.id,
  );
  const english7A = await ensureClassSubject(
    class7A.id,
    englishSubject.id,
    teacherDiana.id,
  );
  const indonesian7A = await ensureClassSubject(
    class7A.id,
    indonesianSubject.id,
    teacherAgus.id,
  );

  const math7B = await ensureClassSubject(
    class7B.id,
    mathSubject.id,
    teacherHendra.id,
  );
  const science7B = await ensureClassSubject(
    class7B.id,
    scienceSubject.id,
    teacherSari.id,
  );
  const english7B = await ensureClassSubject(
    class7B.id,
    englishSubject.id,
    teacherDiana.id,
  );
  const indonesian7B = await ensureClassSubject(
    class7B.id,
    indonesianSubject.id,
    teacherAgus.id,
  );

  const math7C = await ensureClassSubject(
    class7C.id,
    mathSubject.id,
    teacherHendra.id,
  );

  const existingPosts = await db.query.posts.findMany({
    where: eq(posts.classSubjectId, math7A.id),
    with: {
      attachments: true,
    },
  });

  const sampleVideoUrl = "https://www.youtube.com/watch?v=9DxrF6Ttws4";

  if (existingPosts.length === 0) {
    const [, materialPost] = await db
      .insert(posts)
      .values([
        {
          classSubjectId: math7A.id,
          authorId: teacherHendra.id,
          type: "announcement",
          title: "Welcome to Grade 7 Mathematics",
          content:
            "Please bring a grid notebook to every class session and check this page each week for worksheets.",
        },
        {
          classSubjectId: math7A.id,
          authorId: teacherHendra.id,
          type: "material",
          title: "Chapter 3 Notes: One-Variable Linear Equations",
          content:
            "Review the balance method steps and watch the short walkthrough video before attempting this week's practice worksheet.",
          videoUrl: sampleVideoUrl,
        },
      ])
      .returning();

    await db.insert(attachments).values({
      postId: materialPost.id,
      fileName: "Chapter3_Linear_Equations_Notes.pdf",
      storageKey: "seed/chapter3-linear-equations-notes.pdf",
      mimeType: "application/pdf",
      fileSize: 428190,
      uploadedBy: teacherHendra.id,
    });
  } else {
    const chapterThreePost = existingPosts.find(
      (postRecord) => postRecord.type === "material",
    );

    if (chapterThreePost && !chapterThreePost.videoUrl) {
      await db
        .update(posts)
        .set({ videoUrl: sampleVideoUrl })
        .where(eq(posts.id, chapterThreePost.id));
    }

    if (chapterThreePost && chapterThreePost.attachments.length === 0) {
      await db.insert(attachments).values({
        postId: chapterThreePost.id,
        fileName: "Chapter3_Linear_Equations_Notes.pdf",
        storageKey: "seed/chapter3-linear-equations-notes.pdf",
        mimeType: "application/pdf",
        fileSize: 428190,
        uploadedBy: teacherHendra.id,
      });
    }
  }

  const existingAssignments = await db.query.assignments.findMany({
    where: eq(assignments.classSubjectId, math7A.id),
  });

  if (existingAssignments.length === 0) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const threeDaysLater = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const lastWeek = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

    const [linearWorksheet] = await db
      .insert(assignments)
      .values({
        classSubjectId: math7A.id,
        authorId: teacherHendra.id,
        title: "Linear Equations Worksheet",
        description:
          "Solve questions 1 to 10 in your notebook, take a clear photo, and upload your work before tomorrow night.",
        dueAt: tomorrow,
        maxScore: 100,
      })
      .returning();

    const [integerQuiz] = await db
      .insert(assignments)
      .values({
        classSubjectId: math7A.id,
        authorId: teacherHendra.id,
        title: "Integer Operations Quiz",
        description:
          "Complete the 12 practice problems covering negative integer addition, subtraction, and multiplication.",
        dueAt: lastWeek,
        maxScore: 100,
      })
      .returning();

    await db.insert(assignments).values({
      classSubjectId: science7A.id,
      authorId: teacherSari.id,
      title: "Lab Note: Plant Cell Observation",
      description:
        "Summarize the organelles you observed under the microscope and attach a photo of your labeled diagram.",
      dueAt: threeDaysLater,
      maxScore: 100,
    });

    await db
      .insert(submissions)
      .values([
        {
          assignmentId: linearWorksheet.id,
          studentId: studentAlya.id,
          answerText: "Completed questions 1 to 10 in my math notebook.",
          score: 88,
          feedback: "Neat work and accurate steps.",
          gradedAt: new Date(),
          gradedBy: teacherHendra.id,
        },
        {
          assignmentId: integerQuiz.id,
          studentId: studentBima.id,
          answerText: "Submitted all 12 quiz answers.",
          score: 92,
          feedback: "Clear working steps, Bima. Watch the minus sign on #8.",
          gradedAt: new Date(),
          gradedBy: teacherHendra.id,
        },
      ])
      .onConflictDoNothing();
  }

  const existingAnnouncements = await db.query.schoolAnnouncements.findMany();
  if (existingAnnouncements.length === 0) {
    await db.insert(schoolAnnouncements).values([
      {
        authorId: adminUser.id,
        audience: "all",
        title: "Mid-Term Exam Schedule (PTS)",
        content:
          "Mid-term exams begin next Monday at 07:30. Please arrive 15 minutes early in full uniform and bring your own stationery.",
        isPinned: true,
      },
      {
        authorId: adminUser.id,
        audience: "grade_7",
        title: "Grade 7 Library Textbook Pickup",
        content:
          "Grade 7 students can pick up semester 1 Mathematics and Science textbooks from the school library during break time today.",
        isPinned: false,
      },
      {
        authorId: adminUser.id,
        audience: "teachers",
        title: "Friday Teacher Coordination Meeting",
        content:
          "All subject teachers and homeroom teachers are invited to the teachers room this Friday at 13:30 to review mid-term exam readiness.",
        isPinned: false,
      },
    ]);
  }

  const existingScheduleSlots = await db.query.scheduleSlots.findMany();
  if (existingScheduleSlots.length === 0) {
    await db.insert(scheduleSlots).values([
      {
        classSubjectId: math7A.id,
        dayOfWeek: 1,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7A",
      },
      {
        classSubjectId: science7A.id,
        dayOfWeek: 1,
        startTime: "09:15",
        endTime: "10:45",
        room: "Science Lab",
      },
      {
        classSubjectId: science7B.id,
        dayOfWeek: 1,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7B",
      },
      {
        classSubjectId: math7B.id,
        dayOfWeek: 1,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7B",
      },
      {
        classSubjectId: math7C.id,
        dayOfWeek: 1,
        startTime: "11:00",
        endTime: "12:30",
        room: "Room 7C",
      },
      {
        classSubjectId: english7A.id,
        dayOfWeek: 2,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7A",
      },
      {
        classSubjectId: indonesian7A.id,
        dayOfWeek: 2,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7A",
      },
      {
        classSubjectId: indonesian7B.id,
        dayOfWeek: 2,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7B",
      },
      {
        classSubjectId: english7B.id,
        dayOfWeek: 2,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7B",
      },
      {
        classSubjectId: math7A.id,
        dayOfWeek: 3,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7A",
      },
      {
        classSubjectId: english7A.id,
        dayOfWeek: 3,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7A",
      },
      {
        classSubjectId: math7B.id,
        dayOfWeek: 3,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7B",
      },
      {
        classSubjectId: science7A.id,
        dayOfWeek: 4,
        startTime: "07:30",
        endTime: "09:00",
        room: "Science Lab",
      },
      {
        classSubjectId: indonesian7A.id,
        dayOfWeek: 4,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7A",
      },
      {
        classSubjectId: math7C.id,
        dayOfWeek: 4,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7C",
      },
      {
        classSubjectId: indonesian7A.id,
        dayOfWeek: 5,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7A",
      },
      {
        classSubjectId: math7A.id,
        dayOfWeek: 5,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7A",
      },
      {
        classSubjectId: english7B.id,
        dayOfWeek: 5,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7B",
      },
      {
        classSubjectId: math7A.id,
        dayOfWeek: 6,
        startTime: "07:30",
        endTime: "09:00",
        room: "Room 7A",
      },
      {
        classSubjectId: science7A.id,
        dayOfWeek: 6,
        startTime: "09:15",
        endTime: "10:45",
        room: "Science Lab",
      },
      {
        classSubjectId: math7B.id,
        dayOfWeek: 6,
        startTime: "09:15",
        endTime: "10:45",
        room: "Room 7B",
      },
      {
        classSubjectId: math7C.id,
        dayOfWeek: 6,
        startTime: "11:00",
        endTime: "12:30",
        room: "Room 7C",
      },
    ]);
  }

  const existingComments = await db.query.classComments.findMany();
  if (existingComments.length === 0) {
    const mathMaterialPost = await db.query.posts.findFirst({
      where: and(
        eq(posts.classSubjectId, math7A.id),
        eq(posts.type, "material"),
      ),
    });

    const mathWorksheet = await db.query.assignments.findFirst({
      where: and(
        eq(assignments.classSubjectId, math7A.id),
        eq(assignments.title, "Linear Equations Worksheet"),
      ),
    });

    if (mathMaterialPost) {
      await db.insert(classComments).values({
        postId: mathMaterialPost.id,
        authorId: studentAlya.id,
        content:
          "Sir, do we need to copy the worked examples from page 2 into our notebooks as well?",
      });
    }

    if (mathWorksheet) {
      await db.insert(classComments).values([
        {
          assignmentId: mathWorksheet.id,
          authorId: studentBima.id,
          content:
            "For question 7, should we leave the answer as a simplified fraction or a decimal?",
        },
        {
          assignmentId: mathWorksheet.id,
          authorId: teacherHendra.id,
          content:
            "A simplified fraction is preferred so I can check your steps cleanly.",
        },
      ]);
    }
  }

  const existingAttendance = await db.query.attendanceSessions.findMany();
  if (existingAttendance.length === 0) {
    const todayDate = new Date();
    const formatDateKey = (offsetDays: number) => {
      const shifted = new Date(
        todayDate.getTime() - offsetDays * 24 * 60 * 60 * 1000,
      );
      const year = shifted.getFullYear();
      const month = String(shifted.getMonth() + 1).padStart(2, "0");
      const day = String(shifted.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    const [mathSessionOne, mathSessionTwo, scienceSessionOne] = await db
      .insert(attendanceSessions)
      .values([
        {
          classSubjectId: math7A.id,
          sessionDate: formatDateKey(3),
          topicNote: "Chapter 3: Intro to one-variable linear equations",
          recordedBy: teacherHendra.id,
        },
        {
          classSubjectId: math7A.id,
          sessionDate: formatDateKey(1),
          topicNote: "Balance method worked examples and practice questions",
          recordedBy: teacherHendra.id,
        },
        {
          classSubjectId: science7A.id,
          sessionDate: formatDateKey(2),
          topicNote: "Microscope safety briefing and plant cell observation",
          recordedBy: teacherSari.id,
        },
      ])
      .returning();

    await db.insert(attendanceRecords).values([
      {
        sessionId: mathSessionOne.id,
        studentId: studentBima.id,
        status: "present",
      },
      {
        sessionId: mathSessionOne.id,
        studentId: studentAlya.id,
        status: "present",
      },
      {
        sessionId: mathSessionOne.id,
        studentId: studentDimas.id,
        status: "absent",
        note: "No notice from parent",
      },
      {
        sessionId: mathSessionTwo.id,
        studentId: studentBima.id,
        status: "sick",
        note: "Fever (parent message)",
      },
      {
        sessionId: mathSessionTwo.id,
        studentId: studentAlya.id,
        status: "present",
      },
      {
        sessionId: mathSessionTwo.id,
        studentId: studentDimas.id,
        status: "present",
      },
      {
        sessionId: scienceSessionOne.id,
        studentId: studentBima.id,
        status: "present",
      },
      {
        sessionId: scienceSessionOne.id,
        studentId: studentAlya.id,
        status: "present",
      },
      {
        sessionId: scienceSessionOne.id,
        studentId: studentDimas.id,
        status: "excused",
        note: "School sports competition",
      },
    ]);
  }

  const existingExams = await db.query.exams.findMany();
  if (existingExams.length === 0) {
    const [sampleExam] = await db
      .insert(exams)
      .values({
        classSubjectId: math7A.id,
        authorId: teacherHendra.id,
        title: "Chapter 3 Quiz: Linear Equations",
        description:
          "Answer all 3 multiple choice questions and 1 short explanation. Switching tabs or apps locks the exam immediately.",
        durationMinutes: 30,
        shuffleQuestions: true,
        showScoreImmediately: true,
        isPublished: true,
      })
      .returning();

    await db.insert(examQuestions).values([
      {
        examId: sampleExam.id,
        orderIndex: 0,
        type: "multiple_choice",
        prompt: "What value of x satisfies 2x + 5 = 15?",
        optionA: "x = 4",
        optionB: "x = 5",
        optionC: "x = 6",
        optionD: "x = 10",
        correctOption: "B",
        points: 25,
      },
      {
        examId: sampleExam.id,
        orderIndex: 1,
        type: "multiple_choice",
        prompt: "If 3x - 4 = 11, what is the value of x + 2?",
        optionA: "5",
        optionB: "6",
        optionC: "7",
        optionD: "9",
        correctOption: "C",
        points: 25,
      },
      {
        examId: sampleExam.id,
        orderIndex: 2,
        type: "multiple_choice",
        prompt: "Simplify the expression 4(x + 2) - 2x.",
        optionA: "2x + 8",
        optionB: "2x + 2",
        optionC: "6x + 8",
        optionD: "2x - 8",
        correctOption: "A",
        points: 25,
      },
      {
        examId: sampleExam.id,
        orderIndex: 3,
        type: "essay",
        prompt:
          "Explain the steps you use to solve 5x - 3 = 2x + 9 using the balance method.",
        points: 25,
      },
    ]);
  }

  console.log("Seed complete. Sample logins:");
  console.log(`  Admin:     ${adminUser.username} / admin123`);
  console.log(`  Teacher:   ${teacherHendra.username} / teacher123`);
  console.log(`  Guru BK:   ${counselorRina.username} / teacher123`);
  console.log(`  Student:   ${studentBima.username} / student123 (Class 7A)`);
}

seed()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await postgresPool.end();
  });
