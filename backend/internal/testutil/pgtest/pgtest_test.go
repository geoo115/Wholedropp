package pgtest

import "testing"

func TestNew_MigratedSchema(t *testing.T) {
	db := New(t)
	var version int
	var dirty bool
	if err := db.QueryRow(`SELECT version, dirty FROM schema_migrations`).Scan(&version, &dirty); err != nil {
		t.Fatalf("read schema_migrations: %v", err)
	}
	if dirty || version < 39 {
		t.Fatalf("schema_migrations = %d (dirty=%v), want >= 39 clean", version, dirty)
	}
}
