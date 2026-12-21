import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import {
  bullyingReports,
  classStudents,
  reportCollaborators,
  reportMessages,
  users,
} from "@/db/schema";
import { activeClassIds } from "@/lib/active-year";
import { canTeacherViewReportRecord, isValidUuid } from "@/lib/access";
import type { AuthenticatedUser } from "@/lib/auth";
import type {
  StaffReportDetail,
  StaffReportListItem,
  TrustedTeacherOption,
} from "./types";

export async function getTrustedTeacherOptions(
  studentId: string,
): Promise<TrustedTeacherOption[]> {
  const [enrollment, activeTeachers] = await Promise.all([
    db.query.classStudents.findFirst({
      where: and(
        eq(classStudents.studentId, studentId),
        inArray(classStudents.classId, activeClassIds()),
      ),
      with: {
        schoolClass: true,
      },
    }),
    db.query.users.findMany({
      where: and(eq(users.role, "teacher"), eq(users.isActive, true)),
      orderBy: [asc(users.fullName)],
    }),
  ]);

  const homeroomTeacherId = enrollment?.schoolClass.homeroomTeacherId ?? null;

  return activeTeachers
    .filter((teacherRecord) => !teacherRecord.isCounselor)
    .map((teacherRecord) => ({
      id: teacherRecord.id,
      fullName: teacherRecord.fullName,
      isHomeroom: teacherRecord.id === homeroomTeacherId,
      isCounselor: teacherRecord.isCounselor,
    }))
    .sort((firstTeacher, secondTeacher) => {
      if (firstTeacher.isHomeroom !== secondTeacher.isHomeroom) {
        return firstTeacher.isHomeroom ? -1 : 1;
      }

      return firstTeacher.fullName.localeCompare(secondTeacher.fullName);
    });
}

async function getVisibleReportCondition(user: AuthenticatedUser) {
  const collaboratorRows = await db
    .select({ reportId: reportCollaborators.reportId })
    .from(reportCollaborators)
    .where(eq(reportCollaborators.teacherId, user.id));

  const collaboratedIds = collaboratorRows.map((row) => row.reportId);
  const conditions = [eq(bullyingReports.assignedTeacherId, user.id)];

  if (user.isCounselor) {
    conditions.push(eq(bullyingReports.routedToCounselor, true));
  }

  if (collaboratedIds.length > 0) {
    conditions.push(inArray(bullyingReports.id, collaboratedIds));
  }

  return conditions.length === 1 ? conditions[0] : or(...conditions);
}

export async function getStaffReportList(
  user: AuthenticatedUser,
): Promise<StaffReportListItem[]> {
  if (user.role !== "teacher") {
    return [];
  }

  const filterCondition = await getVisibleReportCondition(user);

  const reportRecords = await db.query.bullyingReports.findMany({
    where: filterCondition,
    orderBy: [desc(bullyingReports.createdAt)],
    with: {
      assignedTeacher: true,
      attachments: true,
      messages: true,
    },
  });

  return reportRecords.map((record) => ({
    id: record.id,
    category: record.category,
    location: record.location,
    incidentDate: record.incidentDate,
    descriptionPreview: record.description,
    status: record.status,
    routedToCounselor: record.routedToCounselor,
    assignedTeacherName: record.assignedTeacher?.fullName ?? null,
    attachmentCount: record.attachments.length,
    messageCount: record.messages.length,
    createdAt: record.createdAt,
  }));
}

export async function getStaffReportDetail(
  user: AuthenticatedUser,
  reportId: string,
): Promise<StaffReportDetail | null> {
  if (user.role !== "teacher" || !isValidUuid(reportId)) {
    return null;
  }

  const [record, activeTeachers] = await Promise.all([
    db.query.bullyingReports.findFirst({
      where: eq(bullyingReports.id, reportId),
      with: {
        assignedTeacher: true,
        attachments: true,
        collaborators: {
          with: { teacher: true },
        },
        messages: {
          orderBy: [asc(reportMessages.createdAt)],
        },
      },
    }),
    db.query.users.findMany({
      where: and(eq(users.role, "teacher"), eq(users.isActive, true)),
      orderBy: [asc(users.fullName)],
    }),
  ]);

  if (!record || !canTeacherViewReportRecord(user, record)) {
    return null;
  }

  const involvedTeacherIds = new Set<string>();
  if (record.assignedTeacherId) {
    involvedTeacherIds.add(record.assignedTeacherId);
  }

  for (const collaborator of record.collaborators) {
    involvedTeacherIds.add(collaborator.teacherId);
  }

  const availableTeachers = activeTeachers
    .filter((teacherRecord) => {
      if (involvedTeacherIds.has(teacherRecord.id)) {
        return false;
      }

      if (record.routedToCounselor && teacherRecord.isCounselor) {
        return false;
      }

      return true;
    })
    .map((teacherRecord) => ({
      teacherId: teacherRecord.id,
      fullName: teacherRecord.fullName,
      isCounselor: teacherRecord.isCounselor,
    }));

  return {
    id: record.id,
    category: record.category,
    location: record.location,
    incidentDate: record.incidentDate,
    description: record.description,
    status: record.status,
    routedToCounselor: record.routedToCounselor,
    assignedTeacherId: record.assignedTeacherId,
    assignedTeacherName: record.assignedTeacher?.fullName ?? null,
    collaborators: record.collaborators.map((entry) => ({
      teacherId: entry.teacherId,
      fullName: entry.teacher.fullName,
      isCounselor: entry.teacher.isCounselor,
    })),
    availableTeachers,
    createdAt: record.createdAt,
    attachments: record.attachments.map((fileRecord) => ({
      id: fileRecord.id,
      fileName: fileRecord.fileName,
      mimeType: fileRecord.mimeType,
      fileSize: fileRecord.fileSize,
    })),
    messages: record.messages.map((messageRecord) => ({
      id: messageRecord.id,
      senderRole: messageRecord.senderRole,
      senderLabel: messageRecord.senderLabel,
      message: messageRecord.message,
      isInternalNote: messageRecord.isInternalNote,
      createdAt: messageRecord.createdAt,
    })),
  };
}

export async function getStaffReportNavSummary(
  user: AuthenticatedUser,
): Promise<{ totalCount: number; newCount: number }> {
  if (user.role !== "teacher") {
    return { totalCount: 0, newCount: 0 };
  }

  const filterCondition = await getVisibleReportCondition(user);

  const visibleReports = await db.query.bullyingReports.findMany({
    where: filterCondition,
    columns: { id: true, status: true },
  });

  return {
    totalCount: visibleReports.length,
    newCount: visibleReports.filter((item) => item.status === "new").length,
  };
}
