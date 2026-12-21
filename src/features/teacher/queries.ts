import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  assignments,
  classSubjects,
  posts,
  users,
} from "@/db/schema";
import { getAveragePercent } from "@/features/grading/average";
import { getStaffReportNavSummary } from "@/features/reports/queries";
import { activeClassIds } from "@/lib/active-year";
import { isValidUuid } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import type {
  TeacherAssignmentDetail,
  TeacherClassCardItem,
  TeacherClassDetail,
  TeacherDeskOverview,
  TeacherNavigation,
  TeacherSubmissionRow,
} from "./types";

export async function getTeacherNavigation(): Promise<TeacherNavigation | null> {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== "teacher") {
    return null;
  }

  const [taughtPairs, reportSummary] = await Promise.all([
    db.query.classSubjects.findMany({
      where: and(
        eq(classSubjects.teacherId, currentUser.id),
        inArray(classSubjects.classId, activeClassIds()),
      ),
      with: { schoolClass: true, subject: true },
    }),
    getStaffReportNavSummary(currentUser),
  ]);

  return {
    teacherName: currentUser.fullName,
    classes: taughtPairs
      .map((pair) => ({
        classSubjectId: pair.id,
        className: pair.schoolClass.name,
        subjectName: pair.subject.name,
      }))
      .sort((firstClass, secondClass) =>
        firstClass.className.localeCompare(secondClass.className),
      ),
    hasReports: currentUser.isCounselor || reportSummary.totalCount > 0,
    newReportCount: reportSummary.newCount,
  };
}

export async function getTeacherDeskOverview(
  teacherId: string,
): Promise<TeacherDeskOverview | null> {
  const teacherRecord = await db.query.users.findFirst({
    where: eq(users.id, teacherId),
  });

  if (!teacherRecord) {
    return null;
  }

  const activeYear = await db.query.academicYears.findFirst({
    where: eq(academicYears.isActive, true),
  });

  const taughtPairs = await db.query.classSubjects.findMany({
    where: and(
      eq(classSubjects.teacherId, teacherId),
      inArray(classSubjects.classId, activeClassIds()),
    ),
    with: {
      schoolClass: {
        with: {
          students: true,
        },
      },
      subject: true,
      assignments: {
        orderBy: [desc(assignments.createdAt)],
        with: {
          submissions: true,
        },
      },
    },
  });

  const assignedClasses: TeacherClassCardItem[] = taughtPairs.map((pair) => {
    let ungradedCount = 0;

    for (const assignment of pair.assignments) {
      for (const submission of assignment.submissions) {
        if (submission.score === null) {
          ungradedCount += 1;
        }
      }
    }

    return {
      classSubjectId: pair.id,
      className: pair.schoolClass.name,
      gradeLevel: pair.schoolClass.gradeLevel,
      subjectName: pair.subject.name,
      subjectCode: pair.subject.code,
      studentCount: pair.schoolClass.students.length,
      ungradedCount,
      latestAssignmentTitle: pair.assignments[0]?.title ?? null,
    };
  });

  return {
    teacherName: teacherRecord.fullName,
    teacherUsername: teacherRecord.username,
    academicYearName: activeYear?.name ?? "Active Term",
    assignedClasses,
  };
}

export async function getTeacherClassDetail(
  teacherId: string,
  classSubjectId: string,
): Promise<TeacherClassDetail | null> {
  if (!isValidUuid(teacherId) || !isValidUuid(classSubjectId)) {
    return null;
  }

  const pair = await db.query.classSubjects.findFirst({
    where: and(
      eq(classSubjects.id, classSubjectId),
      eq(classSubjects.teacherId, teacherId),
    ),
    with: {
      schoolClass: {
        with: {
          students: {
            with: {
              student: true,
            },
          },
        },
      },
      subject: true,
      posts: {
        orderBy: [desc(posts.createdAt)],
        with: {
          attachments: true,
        },
      },
      assignments: {
        orderBy: [desc(assignments.createdAt)],
        with: {
          submissions: true,
        },
      },
    },
  });

  if (!pair) {
    return null;
  }

  const totalStudents = pair.schoolClass.students.length;

  const sortedEnrollments = [...pair.schoolClass.students].sort(
    (firstEnrollment, secondEnrollment) =>
      firstEnrollment.student.fullName.localeCompare(
        secondEnrollment.student.fullName,
      ),
  );

  const submissionsByAssignment = new Map(
    pair.assignments.map((assignmentRecord) => [
      assignmentRecord.id,
      new Map(
        assignmentRecord.submissions.map((submissionRecord) => [
          submissionRecord.studentId,
          submissionRecord,
        ]),
      ),
    ]),
  );

  const gradebook = sortedEnrollments.map((enrollment) => {
    const cells: Record<
      string,
      {
        assignmentId: string;
        status: "missing" | "submitted" | "graded";
        score: number | null;
        maxScore: number;
      }
    > = {};

    let gradedCount = 0;
    let missingCount = 0;

    for (const assignmentRecord of pair.assignments) {
      const submissionMap = submissionsByAssignment.get(assignmentRecord.id);
      const submissionRecord = submissionMap?.get(enrollment.student.id);

      if (!submissionRecord) {
        missingCount += 1;
        cells[assignmentRecord.id] = {
          assignmentId: assignmentRecord.id,
          status: "missing",
          score: null,
          maxScore: assignmentRecord.maxScore,
        };
      } else if (submissionRecord.score !== null) {
        gradedCount += 1;
        cells[assignmentRecord.id] = {
          assignmentId: assignmentRecord.id,
          status: "graded",
          score: submissionRecord.score,
          maxScore: assignmentRecord.maxScore,
        };
      } else {
        cells[assignmentRecord.id] = {
          assignmentId: assignmentRecord.id,
          status: "submitted",
          score: null,
          maxScore: assignmentRecord.maxScore,
        };
      }
    }

    return {
      studentId: enrollment.student.id,
      username: enrollment.student.username,
      fullName: enrollment.student.fullName,
      cells,
      gradedCount,
      missingCount,
      averageScore: getAveragePercent(Object.values(cells)),
    };
  });

  return {
    classSubjectId: pair.id,
    className: pair.schoolClass.name,
    subjectName: pair.subject.name,
    subjectCode: pair.subject.code,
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
      createdAt: postRecord.createdAt,
    })),
    assignments: pair.assignments.map((assignment) => {
      const gradedCount = assignment.submissions.filter(
        (submission) => submission.score !== null,
      ).length;

      return {
        assignmentId: assignment.id,
        title: assignment.title,
        dueAt: assignment.dueAt,
        maxScore: assignment.maxScore,
        submittedCount: assignment.submissions.length,
        gradedCount,
        totalStudents,
      };
    }),
    roster: sortedEnrollments.map((enrollment) => ({
      studentId: enrollment.student.id,
      username: enrollment.student.username,
      fullName: enrollment.student.fullName,
    })),
    gradebook,
  };
}

export async function getTeacherAssignmentDetail(
  teacherId: string,
  assignmentId: string,
): Promise<TeacherAssignmentDetail | null> {
  if (!isValidUuid(teacherId) || !isValidUuid(assignmentId)) {
    return null;
  }

  const assignmentRecord = await db.query.assignments.findFirst({
    where: eq(assignments.id, assignmentId),
    with: {
      classSubject: {
        with: {
          subject: true,
          schoolClass: {
            with: {
              students: {
                with: {
                  student: true,
                },
              },
            },
          },
        },
      },
      submissions: {
        with: {
          attachments: true,
        },
      },
      attachments: true,
    },
  });

  if (!assignmentRecord) {
    return null;
  }

  // Verify the teacher owns this class subject before returning student submissions.
  if (assignmentRecord.classSubject.teacherId !== teacherId) {
    return null;
  }

  const submissionByStudentId = new Map(
    assignmentRecord.submissions.map((submission) => [
      submission.studentId,
      submission,
    ]),
  );

  const rows: TeacherSubmissionRow[] =
    assignmentRecord.classSubject.schoolClass.students.map((enrollment) => {
      const submission = submissionByStudentId.get(enrollment.student.id);
      let status: TeacherSubmissionRow["status"] = "missing";

      if (submission) {
        status = submission.score !== null ? "graded" : "submitted";
      }

      return {
        studentId: enrollment.student.id,
        studentName: enrollment.student.fullName,
        studentUsername: enrollment.student.username,
        status,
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
    });

  return {
    assignmentId: assignmentRecord.id,
    classSubjectId: assignmentRecord.classSubject.id,
    className: assignmentRecord.classSubject.schoolClass.name,
    subjectName: assignmentRecord.classSubject.subject.name,
    subjectCode: assignmentRecord.classSubject.subject.code,
    title: assignmentRecord.title,
    description: assignmentRecord.description,
    videoUrl: assignmentRecord.videoUrl,
    attachments: assignmentRecord.attachments.map((fileRecord) => ({
      id: fileRecord.id,
      fileName: fileRecord.fileName,
      mimeType: fileRecord.mimeType,
      fileSize: fileRecord.fileSize,
    })),
    dueAt: assignmentRecord.dueAt,
    maxScore: assignmentRecord.maxScore,
    rows,
  };
}
