CREATE TABLE "love_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"circle_id" uuid NOT NULL,
	"from_id" text NOT NULL,
	"to_id" text NOT NULL,
	"text" text NOT NULL,
	"color" text NOT NULL,
	"emoji" text NOT NULL,
	"is_reply" boolean DEFAULT false NOT NULL,
	"kept" boolean DEFAULT false NOT NULL,
	"opened_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "love_notes" ADD CONSTRAINT "love_notes_circle_id_circles_id_fk" FOREIGN KEY ("circle_id") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "love_notes" ADD CONSTRAINT "love_notes_from_id_users_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "love_notes" ADD CONSTRAINT "love_notes_to_id_users_id_fk" FOREIGN KEY ("to_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "love_notes_to_idx" ON "love_notes" USING btree ("to_id","created_at");--> statement-breakpoint
CREATE INDEX "love_notes_from_idx" ON "love_notes" USING btree ("from_id","created_at");