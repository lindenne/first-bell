import { z } from "zod";
import { isValidTimeRange } from "./schedule";
import { parseVideoUrl } from "./video";

const optionalVideoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((rawValue) => (rawValue && rawValue.length > 0 ? rawValue : null))
  .refine(
    (value) => value === null || parseVideoUrl(value) !== null,
    "Invalid video URL. Use a valid https:// link.",
  );

export const loginInputSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(128),
});

export const createPostSchema = z.object({
  classSubjectIds: z.array(z.uuid()).min(1, "Select at least one class"),
  type: z.enum(["announcement", "material"]).default("material"),
  title: z.string().trim().min(1, "Title is required").max(160),
  content: z.string().trim().min(1, "Content is required").max(5000),
  videoUrl: optionalVideoUrlSchema,
  attachmentIds: z.array(z.uuid()).max(10).default([]),
});

export const updatePostSchema = z.object({
  postId: z.uuid(),
  type: z.enum(["announcement", "material"]),
  title: z.string().trim().min(1, "Title is required").max(160),
  content: z.string().trim().min(1, "Content is required").max(5000),
  videoUrl: optionalVideoUrlSchema,
  attachmentIds: z.array(z.uuid()).max(10).default([]),
});

export const createAssignmentSchema = z.object({
  classSubjectIds: z.array(z.uuid()).min(1, "Select at least one class"),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Instructions are required").max(5000),
  videoUrl: optionalVideoUrlSchema,
  attachmentIds: z.array(z.uuid()).max(10).default([]),
  dueAt: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(value) : null))
    .refine(
      (dateValue) => dateValue === null || !Number.isNaN(dateValue.getTime()),
      "Invalid due date",
    ),
  maxScore: z.coerce.number().int().min(1).max(1000).default(100),
});

export const updateAssignmentSchema = z.object({
  assignmentId: z.uuid(),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Instructions are required").max(5000),
  videoUrl: optionalVideoUrlSchema,
  attachmentIds: z.array(z.uuid()).max(10).default([]),
  dueAt: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? new Date(value) : null))
    .refine(
      (dateValue) => dateValue === null || !Number.isNaN(dateValue.getTime()),
      "Invalid due date",
    ),
  maxScore: z.coerce.number().int().min(1).max(1000).default(100),
});

export const submitAssignmentSchema = z.object({
  assignmentId: z.uuid(),
  answerText: z.string().trim().max(5000).optional().default(""),
  attachmentIds: z.array(z.uuid()).max(5).default([]),
});

export const gradeSubmissionSchema = z.object({
  assignmentId: z.uuid(),
  studentId: z.uuid(),
  score: z.coerce.number().int().min(0).max(1000),
  feedback: z.string().trim().max(2000).optional().default(""),
});

export const createAcademicYearSchema = z.object({
  name: z.string().trim().min(3).max(80),
  setActive: z.boolean().optional().default(false),
});

const classNameSchema = z.string().trim().min(1).max(40);

export const createClassesSchema = z.object({
  names: z.array(classNameSchema).min(1, "Enter at least one class.").max(30),
  gradeLevel: z.coerce.number().int().min(7).max(9),
});

export const updateClassSchema = z.object({
  classId: z.uuid(),
  name: classNameSchema,
  gradeLevel: z.coerce.number().int().min(7).max(9),
});

export const createSubjectSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(100),
});

export const createUserSchema = z.object({
  username: z.string().trim().min(2).max(60),
  fullName: z.string().trim().min(2).max(120),
  role: z.enum(["admin", "teacher", "student"]),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  classId: z.uuid().nullable().default(null),
});

export const updateUserSchema = z.object({
  userId: z.uuid(),
  username: z.string().trim().min(2).max(60),
  fullName: z.string().trim().min(2).max(120),
});

export const resetPasswordSchema = z.object({
  userId: z.uuid(),
  newPassword: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128),
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(128),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters")
      .max(128),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });

export const saveClassTeachersSchema = z.object({
  classId: z.uuid(),
  homeroomTeacherId: z.uuid().nullable(),
  lessons: z
    .array(z.object({ subjectId: z.uuid(), teacherId: z.uuid().nullable() }))
    .max(100),
});

export const addStudentsToClassSchema = z.object({
  classId: z.uuid(),
  studentIds: z.array(z.uuid()).min(1, "Choose at least one student.").max(500),
});

export const classEnrollmentSchema = z.object({
  classId: z.uuid(),
  studentId: z.uuid(),
});

export const setStudentClassSchema = z.object({
  studentId: z.uuid(),
  classId: z.uuid().nullable(),
});

export const assignTeacherSchema = z.object({
  teacherId: z.uuid(),
  subjectId: z.uuid(),
  classIds: z.array(z.uuid()).min(1, "Select at least one class.").max(100),
});

export const handOverLessonsSchema = z.object({
  teacherId: z.uuid(),
  newTeacherId: z.uuid("Select a valid teacher."),
  lessons: z
    .array(z.object({ classId: z.uuid(), subjectId: z.uuid() }))
    .min(1, "Choose at least one lesson.")
    .max(200),
});

export const importPeopleSchema = z.object({
  kind: z.enum(["student", "teacher"]),
  text: z.string().trim().min(1, "Paste the list or choose a CSV file."),
});

export const runImportSchema = importPeopleSchema.extend({
  sharedPassword: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128)
    .nullable(),
});

export const submitBullyingReportSchema = z.object({
  category: z.enum(["physical", "verbal", "cyber", "exclusion", "other"]),
  location: z.string().trim().min(2, "Location is required").max(160),
  incidentDate: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  description: z
    .string()
    .trim()
    .min(
      30,
      "Please describe what happened with at least 30 characters so staff can help.",
    )
    .max(5000),
  trustedTeacherId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null))
    .refine(
      (value) => value === null || z.uuid().safeParse(value).success,
      "Invalid teacher selection.",
    ),
  attachmentIds: z.array(z.uuid()).max(5).default([]),
  honestyConfirmed: z.literal(true, {
    message: "Please confirm that this report is truthful.",
  }),
});

export const reportTrackingCodeSchema = z.object({
  trackingCode: z.string().trim().min(6, "Enter a valid tracking code").max(40),
});

export const studentReportReplySchema = z.object({
  trackingCode: z.string().trim().min(6).max(40),
  message: z.string().trim().min(2, "Message is too short").max(2000),
});

export const staffReportReplySchema = z.object({
  reportId: z.uuid(),
  message: z.string().trim().min(2, "Message is too short").max(2000),
  isInternalNote: z.boolean().default(false),
});

export const updateReportStatusSchema = z.object({
  reportId: z.uuid(),
  status: z.enum(["new", "in_review", "resolved", "dismissed"]),
});

export const addReportCollaboratorSchema = z.object({
  reportId: z.uuid(),
  teacherId: z.uuid(),
});

export const announcementAudienceSchema = z.enum([
  "all",
  "students",
  "teachers",
  "grade_7",
  "grade_8",
  "grade_9",
]);

export const createSchoolAnnouncementSchema = z.object({
  audience: announcementAudienceSchema.default("all"),
  title: z.string().trim().min(2, "Title is too short").max(200),
  content: z.string().trim().min(5, "Message is too short").max(5000),
  isPinned: z.boolean().default(false),
  attachmentIds: z.array(z.uuid()).max(5).default([]),
});

export const updateSchoolAnnouncementSchema = z.object({
  announcementId: z.uuid(),
  audience: announcementAudienceSchema,
  title: z.string().trim().min(2, "Title is too short").max(200),
  content: z.string().trim().min(5, "Message is too short").max(5000),
  isPinned: z.boolean().default(false),
  attachmentIds: z.array(z.uuid()).max(5).default([]),
  removedAttachmentIds: z.array(z.uuid()).default([]),
});

export const createScheduleSlotSchema = z
  .object({
    classSubjectId: z.uuid(),
    dayOfWeek: z.coerce.number().int().min(1).max(6),
    startTime: z.string().trim().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
      message: "Use HH:MM format (e.g. 07:30)",
    }),
    endTime: z.string().trim().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
      message: "Use HH:MM format (e.g. 09:00)",
    }),
    room: z
      .string()
      .trim()
      .max(60)
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
  })
  .refine((data) => isValidTimeRange(data.startTime, data.endTime), {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

export const createClassCommentSchema = z
  .object({
    postId: z.uuid().optional(),
    assignmentId: z.uuid().optional(),
    content: z
      .string()
      .trim()
      .min(1, "Comment cannot be empty.")
      .max(1000, "Comment must be 1000 characters or fewer."),
  })
  .refine(
    (data) => Boolean(data.postId) !== Boolean(data.assignmentId),
    "Specify either a material post or an assignment.",
  );

export const updateClassCommentSchema = z.object({
  commentId: z.uuid(),
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(1000, "Comment must be 1000 characters or fewer."),
});

export const attendanceStatusSchema = z.enum([
  "present",
  "sick",
  "excused",
  "absent",
]);

export const attendanceDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.");

export const attendanceMonthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM month format.");

export const saveAttendanceSessionSchema = z.object({
  classSubjectId: z.uuid(),
  sessionDate: attendanceDateSchema,
  topicNote: z
    .string()
    .trim()
    .max(240)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  entries: z
    .array(
      z.object({
        studentId: z.uuid(),
        status: attendanceStatusSchema,
        note: z
          .string()
          .trim()
          .max(160)
          .optional()
          .transform((value) => (value && value.length > 0 ? value : null)),
      }),
    )
    .min(1, "At least one student entry is required.")
    .max(100),
});

export const updateSchoolProfileSchema = z.object({
  schoolName: z
    .string()
    .trim()
    .min(2, "School name must be at least 2 characters.")
    .max(100, "School name must be 100 characters or fewer."),
  shortName: z
    .string()
    .trim()
    .min(1, "Short monogram is required.")
    .max(3, "Short monogram must be 3 characters or fewer.")
    .transform((value) => value.toUpperCase()),
  tagline: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  npsn: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  address: z
    .string()
    .trim()
    .max(240)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const examOptionLetterSchema = z.enum(["A", "B", "C", "D"]);

export const examQuestionTypeSchema = z.enum(["multiple_choice", "essay"]);

const optionalExamDateSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? new Date(value) : null))
  .refine(
    (dateValue) => dateValue === null || !Number.isNaN(dateValue.getTime()),
    "Invalid exam date.",
  );

export const createExamSchema = z.object({
  classSubjectIds: z.array(z.uuid()).min(1, "Select at least one class."),
  title: z.string().trim().min(2, "Title is required.").max(160),
  description: z.string().trim().max(2000).optional().default(""),
  durationMinutes: z.coerce.number().int().min(5).max(240).default(45),
  startsAt: optionalExamDateSchema,
  endsAt: optionalExamDateSchema,
  shuffleQuestions: z.boolean().optional().default(true),
  showScoreImmediately: z.boolean().optional().default(true),
});

export const updateExamSchema = z.object({
  examId: z.uuid(),
  title: z.string().trim().min(2, "Title is required.").max(160),
  description: z.string().trim().max(2000).optional().default(""),
  durationMinutes: z.coerce.number().int().min(5).max(240),
  startsAt: optionalExamDateSchema,
  endsAt: optionalExamDateSchema,
  shuffleQuestions: z.boolean(),
  showScoreImmediately: z.boolean(),
  isPublished: z.boolean(),
});

export const saveExamQuestionSchema = z
  .object({
    examId: z.uuid(),
    questionId: z.uuid().optional(),
    type: examQuestionTypeSchema,
    prompt: z.string().trim().min(3, "Question prompt is required.").max(3000),
    optionA: z.string().trim().max(600).optional().default(""),
    optionB: z.string().trim().max(600).optional().default(""),
    optionC: z.string().trim().max(600).optional().default(""),
    optionD: z.string().trim().max(600).optional().default(""),
    correctOption: examOptionLetterSchema.nullable().optional(),
    points: z.coerce.number().int().min(1).max(100).default(10),
  })
  .refine(
    (data) => {
      if (data.type === "essay") {
        return true;
      }

      return (
        data.optionA.length > 0 &&
        data.optionB.length > 0 &&
        data.optionC.length > 0 &&
        data.optionD.length > 0 &&
        data.correctOption !== null &&
        data.correctOption !== undefined
      );
    },
    {
      message:
        "Multiple choice questions require options A through D and a correct answer.",
      path: ["correctOption"],
    },
  );

export const saveExamAnswersBatchSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.uuid(),
        selectedOption: examOptionLetterSchema.nullable().optional(),
        essayText: z.string().max(4000).nullable().optional(),
      }),
    )
    .min(1)
    .max(100),
});

export const recordExamViolationSchema = z.object({
  reason: z.string().trim().min(2).max(160).default("Switched tab or app"),
});

export const gradeExamEssaysSchema = z.object({
  attemptId: z.uuid(),
  grades: z
    .array(
      z.object({
        questionId: z.uuid(),
        awardedPoints: z.coerce.number().int().min(0).max(100),
        teacherFeedback: z.string().trim().max(1000).optional().default(""),
      }),
    )
    .min(1)
    .max(100),
});
