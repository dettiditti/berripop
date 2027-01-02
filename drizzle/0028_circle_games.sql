CREATE TABLE "circle_games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"circle_id" uuid NOT NULL,
	"host_id" text NOT NULL,
	"kind" text NOT NULL,
	"mode" text NOT NULL,
	"category" text,
	"players" jsonb NOT NULL,
	"dropped" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"questions" jsonb NOT NULL,
	"current" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"moved_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_votes" (
	"game_id" uuid NOT NULL,
	"question" integer NOT NULL,
	"user_id" text NOT NULL,
	"choice" text NOT NULL,
	"reaction" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_votes_game_id_question_user_id_pk" PRIMARY KEY("game_id","question","user_id")
);
--> statement-breakpoint
ALTER TABLE "circle_games" ADD CONSTRAINT "circle_games_circle_id_circles_id_fk" FOREIGN KEY ("circle_id") REFERENCES "public"."circles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_votes" ADD CONSTRAINT "game_votes_game_id_circle_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."circle_games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_votes" ADD CONSTRAINT "game_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "circle_games_circle_idx" ON "circle_games" USING btree ("circle_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "circle_games_open_idx" ON "circle_games" USING btree ("circle_id") WHERE status = 'open';--> statement-breakpoint
CREATE INDEX "game_votes_user_idx" ON "game_votes" USING btree ("user_id");