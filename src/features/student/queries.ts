import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  classStudents,
  classSubjects,
  posts,
  submissions,
  users,
} from "@/db/schema";
import { activeClassIds } from "@/lib/active-year";
import { isValidUuid } from "@/lib/access";
import type {
  StudentAssignmentDetail,
  StudentAssignmentStatus,
  StudentClassOverview,
  StudentSubjectCardItem,
  StudentSubjectDetail,
  StudentTaskSummary,
} from "./types";

function resolveAssignmentStatus(
  submission: { score: number | null } | undefined,
): StudentAssignmentStatus {
  if (!submission) {
    return "pending";
  }

  if (submission.score !== null) {
    return "graded";
  }

  return "submitted";
}

export async function getStudentClassOverview(
  studentId: string,
): Promise<StudentClassOverview | null> {
  const studentRecord = await db.query.users.findFirst({
    where: eq(users.id, studentId),
  });

  if (!studentRecord) {
    return null;
  }

  const enrollment = await db.query.classStudents.findFirst({
    where: and(
      eq(classStudents.studentId, studentId),
      inArray(classStudents.classId, activeClassIds()),
    ),
    with: {
      schoolClass: {
        with: {
          academicYear: true,
          homeroomTeacher: true,
          classSubjects: {
            with: {
              subject: true,
              teacher: true,
              posts: true,
              assignments: true,
            },
          },
        },
      },
    },
  });

  if (!enrollment) {
    return null;
  }

  const schoolClass = enrollment.schoolClass;
  const allAssignmentIds = schoolClass.classSubjects.flatMap((pair) =>
    pair.assignments.map((assignment) => assignment.id),
  );

  const studentSubmissions =
    allAssignmentIds.length > 0
      ? await db.query.submissions.findMany({
          where: and(
            eq(submissions.studentId, studentId),
            inArray(submissions.assignmentId, allAssignmentIds),
          ),
        })
      : [];

  const submissionByAssignmentId = new Map(
    studentSubmissions.map((submission) => [
      submission.assignmentId,
      submission,
    ]),
  );

  const subjectItems: StudentSubjectCardItem[] = [];
  const upcomingTasks: StudentTaskSummary[] = [];

  for (const pair of schoolClass.classSubjects) {
    let pendingCount = 0;

    for (const assignment of pair.assignments) {
      const submission = submissionByAssignmentId.get(assignment.id);
      const status = resolveAssignmentStatus(submission);

      if (status === "pending") {
        pendingCount += 1;
        upcomingTasks.push({
          assignmentId: assignment.id,
          classSubjectId: pair.id,
          subjectName: pair.subject.name,
          subjectCode: pair.subject.code,
          title: assignment.title,
          dueAt: assignment.dueAt,
          maxScore: assignment.maxScore,
          status,
          score: submission?.score ?? null,
        });
      }
    }

    subjectItems.push({
      classSubjectId: pair.id,
      subjectName: pair.subject.name,
      subjectCode: pair.subject.code,
      teacherName: pair.teacher.fullName,
      pendingCount,
      materialCount: pair.posts.length,
    });
  }

  upcomingTasks.sort((firstTask, secondTask) => {
    const firstTime = firstTask.dueAt ? firstTask.dueAt.getTime() : Infinity;
    const secondTime = secondTask.dueAt ? secondTask.dueAt.getTime() : Infinity;

    return firstTime - secondTime;
  });

  return {
    studentName: studentRecord.fullName,
    studentUsername: studentRecord.username,
    academicYearName: schoolClass.academicYear.name,
    className: schoolClass.name,
    gradeLevel: schoolClass.gradeLevel,
    homeroomTeacherName: schoolClass.homeroomTeacher?.fullName ?? null,
    subjects: subjectItems,
    upcomingTasks,
  };
}

export async function getStudentAllTasks(
  studentId: string,
): Promise<StudentTaskSummary[]> {
  const enrollment = await db.query.classStudents.findFirst({
    where: and(
      eq(classStudents.studentId, studentId),
      inArray(classStudents.classId, activeClassIds()),
    ),
    with: {
      schoolClass: {
        with: {
          classSubjects: {
            with: {
              subject: true,
              assignments: {
                orderBy: [desc(assignments.createdAt)],
              },
            },
          },
        },
      },
    },
  });

  if (!enrollment) {
    return [];
  }

  const allAssignmentIds = enrollment.schoolClass.classSubjects.flatMap(
    (pair) => pair.assignments.map((assignment) => assignment.id),
  );

  const studentSubmissions =
    allAssignmentIds.length > 0
      ? await db.query.submissions.findMany({
          where: and(
            eq(submissions.studentId, studentId),
            inArray(submissions.assignmentId, allAssignmentIds),
          ),
        })
      : [];

  const submissionByAssignmentId = new Map(
    studentSubmissions.map((submission) => [
      submission.assignmentId,
      submission,
    ]),
  );

  const taskList: StudentTaskSummary[] = [];

  for (const pair of enrollment.schoolClass.classSubjects) {
    for (const assignment of pair.assignments) {
      const submission = submissionByAssignmentId.get(assignment.id);

      taskList.push({
        assignmentId: assignment.id,
        classSubjectId: pair.id,
        subjectName: pair.subject.name,
        subjectCode: pair.subject.code,
        title: assignment.title,
        dueAt: assignment.dueAt,
        maxScore: assignment.maxScore,
        status: resolveAssignmentStatus(submission),
        score: submission?.score ?? null,
      });
    }
  }

  return taskList;
}

export async function getStudentSubjectDetail(
  studentId: string,
  classSubjectId: string,
): Promise<StudentSubjectDetail | null> {
  if (!isValidUuid(studentId) || !isValidUuid(classSubjectId)) {
    return null;
  }

  const pair = await db.query.classSubjects.findFirst({
    where: eq(classSubjects.id, classSubjectId),
    with: {
      schoolClass: true,
      subject: true,
      teacher: true,
      posts: {
        orderBy: [desc(posts.createdAt)],
        with: {
          author: true,
          attachments: true,
        },
      },
      assignments: {
        orderBy: [desc(assignments.createdAt)],
      },
    },
  });

  if (!pair) {
    return null;
  }

  // Enforce enrollment check so students cannot open subjects from another class.
  const enrollment = await db.query.classStudents.findFirst({
    where: and(
      eq(classStudents.studentId, studentId),
      eq(classStudents.classId, pair.classId),
    ),
  });

  if (!enrollment) {
    return null;
  }

  const assignmentIds = pair.assignments.map((assignment) => assignment.id);
  const studentSubmissions =
    assignmentIds.length > 0
      ? await db.query.submissions.findMany({
          where: and(
            eq(submissions.studentId, studentId),
            inArray(submissions.assignmentId, assignmentIds),
          ),
        })
      : [];

  const submissionByAssignmentId = new Map(
    studentSubmissions.map((submission) => [
      submission.assignmentId,
      submission,
    ]),
  );

  return {
    classSubjectId: pair.id,
    className: pair.schoolClass.name,
    subjectName: pair.subject.name,
    subjectCode: pair.subject.code,
    teacherName: pair.teacher.fullName,
    posts: pair.posts.map((postRecord) => ({
      id: postRecord.id,
      type: postRecord.type,
      title: postRecord.title,
      content: postRecord.content,
      videoUrl: postRecord.videoUrl,
      attachments: postRecord.attachments.map((fileRecord) => ({
        id: fileRecord.id,
        fileName: fileRecord.fileName,
        mimeType: fileRecord.mimeType,
        fileSize: fileRecord.fileSize,
      })),
      authorName: postRecord.author.fullName,
      createdAt: postRecord.createdAt,
    })),
    assignments: pair.assignments.map((assignment) => {
      const submission = submissionByAssignmentId.get(assignment.id);

      return {
        assignmentId: assignment.id,
        classSubjectId: pair.id,
        subjectName: pair.subject.name,
        subjectCode: pair.subject.code,
        title: assignment.title,
        dueAt: assignment.dueAt,
        maxScore: assignment.maxScore,
        status: resolveAssignmentStatus(submission),
        score: submission?.score ?? null,
      };
    }),
  };
}

export async function getStudentAssignmentDetail(
  studentId: string,
  assignmentId: string,
): Promise<StudentAssignmentDetail | null> {
  if (!isValidUuid(studentId) || !isValidUuid(assignmentId)) {
    return null;
  }

  const assignmentRecord = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
    with: {
      classSubject: {
        with: {
          schoolClass: true,
          subject: true,
          teacher: true,
        },
      },
      attachments: true,
    },
  });

  if (!assignmentRecord) {
    return null;
  }

  const enrollment = await db.query.classStudents.findFirst({
    where: and(
      eq(classStudents.studentId, studentId),
      eq(classStudents.classId, assignmentRecord.classSubject.classId),
    ),
  });

  if (!enrollment) {
    return null;
  }

  const submission = await db.query.submissions.findFirst({
    where: and(
      eq(submissions.assignmentId, assignmentId),
      eq(submissions.studentId, studentId),
    ),
    with: {
      attachments: true,
    },
  });

  return {
    assignmentId: assignmentRecord.id,
    classSubjectId: assignmentRecord.classSubject.id,
    className: assignmentRecord.classSubject.schoolClass.name,
    subjectName: assignmentRecord.classSubject.subject.name,
    subjectCode: assignmentRecord.classSubject.subject.code,
    teacherName: assignmentRecord.classSubject.teacher.fullName,
    title: assignmentRecord.title,
    description: assignmentRecord.description,
    videoUrl: assignmentRecord.videoUrl,
    assignmentAttachments: assignmentRecord.attachments.map((fileRecord) => ({
      id: fileRecord.id,
      fileName: fileRecord.fileName,
      mimeType: fileRecord.mimeType,
      fileSize: fileRecord.fileSize,
    })),
    dueAt: assignmentRecord.dueAt,
    maxScore: assignmentRecord.maxScore,
    status: resolveAssignmentStatus(submission),
    answerText: submission?.answerText ?? null,
    attachments: (submission?.attachments ?? []).map((fileRecord) => ({
      id: fileRecord.id,
      fileName: fileRecord.fileName,
      mimeType: fileRecord.mimeType,
      fileSize: fileRecord.fileSize,
    })),
    submittedAt: submission?.submittedAt ?? null,
    score: submission?.score ?? null,
    feedback: submission?.feedback ?? null,
  };
}
