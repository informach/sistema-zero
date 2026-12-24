CREATE TABLE "multiplayer"."capacity_usage_hourly" (
	"hour" timestamp with time zone PRIMARY KEY NOT NULL,
	"cpu_seconds" double precision DEFAULT 0 NOT NULL,
	"memory_gb_seconds" double precision DEFAULT 0 NOT NULL,
	"egress_snapshot_bytes" bigint DEFAULT 0 NOT NULL,
	"egress_artifact_bytes" bigint DEFAULT 0 NOT NULL,
	"journal_bytes" bigint DEFAULT 0 NOT NULL,
	"journal_writes" bigint DEFAULT 0 NOT NULL,
	"log_bytes" bigint DEFAULT 0 NOT NULL,
	"refused_global_rooms" integer DEFAULT 0 NOT NULL,
	"refused_node_rooms" integer DEFAULT 0 NOT NULL,
	"refused_node_memory" integer DEFAULT 0 NOT NULL,
	"refused_node_draining" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "capacity_usage_hour_shape" CHECK ((extract(epoch from "multiplayer"."capacity_usage_hourly"."hour")::bigint % 3600 = 0) is true),
	CONSTRAINT "capacity_usage_non_negative" CHECK (("multiplayer"."capacity_usage_hourly"."cpu_seconds" >= 0 and "multiplayer"."capacity_usage_hourly"."memory_gb_seconds" >= 0 and "multiplayer"."capacity_usage_hourly"."egress_snapshot_bytes" >= 0 and "multiplayer"."capacity_usage_hourly"."egress_artifact_bytes" >= 0 and "multiplayer"."capacity_usage_hourly"."journal_bytes" >= 0 and "multiplayer"."capacity_usage_hourly"."journal_writes" >= 0 and "multiplayer"."capacity_usage_hourly"."log_bytes" >= 0 and "multiplayer"."capacity_usage_hourly"."refused_global_rooms" >= 0 and "multiplayer"."capacity_usage_hourly"."refused_node_rooms" >= 0 and "multiplayer"."capacity_usage_hourly"."refused_node_memory" >= 0 and "multiplayer"."capacity_usage_hourly"."refused_node_draining" >= 0) is true)
);
