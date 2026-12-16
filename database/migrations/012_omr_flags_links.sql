-- Deleted / doubtful question flags (with an explanation shown to students) + per-exam community buttons.
ALTER TABLE omr_questions ADD COLUMN doubtful INTEGER NOT NULL DEFAULT 0;
ALTER TABLE omr_questions ADD COLUMN note TEXT;
ALTER TABLE omr_exam_settings ADD COLUMN links_json TEXT;
