import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "teacher",
  "student",
]);

export const postTypeEnum = pgEnum("post_type", ["announcement", "material"]);

export const reportCategoryEnum = pgEnum("report_category", [
  "physical",
  "verbal",
  "cyber",
  "exclusion",
  "other",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "new",
  "in_review",
  "resolved",
  "dismissed",
]);

export const reportSenderEnum = pgEnum("report_sender", ["student", "staff"]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "material_posted",
  "assignment_posted",
  "assignment_graded",
  "assignment_due_soon",
  "submission_received",
  "report_received",
  "report_followup",
  "report_escalated",
  "report_reminder",
  "admin_notice",
  "school_announcement",
  "comment_received",
  "attendance_absent",
  "attendance_alert",
  "exam_published",
  "exam_graded",
  "exam_locked",
]);

export const examQuestionTypeEnum = pgEnum("exam_question_type", [
  "multiple_choice",
  "essay",
]);

export const examGradingStatusEnum = pgEnum("exam_grading_status", [
  "in_progress",
  "pending_review",
  "graded",
]);

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "sick",
  "excused",
  "absent",
]);

export const announcementAudienceEnum = pgEnum("announcement_audience", [
  "all",
  "students",
  "teachers",
  "grade_7",
  "grade_8",
  "grade_9",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  role: userRoleEnum("role").notNull(),
  isCounselor: boolean("is_counselor").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const academicYears = pgTable("academic_years", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  isActive: boolean("is_active").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    gradeLevel: integer("grade_level").notNull(),
    homeroomTeacherId: uuid("homeroom_teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [unique("classes_year_name_unique").on(table.academicYearId, table.name)],
);

export const classStudents = pgTable(
  "class_students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("class_students_class_student_unique").on(
      table.classId,
      table.studentId,
    ),
    index("class_students_student_id_idx").on(table.studentId),
  ],
);

export const subjects = pgTable("subjects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const classSubjects = pgTable(
  "class_subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("class_subjects_class_subject_unique").on(
      table.classId,
      table.subjectId,
    ),
    index("class_subjects_teacher_id_idx").on(table.teacherId),
  ],
);

export const scheduleSlots = pgTable(
  "schedule_slots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSubjectId: uuid("class_subject_id")
      .notNull()
      .references(() => classSubjects.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    room: text("room"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("schedule_slots_class_subject_idx").on(table.classSubjectId),
    index("schedule_slots_day_time_idx").on(table.dayOfWeek, table.startTime),
  ],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSubjectId: uuid("class_subject_id")
      .notNull()
      .references(() => classSubjects.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    type: postTypeEnum("type").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    videoUrl: text("video_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("posts_class_subject_id_idx").on(table.classSubjectId)],
);

export const assignments = pgTable(
  "assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSubjectId: uuid("class_subject_id")
      .notNull()
      .references(() => classSubjects.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    videoUrl: text("video_url"),
    dueAt: timestamp("due_at", { withTimezone: true }),
    maxScore: integer("max_score").default(100).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("assignments_class_subject_id_idx").on(table.classSubjectId),
  ],
);

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    answerText: text("answer_text"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    score: integer("score"),
    feedback: text("feedback"),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
    gradedBy: uuid("graded_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    unique("submissions_assignment_student_unique").on(
      table.assignmentId,
      table.studentId,
    ),
    index("submissions_student_id_idx").on(table.studentId),
  ],
);

export const classComments = pgTable(
  "class_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Monotonic sequence preserves exact order when multiple students submit in the same millisecond.
    seq: serial("seq").notNull(),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id").references(() => assignments.id, {
      onDelete: "cascade",
    }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("class_comments_post_seq_idx").on(table.postId, table.seq),
    index("class_comments_assignment_seq_idx").on(
      table.assignmentId,
      table.seq,
    ),
  ],
);

export const bullyingReports = pgTable(
  "bullying_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    trackingCodeHash: text("tracking_code_hash").notNull().unique(),
    category: reportCategoryEnum("category").notNull(),
    location: text("location").notNull(),
    incidentDate: text("incident_date"),
    description: text("description").notNull(),
    status: reportStatusEnum("status").default("new").notNull(),
    assignedTeacherId: uuid("assigned_teacher_id").references(() => users.id, {
      onDelete: "set null",
    }),
    routedToCounselor: boolean("routed_to_counselor").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bullying_reports_assigned_teacher_idx").on(table.assignedTeacherId),
    index("bullying_reports_status_idx").on(table.status),
  ],
);

export const reportMessages = pgTable(
  "report_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => bullyingReports.id, { onDelete: "cascade" }),
    senderRole: reportSenderEnum("sender_role").notNull(),
    senderLabel: text("sender_label").notNull(),
    message: text("message").notNull(),
    isInternalNote: boolean("is_internal_note").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("report_messages_report_id_idx").on(table.reportId)],
);

export const reportCollaborators = pgTable(
  "report_collaborators",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => bullyingReports.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    addedBy: uuid("added_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("report_collaborators_report_teacher_uniq").on(
      table.reportId,
      table.teacherId,
    ),
    index("report_collaborators_teacher_idx").on(table.teacherId),
  ],
);

export const schoolAnnouncements = pgTable(
  "school_announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    audience: announcementAudienceEnum("audience").default("all").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    isPinned: boolean("is_pinned").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("school_announcements_audience_idx").on(table.audience),
    index("school_announcements_pinned_created_idx").on(
      table.isPinned,
      table.createdAt,
    ),
  ],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id").references(() => assignments.id, {
      onDelete: "cascade",
    }),
    submissionId: uuid("submission_id").references(() => submissions.id, {
      onDelete: "cascade",
    }),
    reportId: uuid("report_id").references(() => bullyingReports.id, {
      onDelete: "cascade",
    }),
    announcementId: uuid("announcement_id").references(
      () => schoolAnnouncements.id,
      { onDelete: "cascade" },
    ),
    fileName: text("file_name").notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    // Nullable so evidence attached to anonymous bullying reports can scrub reporter identity.
    uploadedBy: uuid("uploaded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("attachments_post_id_idx").on(table.postId),
    index("attachments_assignment_id_idx").on(table.assignmentId),
    index("attachments_submission_id_idx").on(table.submissionId),
    index("attachments_report_id_idx").on(table.reportId),
    index("attachments_announcement_id_idx").on(table.announcementId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href").notNull(),
    dedupeKey: text("dedupe_key").unique(),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notifications_user_read_idx").on(
      table.userId,
      table.isRead,
      table.createdAt,
    ),
    index("notifications_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("push_subscriptions_user_id_idx").on(table.userId)],
);

export const attendanceSessions = pgTable(
  "attendance_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSubjectId: uuid("class_subject_id")
      .notNull()
      .references(() => classSubjects.id, { onDelete: "cascade" }),
    sessionDate: text("session_date").notNull(),
    topicNote: text("topic_note"),
    recordedBy: uuid("recorded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("attendance_sessions_subject_date_uniq").on(
      table.classSubjectId,
      table.sessionDate,
    ),
    index("attendance_sessions_date_idx").on(table.sessionDate),
  ],
);

export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: attendanceStatusEnum("status").notNull().default("present"),
    note: text("note"),
  },
  (table) => [
    unique("attendance_records_session_student_uniq").on(
      table.sessionId,
      table.studentId,
    ),
    index("attendance_records_student_idx").on(table.studentId),
  ],
);

export const schoolProfiles = pgTable("school_profiles", {
  id: text("id").primaryKey(),
  schoolName: text("school_name").notNull(),
  shortName: text("short_name").notNull(),
  tagline: text("tagline"),
  npsn: text("npsn"),
  address: text("address"),
  logoStorageKey: text("logo_storage_key"),
  logoMimeType: text("logo_mime_type"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const exams = pgTable(
  "exams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classSubjectId: uuid("class_subject_id")
      .notNull()
      .references(() => classSubjects.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").default("").notNull(),
    durationMinutes: integer("duration_minutes").default(45).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    shuffleQuestions: boolean("shuffle_questions").default(true).notNull(),
    showScoreImmediately: boolean("show_score_immediately")
      .default(true)
      .notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("exams_class_subject_idx").on(table.classSubjectId, table.createdAt),
  ],
);

export const examQuestions = pgTable(
  "exam_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").default(0).notNull(),
    type: examQuestionTypeEnum("type").default("multiple_choice").notNull(),
    prompt: text("prompt").notNull(),
    optionA: text("option_a"),
    optionB: text("option_b"),
    optionC: text("option_c"),
    optionD: text("option_d"),
    correctOption: text("correct_option"),
    points: integer("points").default(10).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("exam_questions_exam_order_idx").on(table.examId, table.orderIndex),
  ],
);

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    examId: uuid("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionOrderJson: text("question_order_json").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    isLocked: boolean("is_locked").default(false).notNull(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    violationCount: integer("violation_count").default(0).notNull(),
    lastViolationReason: text("last_violation_reason"),
    gradingStatus: examGradingStatusEnum("grading_status")
      .default("in_progress")
      .notNull(),
    earnedPoints: integer("earned_points"),
    maxPoints: integer("max_points"),
    score: integer("score"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("exam_attempts_exam_student_uniq").on(table.examId, table.studentId),
    index("exam_attempts_student_idx").on(table.studentId),
  ],
);

export const examAnswers = pgTable(
  "exam_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => examQuestions.id, { onDelete: "cascade" }),
    selectedOption: text("selected_option"),
    essayText: text("essay_text"),
    awardedPoints: integer("awarded_points"),
    teacherFeedback: text("teacher_feedback"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("exam_answers_attempt_question_uniq").on(
      table.attemptId,
      table.questionId,
    ),
    index("exam_answers_attempt_idx").on(table.attemptId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  homeroomClasses: many(classes),
  enrollments: many(classStudents),
  taughtSubjects: many(classSubjects),
  submissions: many(submissions),
  notifications: many(notifications),
  pushSubscriptions: many(pushSubscriptions),
}));

export const academicYearsRelations = relations(academicYears, ({ many }) => ({
  classes: many(classes),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  academicYear: one(academicYears, {
    fields: [classes.academicYearId],
    references: [academicYears.id],
  }),
  homeroomTeacher: one(users, {
    fields: [classes.homeroomTeacherId],
    references: [users.id],
  }),
  students: many(classStudents),
  classSubjects: many(classSubjects),
}));

export const classStudentsRelations = relations(classStudents, ({ one }) => ({
  schoolClass: one(classes, {
    fields: [classStudents.classId],
    references: [classes.id],
  }),
  student: one(users, {
    fields: [classStudents.studentId],
    references: [users.id],
  }),
}));

export const subjectsRelations = relations(subjects, ({ many }) => ({
  classSubjects: many(classSubjects),
}));

export const classSubjectsRelations = relations(
  classSubjects,
  ({ one, many }) => ({
    schoolClass: one(classes, {
      fields: [classSubjects.classId],
      references: [classes.id],
    }),
    subject: one(subjects, {
      fields: [classSubjects.subjectId],
      references: [subjects.id],
    }),
    teacher: one(users, {
      fields: [classSubjects.teacherId],
      references: [users.id],
    }),
    posts: many(posts),
    assignments: many(assignments),
    scheduleSlots: many(scheduleSlots),
    attendanceSessions: many(attendanceSessions),
    exams: many(exams),
  }),
);

export const scheduleSlotsRelations = relations(scheduleSlots, ({ one }) => ({
  classSubject: one(classSubjects, {
    fields: [scheduleSlots.classSubjectId],
    references: [classSubjects.id],
  }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  classSubject: one(classSubjects, {
    fields: [posts.classSubjectId],
    references: [classSubjects.id],
  }),
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  attachments: many(attachments),
  comments: many(classComments),
}));

export const assignmentsRelations = relations(assignments, ({ one, many }) => ({
  classSubject: one(classSubjects, {
    fields: [assignments.classSubjectId],
    references: [classSubjects.id],
  }),
  author: one(users, {
    fields: [assignments.authorId],
    references: [users.id],
  }),
  submissions: many(submissions),
  attachments: many(attachments),
  comments: many(classComments),
}));

export const classCommentsRelations = relations(classComments, ({ one }) => ({
  post: one(posts, {
    fields: [classComments.postId],
    references: [posts.id],
  }),
  assignment: one(assignments, {
    fields: [classComments.assignmentId],
    references: [assignments.id],
  }),
  author: one(users, {
    fields: [classComments.authorId],
    references: [users.id],
  }),
}));

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  assignment: one(assignments, {
    fields: [submissions.assignmentId],
    references: [assignments.id],
  }),
  student: one(users, {
    fields: [submissions.studentId],
    references: [users.id],
  }),
  attachments: many(attachments),
}));

export const bullyingReportsRelations = relations(
  bullyingReports,
  ({ one, many }) => ({
    assignedTeacher: one(users, {
      fields: [bullyingReports.assignedTeacherId],
      references: [users.id],
    }),
    messages: many(reportMessages),
    attachments: many(attachments),
    collaborators: many(reportCollaborators),
  }),
);

export const reportCollaboratorsRelations = relations(
  reportCollaborators,
  ({ one }) => ({
    report: one(bullyingReports, {
      fields: [reportCollaborators.reportId],
      references: [bullyingReports.id],
    }),
    teacher: one(users, {
      fields: [reportCollaborators.teacherId],
      references: [users.id],
    }),
  }),
);

export const reportMessagesRelations = relations(reportMessages, ({ one }) => ({
  report: one(bullyingReports, {
    fields: [reportMessages.reportId],
    references: [bullyingReports.id],
  }),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  post: one(posts, {
    fields: [attachments.postId],
    references: [posts.id],
  }),
  assignment: one(assignments, {
    fields: [attachments.assignmentId],
    references: [assignments.id],
  }),
  submission: one(submissions, {
    fields: [attachments.submissionId],
    references: [submissions.id],
  }),
  report: one(bullyingReports, {
    fields: [attachments.reportId],
    references: [bullyingReports.id],
  }),
  announcement: one(schoolAnnouncements, {
    fields: [attachments.announcementId],
    references: [schoolAnnouncements.id],
  }),
}));

export const schoolAnnouncementsRelations = relations(
  schoolAnnouncements,
  ({ one, many }) => ({
    author: one(users, {
      fields: [schoolAnnouncements.authorId],
      references: [users.id],
    }),
    attachments: many(attachments),
  }),
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const pushSubscriptionsRelations = relations(
  pushSubscriptions,
  ({ one }) => ({
    user: one(users, {
      fields: [pushSubscriptions.userId],
      references: [users.id],
    }),
  }),
);

export const attendanceSessionsRelations = relations(
  attendanceSessions,
  ({ one, many }) => ({
    classSubject: one(classSubjects, {
      fields: [attendanceSessions.classSubjectId],
      references: [classSubjects.id],
    }),
    recorder: one(users, {
      fields: [attendanceSessions.recordedBy],
      references: [users.id],
    }),
    records: many(attendanceRecords),
  }),
);

export const attendanceRecordsRelations = relations(
  attendanceRecords,
  ({ one }) => ({
    session: one(attendanceSessions, {
      fields: [attendanceRecords.sessionId],
      references: [attendanceSessions.id],
    }),
    student: one(users, {
      fields: [attendanceRecords.studentId],
      references: [users.id],
    }),
  }),
);

export const examsRelations = relations(exams, ({ one, many }) => ({
  classSubject: one(classSubjects, {
    fields: [exams.classSubjectId],
    references: [classSubjects.id],
  }),
  author: one(users, {
    fields: [exams.authorId],
    references: [users.id],
  }),
  questions: many(examQuestions),
  attempts: many(examAttempts),
}));

export const examQuestionsRelations = relations(
  examQuestions,
  ({ one, many }) => ({
    exam: one(exams, {
      fields: [examQuestions.examId],
      references: [exams.id],
    }),
    answers: many(examAnswers),
  }),
);

export const examAttemptsRelations = relations(
  examAttempts,
  ({ one, many }) => ({
    exam: one(exams, {
      fields: [examAttempts.examId],
      references: [exams.id],
    }),
    student: one(users, {
      fields: [examAttempts.studentId],
      references: [users.id],
    }),
    answers: many(examAnswers),
  }),
);

export const examAnswersRelations = relations(examAnswers, ({ one }) => ({
  attempt: one(examAttempts, {
    fields: [examAnswers.attemptId],
    references: [examAttempts.id],
  }),
  question: one(examQuestions, {
    fields: [examAnswers.questionId],
    references: [examQuestions.id],
  }),
}));
