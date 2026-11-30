import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  config: text("config", { mode: "json" }).notNull(),
  organizerHash: text("organizer_hash").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const responses = sqliteTable(
  "responses",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id),
    name: text("name").notNull(),
    slots: text("slots", { mode: "json" }).notNull(),
    editHash: text("edit_hash").notNull(),
    starred: integer("starred", { mode: "boolean" }).notNull().default(false),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("response_per_editor").on(table.eventId, table.editHash),
  ],
);

export const parseLimits = sqliteTable("parse_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
});
